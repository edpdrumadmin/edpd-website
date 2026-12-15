import { randomUUID } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  canAccessProgramAdmin,
  getAdminSessionFromCookies,
  isValidAdminRole,
  type AdminRole,
} from '@/lib/adminAuth';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';

export interface GovernanceStaffCode {
  _key: string;
  label: string;
  code: string;
  role: AdminRole;
}

export interface GovernanceSubmissionItem {
  _id: string;
  _type: 'affiliationSubmission' | 'prayerRequest' | 'infoRequest';
  displayName: string;
  email?: string | null;
  phone?: string | null;
  subject?: string | null;
  summary?: string | null;
  isConfidential?: boolean | null;
  status?: string | null;
  submittedAt: string;
}

interface RawStaffCode {
  _key?: string;
  label?: string | null;
  code?: string | null;
  role?: string | null;
}

interface RawSubmission {
  _id: string;
  _type: 'affiliationSubmission' | 'prayerRequest' | 'infoRequest';
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  subject?: string | null;
  message?: string | null;
  prayerTopic?: string | null;
  isConfidential?: boolean | null;
  status?: string | null;
  submittedAt?: string | null;
  _createdAt: string;
}

const GOVERNANCE_QUERY = `{
  "staffAccessCodes": *[_type == "siteSettings"][0].staffAccessCodes[] {
    _key,
    label,
    code,
    role
  },
  "submissions": *[_type in ["affiliationSubmission", "prayerRequest", "infoRequest"]] | order(coalesce(submittedAt, _createdAt) desc)[0...15] {
    _id,
    _type,
    firstName,
    lastName,
    fullName,
    email,
    phone,
    subject,
    message,
    prayerTopic,
    isConfidential,
    status,
    submittedAt,
    _createdAt
  }
}`;

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function makeKey(): string {
  return randomUUID().replace(/-/g, '').slice(0, 12);
}

function createSanityClient(token?: string) {
  return createClient({
    projectId: projectId || 'missing-project-id',
    dataset,
    apiVersion,
    useCdn: false,
    token,
  });
}

async function authorizeAdminOnly() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return {
      error: NextResponse.json(
        { ok: false, error: 'unauthorized' },
        { status: 401 },
      ),
    };
  }
  if (!canAccessProgramAdmin(session.role)) {
    return {
      error: NextResponse.json(
        { ok: false, error: 'forbidden' },
        { status: 403 },
      ),
    };
  }
  return { session };
}

function normalizeSubmissions(
  rawList: RawSubmission[] | null | undefined,
): GovernanceSubmissionItem[] {
  return (rawList ?? []).map((item) => {
    const displayName =
      item._type === 'affiliationSubmission'
        ? [item.firstName, item.lastName].filter(Boolean).join(' ').trim() ||
          'Candidat(e)'
        : item.fullName?.trim() || 'Anonyme';

    const summary =
      item._type === 'prayerRequest'
        ? item.prayerTopic?.trim() || null
        : item._type === 'infoRequest'
          ? item.message?.trim() || null
          : null;

    return {
      _id: item._id,
      _type: item._type,
      displayName,
      email: item.email?.trim() || null,
      phone: item.phone?.trim() || null,
      subject: item.subject?.trim() || null,
      summary,
      isConfidential: Boolean(item.isConfidential),
      status: item.status?.trim() || null,
      submittedAt: item.submittedAt || item._createdAt,
    };
  });
}

function normalizeStaffCodes(
  rawList: RawStaffCode[] | null | undefined,
): GovernanceStaffCode[] {
  return (rawList ?? [])
    .filter((entry) => Boolean(entry?.label?.trim() || entry?.code?.trim()))
    .map((entry) => ({
      _key: entry._key || makeKey(),
      label: entry.label?.trim() || '',
      code: entry.code?.trim() || '',
      role: isValidAdminRole(entry.role) ? entry.role : 'live_operator',
    }));
}

export async function GET() {
  const auth = await authorizeAdminOnly();
  if (auth.error) return auth.error;

  if (!isSanityConfigured || !projectId) {
    return NextResponse.json({
      ok: true,
      staffAccessCodes: [],
      submissions: [],
    });
  }

  try {
    const token =
      process.env.SANITY_API_WRITE_TOKEN?.trim() ||
      process.env.SANITY_API_READ_TOKEN?.trim();
    const readClient = createSanityClient(token);
    const data = await readClient.fetch<{
      staffAccessCodes?: RawStaffCode[] | null;
      submissions?: RawSubmission[] | null;
    }>(GOVERNANCE_QUERY);

    return NextResponse.json({
      ok: true,
      staffAccessCodes: normalizeStaffCodes(data?.staffAccessCodes),
      submissions: normalizeSubmissions(data?.submissions),
    });
  } catch (error) {
    console.error('[api/admin/governance] GET error:', error);
    return NextResponse.json(
      { ok: false, error: 'fetch_failed' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await authorizeAdminOnly();
  if (auth.error) return auth.error;

  const sanityWriteToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!sanityWriteToken || !isSanityConfigured || !projectId) {
    return NextResponse.json(
      { ok: false, error: 'sanity_write_unconfigured' },
      { status: 503 },
    );
  }

  let body: { staffAccessCodes?: unknown };
  try {
    body = (await request.json()) as { staffAccessCodes?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_json' },
      { status: 400 },
    );
  }

  if (!Array.isArray(body.staffAccessCodes)) {
    return NextResponse.json(
      { ok: false, error: 'invalid_payload' },
      { status: 400 },
    );
  }

  const sanitizedCodes: {
    _type: 'staffAccessCodeItem';
    _key: string;
    label: string;
    code: string;
    role: AdminRole;
  }[] = [];

  for (const rawEntry of body.staffAccessCodes) {
    if (!rawEntry || typeof rawEntry !== 'object') continue;
    const obj = rawEntry as Record<string, unknown>;
    const label = cleanString(obj.label, 120);
    const code = cleanString(obj.code, 64);
    const role = isValidAdminRole(obj.role) ? obj.role : null;

    if (!label || !code || !role) {
      return NextResponse.json(
        { ok: false, error: 'incomplete_code_entry' },
        { status: 400 },
      );
    }

    sanitizedCodes.push({
      _type: 'staffAccessCodeItem',
      _key: cleanString(obj._key, 40) || makeKey(),
      label,
      code,
      role,
    });
  }

  try {
    const writeClient = createSanityClient(sanityWriteToken);
    const existingDocId = await writeClient.fetch<string | null>(
      `*[_type == "siteSettings"][0]._id`,
    );
    const targetDocId = existingDocId || 'siteSettings';

    if (!existingDocId) {
      await writeClient.createIfNotExists({
        _id: targetDocId,
        _type: 'siteSettings',
      });
    }

    await writeClient
      .patch(targetDocId)
      .set({ staffAccessCodes: sanitizedCodes })
      .commit();

    revalidateTag('siteSettings', { expire: 0 });
    revalidatePath('/', 'layout');

    return NextResponse.json({
      ok: true,
      staffAccessCodes: sanitizedCodes.map(({ _key, label, code, role }) => ({
        _key,
        label,
        code,
        role,
      })),
    });
  } catch (error) {
    console.error('[api/admin/governance] POST error:', error);
    return NextResponse.json(
      { ok: false, error: 'save_failed' },
      { status: 500 },
    );
  }
}

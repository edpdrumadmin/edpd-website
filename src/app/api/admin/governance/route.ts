import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  canAccessProgramAdmin,
  getAdminSessionFromCookies,
} from '@/lib/adminAuth';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';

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

const GOVERNANCE_SUBMISSIONS_QUERY = `
  *[_type in ["affiliationSubmission", "prayerRequest", "infoRequest"]] | order(coalesce(submittedAt, _createdAt) desc)[0...15] {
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
`;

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

export async function GET() {
  const auth = await authorizeAdminOnly();
  if (auth.error) return auth.error;

  if (!isSanityConfigured || !projectId) {
    return NextResponse.json({
      ok: true,
      submissions: [],
    });
  }

  try {
    const token =
      process.env.SANITY_API_WRITE_TOKEN?.trim() ||
      process.env.SANITY_API_READ_TOKEN?.trim();
    const readClient = createSanityClient(token);
    const submissions = await readClient.fetch<RawSubmission[] | null>(
      GOVERNANCE_SUBMISSIONS_QUERY,
    );

    return NextResponse.json({
      ok: true,
      submissions: normalizeSubmissions(submissions),
    });
  } catch (error) {
    console.error('[api/admin/governance] GET error:', error);
    return NextResponse.json(
      { ok: false, error: 'fetch_failed' },
      { status: 500 },
    );
  }
}

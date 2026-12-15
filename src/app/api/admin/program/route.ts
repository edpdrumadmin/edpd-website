import { randomUUID } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  canAccessProgramAdmin,
  getAdminSessionFromCookies,
} from '@/lib/adminAuth';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';
import type { ProgramScheduleItem, SundayProgram } from '@/sanity/lib/types';

interface ProgramWritePayload {
  _id?: unknown;
  serviceDate?: unknown;
  isPublished?: unknown;
  yearTheme?: unknown;
  subject?: unknown;
  readingText?: unknown;
  baseText?: unknown;
  preacher?: unknown;
  announcements?: unknown;
  serviceSchedule?: unknown;
  includeCommunion?: unknown;
  communionSchedule?: unknown;
}

const ADMIN_PROGRAMS_QUERY = `
  *[_type == "sundayProgram" && defined(serviceDate)] | order(serviceDate desc)[0...20] {
    _id,
    serviceDate,
    isPublished,
    yearTheme,
    subject,
    readingText,
    baseText,
    preacher,
    announcements,
    serviceSchedule[] {
      _key,
      startTime,
      endTime,
      timeRange,
      role,
      person,
      notes
    },
    includeCommunion,
    communionSchedule[] {
      _key,
      startTime,
      endTime,
      timeRange,
      role,
      person,
      notes
    }
  }
`;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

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

const HHMM_REGEX = /^\d{2}:\d{2}$/;

function formatTimeRangeFromParts(startTime: string, endTime: string): string {
  const fmt = (hhmm: string) => {
    const [h, m] = hhmm.split(':');
    return `${Number.parseInt(h, 10)}h${m}`;
  };
  if (startTime && endTime) return `${fmt(startTime)}-${fmt(endTime)}`;
  if (startTime) return fmt(startTime);
  if (endTime) return fmt(endTime);
  return '';
}

function normalizeScheduleItems(raw: unknown): ProgramScheduleItem[] {
  if (!Array.isArray(raw)) return [];
  const items: ProgramScheduleItem[] = [];

  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const role = cleanString(obj.role, 160);
    if (!role) continue;

    const rawStart = cleanString(obj.startTime, 10);
    const rawEnd = cleanString(obj.endTime, 10);
    const startTime = HHMM_REGEX.test(rawStart) ? rawStart : '';
    const endTime = HHMM_REGEX.test(rawEnd) ? rawEnd : '';
    const explicitRange = cleanString(obj.timeRange, 40);
    const timeRange =
      startTime || endTime
        ? formatTimeRangeFromParts(startTime, endTime)
        : explicitRange;
    const person = cleanString(obj.person, 140);
    const notes = cleanString(obj.notes, 600);

    items.push({
      _key: cleanString(obj._key, 40) || makeKey(),
      ...(startTime ? { startTime } : {}),
      ...(endTime ? { endTime } : {}),
      ...(timeRange ? { timeRange } : {}),
      role,
      ...(person ? { person } : {}),
      ...(notes ? { notes } : {}),
    });
  }

  return items;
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

export async function GET() {
  const auth = await authorizeAdminOnly();
  if (auth.error) return auth.error;

  if (!isSanityConfigured || !projectId) {
    return NextResponse.json({ ok: true, programs: [] });
  }

  try {
    const token =
      process.env.SANITY_API_WRITE_TOKEN?.trim() ||
      process.env.SANITY_API_READ_TOKEN?.trim();
    const readClient = createSanityClient(token);
    const programs = await readClient.fetch<SundayProgram[]>(
      ADMIN_PROGRAMS_QUERY,
    );

    return NextResponse.json({
      ok: true,
      programs: programs ?? [],
    });
  } catch (error) {
    console.error('[api/admin/program] GET error:', error);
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

  let payload: ProgramWritePayload;
  try {
    payload = (await request.json()) as ProgramWritePayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_json' },
      { status: 400 },
    );
  }

  const existingId = cleanString(payload._id, 120);
  const serviceDate = cleanString(payload.serviceDate, 20);
  if (!ISO_DATE_REGEX.test(serviceDate)) {
    return NextResponse.json(
      { ok: false, error: 'invalid_date' },
      { status: 400 },
    );
  }

  const isPublished =
    typeof payload.isPublished === 'boolean' ? payload.isPublished : true;
  const yearTheme = cleanString(payload.yearTheme, 240);
  const subject = cleanString(payload.subject, 240);
  const readingText = cleanString(payload.readingText, 200);
  const baseText = cleanString(payload.baseText, 200);
  const preacher = cleanString(payload.preacher, 140);
  const announcements = cleanString(payload.announcements, 3000);
  const includeCommunion = Boolean(payload.includeCommunion);

  const serviceSchedule = normalizeScheduleItems(payload.serviceSchedule).map(
    (item) => ({
      _type: 'scheduleItem',
      ...item,
    }),
  );

  const communionSchedule = includeCommunion
    ? normalizeScheduleItems(payload.communionSchedule).map((item) => ({
        _type: 'scheduleItem',
        ...item,
      }))
    : [];

  const docFields = {
    serviceDate,
    isPublished,
    ...(yearTheme ? { yearTheme } : {}),
    ...(subject ? { subject } : {}),
    ...(readingText ? { readingText } : {}),
    ...(baseText ? { baseText } : {}),
    ...(preacher ? { preacher } : {}),
    ...(announcements ? { announcements } : {}),
    serviceSchedule,
    includeCommunion,
    communionSchedule,
  };

  try {
    const writeClient = createSanityClient(sanityWriteToken);
    let savedId = existingId;

    if (existingId) {
      const patch = writeClient.patch(existingId).set(docFields);
      const unsetFields: string[] = [];
      if (!yearTheme) unsetFields.push('yearTheme');
      if (!subject) unsetFields.push('subject');
      if (!readingText) unsetFields.push('readingText');
      if (!baseText) unsetFields.push('baseText');
      if (!preacher) unsetFields.push('preacher');
      if (!announcements) unsetFields.push('announcements');
      if (unsetFields.length > 0) {
        patch.unset(unsetFields);
      }
      await patch.commit();
    } else {
      const created = await writeClient.create({
        _type: 'sundayProgram',
        ...docFields,
      });
      savedId = created._id;
    }

    revalidateTag('sundayProgram', { expire: 0 });
    revalidatePath('/', 'layout');

    const programs = await writeClient.fetch<SundayProgram[]>(
      ADMIN_PROGRAMS_QUERY,
    );

    return NextResponse.json({
      ok: true,
      savedId,
      programs: programs ?? [],
    });
  } catch (error) {
    console.error('[api/admin/program] POST error:', error);
    return NextResponse.json(
      { ok: false, error: 'save_failed' },
      { status: 500 },
    );
  }
}

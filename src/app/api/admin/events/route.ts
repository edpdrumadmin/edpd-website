import { randomUUID } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  canAccessProgramAdmin,
  getAdminSessionFromCookies,
} from '@/lib/adminAuth';
import {
  cloneDefaultSpecialEvents,
  fromTorontoDatetimeLocalValue,
  type SpecialEventAdminRecord,
  type SpecialEventTheme,
} from '@/lib/specialEvents';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';

interface RawSanitySpecialEvent {
  _key?: string | null;
  isActive?: boolean | null;
  replaceHeroSlider?: boolean | null;
  theme?: string | null;
  badge?: { fr?: string | null; en?: string | null } | null;
  title?: { fr?: string | null; en?: string | null } | null;
  description?: { fr?: string | null; en?: string | null } | null;
  scripture?: { fr?: string | null; en?: string | null } | null;
  location?: string | null;
  image?: {
    asset?: {
      _id?: string | null;
      url?: string | null;
    } | null;
  } | null;
  startDateTime?: string | null;
  endDateTime?: string | null;
  expiresAt?: string | null;
  ctaLabel?: { fr?: string | null; en?: string | null } | null;
  ctaHref?: string | null;
}

interface HomePageEventsQueryResult {
  _id?: string | null;
  specialEvents?: RawSanitySpecialEvent[] | null;
}

const ADMIN_HOME_EVENTS_QUERY = `
  *[_type == "homePage"][0] {
    _id,
    specialEvents[] {
      _key,
      isActive,
      replaceHeroSlider,
      theme,
      badge { fr, en },
      title { fr, en },
      description { fr, en },
      scripture { fr, en },
      location,
      image {
        asset-> {
          _id,
          url
        }
      },
      startDateTime,
      endDateTime,
      expiresAt,
      ctaLabel { fr, en },
      ctaHref
    }
  }
`;

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function normalizeTheme(value: unknown): SpecialEventTheme {
  return value === 'nocturnal' ? 'nocturnal' : 'warm';
}

function makeKey(): string {
  return `evt-${randomUUID().replace(/-/g, '').slice(0, 10)}`;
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

function mapRawToAdminRecord(
  raw: RawSanitySpecialEvent,
): SpecialEventAdminRecord {
  return {
    _key: cleanString(raw._key, 48) || makeKey(),
    isActive: raw.isActive !== false,
    replaceHeroSlider: raw.replaceHeroSlider !== false,
    theme: normalizeTheme(raw.theme),
    badge: {
      fr: cleanString(raw.badge?.fr, 180),
      en: cleanString(raw.badge?.en, 180),
    },
    title: {
      fr: cleanString(raw.title?.fr, 200),
      en: cleanString(raw.title?.en, 200),
    },
    description: {
      fr: cleanString(raw.description?.fr, 1200),
      en: cleanString(raw.description?.en, 1200),
    },
    scripture: {
      fr: cleanString(raw.scripture?.fr, 300),
      en: cleanString(raw.scripture?.en, 300),
    },
    location: cleanString(raw.location, 300),
    imageAssetId: cleanString(raw.image?.asset?._id, 160) || null,
    imageUrl: cleanString(raw.image?.asset?.url, 1000) || null,
    startDateTime: cleanString(raw.startDateTime, 48),
    endDateTime: cleanString(raw.endDateTime, 48),
    expiresAt: cleanString(raw.expiresAt, 48),
    ctaLabel: {
      fr: cleanString(raw.ctaLabel?.fr, 100),
      en: cleanString(raw.ctaLabel?.en, 100),
    },
    ctaHref: cleanString(raw.ctaHref, 400),
  };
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
    return NextResponse.json({
      ok: true,
      events: cloneDefaultSpecialEvents(),
      isInitialized: false,
    });
  }

  try {
    const token =
      process.env.SANITY_API_WRITE_TOKEN?.trim() ||
      process.env.SANITY_API_READ_TOKEN?.trim();
    const readClient = createSanityClient(token);
    const doc = await readClient.fetch<HomePageEventsQueryResult | null>(
      ADMIN_HOME_EVENTS_QUERY,
    );

    const hasStoredArray = Array.isArray(doc?.specialEvents);
    const storedEvents = (doc?.specialEvents ?? []).map(mapRawToAdminRecord);

    if (!hasStoredArray || storedEvents.length === 0) {
      return NextResponse.json({
        ok: true,
        events: hasStoredArray ? [] : cloneDefaultSpecialEvents(),
        isInitialized: hasStoredArray,
      });
    }

    return NextResponse.json({
      ok: true,
      events: storedEvents,
      isInitialized: true,
    });
  } catch (error) {
    console.error('[api/admin/events] GET error:', error);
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

  const writeClient = createSanityClient(sanityWriteToken);
  const contentType = request.headers.get('content-type') ?? '';

  // 1. Multipart FormData upload: image poster -> Sanity image asset
  if (contentType.includes('multipart/form-data')) {
    try {
      const formData = await request.formData();
      const file = formData.get('file');

      if (!(file instanceof File)) {
        return NextResponse.json(
          { ok: false, error: 'missing_file' },
          { status: 400 },
        );
      }

      if (!file.type.startsWith('image/')) {
        return NextResponse.json(
          { ok: false, error: 'invalid_image_type' },
          { status: 400 },
        );
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { ok: false, error: 'file_too_large' },
          { status: 400 },
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const uploaded = await writeClient.assets.upload('image', buffer, {
        filename: file.name || 'event-poster.jpg',
        contentType: file.type,
      });

      return NextResponse.json({
        ok: true,
        assetId: uploaded._id,
        url: uploaded.url,
      });
    } catch (error) {
      console.error('[api/admin/events] image upload error:', error);
      return NextResponse.json(
        { ok: false, error: 'upload_failed' },
        { status: 500 },
      );
    }
  }

  // 2. JSON payload: save/update/delete specialEvents[] on homePage singleton
  let payload: { events?: unknown };
  try {
    payload = (await request.json()) as { events?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_json' },
      { status: 400 },
    );
  }

  if (!Array.isArray(payload.events)) {
    return NextResponse.json(
      { ok: false, error: 'invalid_events_array' },
      { status: 400 },
    );
  }

  const sanityEvents: Record<string, unknown>[] = [];
  for (const rawItem of payload.events) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as Record<string, unknown>;

    const badgeObj =
      item.badge && typeof item.badge === 'object'
        ? (item.badge as Record<string, unknown>)
        : {};
    const titleObj =
      item.title && typeof item.title === 'object'
        ? (item.title as Record<string, unknown>)
        : {};
    const descObj =
      item.description && typeof item.description === 'object'
        ? (item.description as Record<string, unknown>)
        : {};
    const scriptureObj =
      item.scripture && typeof item.scripture === 'object'
        ? (item.scripture as Record<string, unknown>)
        : {};
    const ctaLabelObj =
      item.ctaLabel && typeof item.ctaLabel === 'object'
        ? (item.ctaLabel as Record<string, unknown>)
        : {};

    const titleFr = cleanString(titleObj.fr, 200);
    const titleEn = cleanString(titleObj.en, 200);
    if (!titleFr && !titleEn) {
      return NextResponse.json(
        { ok: false, error: 'missing_title' },
        { status: 400 },
      );
    }

    const expiresAt = fromTorontoDatetimeLocalValue(
      cleanString(item.expiresAt, 48),
    );
    if (!expiresAt) {
      return NextResponse.json(
        { ok: false, error: 'missing_expires_at' },
        { status: 400 },
      );
    }

    const startDateTime = fromTorontoDatetimeLocalValue(
      cleanString(item.startDateTime, 48),
    );
    const endDateTime = fromTorontoDatetimeLocalValue(
      cleanString(item.endDateTime, 48),
    );

    const badgeFr = cleanString(badgeObj.fr, 180);
    const badgeEn = cleanString(badgeObj.en, 180);
    const descFr = cleanString(descObj.fr, 1200);
    const descEn = cleanString(descObj.en, 1200);
    const scriptureFr = cleanString(scriptureObj.fr, 300);
    const scriptureEn = cleanString(scriptureObj.en, 300);
    const location = cleanString(item.location, 300);
    const ctaLabelFr = cleanString(ctaLabelObj.fr, 100);
    const ctaLabelEn = cleanString(ctaLabelObj.en, 100);
    const ctaHref = cleanString(item.ctaHref, 400);
    const imageAssetId = cleanString(item.imageAssetId, 160);

    sanityEvents.push({
      _type: 'specialEventItem',
      _key: cleanString(item._key, 48) || makeKey(),
      isActive: item.isActive !== false,
      replaceHeroSlider: item.replaceHeroSlider !== false,
      theme: normalizeTheme(item.theme),
      badge: {
        ...(badgeFr ? { fr: badgeFr } : {}),
        ...(badgeEn ? { en: badgeEn } : {}),
      },
      title: {
        fr: titleFr || titleEn,
        ...(titleEn ? { en: titleEn } : {}),
      },
      description: {
        ...(descFr ? { fr: descFr } : {}),
        ...(descEn ? { en: descEn } : {}),
      },
      ...(scriptureFr || scriptureEn
        ? {
            scripture: {
              ...(scriptureFr ? { fr: scriptureFr } : {}),
              ...(scriptureEn ? { en: scriptureEn } : {}),
            },
          }
        : {}),
      ...(location ? { location } : {}),
      ...(imageAssetId
        ? {
            image: {
              _type: 'image',
              asset: {
                _type: 'reference',
                _ref: imageAssetId,
              },
            },
          }
        : {}),
      ...(startDateTime ? { startDateTime } : {}),
      ...(endDateTime ? { endDateTime } : {}),
      expiresAt,
      ...(ctaLabelFr || ctaLabelEn
        ? {
            ctaLabel: {
              ...(ctaLabelFr ? { fr: ctaLabelFr } : {}),
              ...(ctaLabelEn ? { en: ctaLabelEn } : {}),
            },
          }
        : {}),
      ...(ctaHref ? { ctaHref } : {}),
    });
  }

  try {
    const existingDoc = await writeClient.fetch<{ _id?: string | null } | null>(
      `*[_type == "homePage"][0] { _id }`,
    );
    const targetId = existingDoc?._id || 'homePage';

    await writeClient.createIfNotExists({
      _id: targetId,
      _type: 'homePage',
    });

    await writeClient
      .patch(targetId)
      .set({ specialEvents: sanityEvents })
      .commit();

    revalidateTag('homePage', { expire: 0 });
    revalidatePath('/', 'layout');

    const freshDoc = await writeClient.fetch<HomePageEventsQueryResult | null>(
      ADMIN_HOME_EVENTS_QUERY,
    );

    return NextResponse.json({
      ok: true,
      events: (freshDoc?.specialEvents ?? []).map(mapRawToAdminRecord),
      isInitialized: true,
    });
  } catch (error) {
    console.error('[api/admin/events] POST save error:', error);
    return NextResponse.json(
      { ok: false, error: 'save_failed' },
      { status: 500 },
    );
  }
}

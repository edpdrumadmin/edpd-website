import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  canAccessWorshipAdmin,
  getAdminSessionFromCookies,
} from '@/lib/adminAuth';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';
import type { Song, SongLanguage } from '@/sanity/lib/types';

interface SongWritePayload {
  _id?: unknown;
  title?: unknown;
  language?: unknown;
  hymnBook?: unknown;
  hymnNumber?: unknown;
  defaultKey?: unknown;
  lyrics?: unknown;
}

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function normalizeLanguage(raw: unknown): SongLanguage {
  const upper = cleanString(raw, 8).toUpperCase();
  if (upper === 'KR' || upper === 'HT') return 'KR';
  if (upper === 'EN') return 'EN';
  return 'FR';
}

async function authorizeSongsRequest() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return {
      error: NextResponse.json(
        { ok: false, error: 'unauthorized' },
        { status: 401 },
      ),
    };
  }

  if (!canAccessWorshipAdmin(session.role)) {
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
  const auth = await authorizeSongsRequest();
  if (auth.error) return auth.error;

  if (!isSanityConfigured || !projectId) {
    return NextResponse.json({ ok: true, songs: [] });
  }

  try {
    const token =
      process.env.SANITY_API_WRITE_TOKEN?.trim() ||
      process.env.SANITY_API_READ_TOKEN?.trim();
    const readClient = createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: false,
      token,
    });

    const songs = await readClient.fetch<Song[]>(
      `*[_type == "song" && defined(title)] | order(title asc, hymnNumber asc) {
        _id,
        title,
        language,
        hymnBook,
        hymnNumber,
        defaultKey,
        lyrics
      }`,
    );

    return NextResponse.json({
      ok: true,
      songs: songs ?? [],
    });
  } catch (error) {
    console.error('[api/admin/songs] GET error:', error);
    return NextResponse.json(
      { ok: false, error: 'fetch_failed' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await authorizeSongsRequest();
  if (auth.error) return auth.error;

  const sanityWriteToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!sanityWriteToken || !isSanityConfigured || !projectId) {
    return NextResponse.json(
      { ok: false, error: 'sanity_write_unconfigured' },
      { status: 503 },
    );
  }

  let payload: SongWritePayload;
  try {
    payload = (await request.json()) as SongWritePayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_json' },
      { status: 400 },
    );
  }

  const title = cleanString(payload.title, 180);
  if (title.length < 2) {
    return NextResponse.json(
      { ok: false, error: 'missing_title' },
      { status: 400 },
    );
  }

  const language = normalizeLanguage(payload.language);
  const hymnBook = cleanString(payload.hymnBook, 32) || 'CHOEUR';
  const hymnNumber =
    hymnBook === 'CHOEUR' || hymnBook === 'Libre'
      ? ''
      : cleanString(payload.hymnNumber, 24);
  const defaultKey = cleanString(payload.defaultKey, 24);
  const lyrics = cleanString(payload.lyrics, 12000);

  try {
    const writeClient = createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: false,
      token: sanityWriteToken,
    });

    const created = await writeClient.create({
      _type: 'song',
      title,
      language,
      hymnBook,
      ...(hymnNumber ? { hymnNumber } : {}),
      ...(defaultKey ? { defaultKey } : {}),
      ...(lyrics ? { lyrics } : {}),
    });

    revalidateTag('worshipPlan', { expire: 0 });
    revalidatePath('/', 'layout');

    const song: Song = {
      _id: created._id,
      title,
      language,
      hymnBook,
      hymnNumber: hymnNumber || null,
      defaultKey: defaultKey || null,
      lyrics: lyrics || null,
    };

    return NextResponse.json({
      ok: true,
      song,
    });
  } catch (error) {
    console.error('[api/admin/songs] POST error:', error);
    return NextResponse.json(
      { ok: false, error: 'create_failed' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await authorizeSongsRequest();
  if (auth.error) return auth.error;

  const sanityWriteToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!sanityWriteToken || !isSanityConfigured || !projectId) {
    return NextResponse.json(
      { ok: false, error: 'sanity_write_unconfigured' },
      { status: 503 },
    );
  }

  let payload: SongWritePayload;
  try {
    payload = (await request.json()) as SongWritePayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_json' },
      { status: 400 },
    );
  }

  const songId = cleanString(payload._id, 120);
  if (!songId) {
    return NextResponse.json(
      { ok: false, error: 'missing_id' },
      { status: 400 },
    );
  }

  const title = cleanString(payload.title, 180);
  if (title.length < 2) {
    return NextResponse.json(
      { ok: false, error: 'missing_title' },
      { status: 400 },
    );
  }

  const language = normalizeLanguage(payload.language);
  const hymnBook = cleanString(payload.hymnBook, 32) || 'CHOEUR';
  const hymnNumber =
    hymnBook === 'CHOEUR' || hymnBook === 'Libre'
      ? ''
      : cleanString(payload.hymnNumber, 24);
  const defaultKey = cleanString(payload.defaultKey, 24);
  const lyrics = cleanString(payload.lyrics, 12000);

  try {
    const writeClient = createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: false,
      token: sanityWriteToken,
    });

    const patch = writeClient.patch(songId).set({
      title,
      language,
      hymnBook,
      ...(hymnNumber ? { hymnNumber } : {}),
      ...(defaultKey ? { defaultKey } : {}),
      ...(lyrics ? { lyrics } : {}),
    });

    const unsetFields: string[] = [];
    if (!hymnNumber) unsetFields.push('hymnNumber');
    if (!defaultKey) unsetFields.push('defaultKey');
    if (!lyrics) unsetFields.push('lyrics');
    if (unsetFields.length > 0) {
      patch.unset(unsetFields);
    }

    await patch.commit();

    revalidateTag('worshipPlan', { expire: 0 });
    revalidatePath('/', 'layout');

    const song: Song = {
      _id: songId,
      title,
      language,
      hymnBook,
      hymnNumber: hymnNumber || null,
      defaultKey: defaultKey || null,
      lyrics: lyrics || null,
    };

    return NextResponse.json({
      ok: true,
      song,
    });
  } catch (error) {
    console.error('[api/admin/songs] PATCH error:', error);
    return NextResponse.json(
      { ok: false, error: 'update_failed' },
      { status: 500 },
    );
  }
}

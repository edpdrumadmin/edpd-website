import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  canAccessWorshipAdmin,
  getAdminSessionFromCookies,
} from '@/lib/adminAuth';
import { findSongDuplicateMatches } from '@/lib/searchNormalize';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';
import type {
  Song,
  SongLanguage,
  WorshipCategory,
} from '@/sanity/lib/types';

interface SongWritePayload {
  _id?: unknown;
  title?: unknown;
  language?: unknown;
  hymnBook?: unknown;
  hymnNumber?: unknown;
  worshipCategory?: unknown;
  defaultKey?: unknown;
  lyrics?: unknown;
}

function normalizeWorshipCategoryValue(
  raw: unknown,
): WorshipCategory | null {
  const cleaned = cleanString(raw, 24).toLowerCase();
  if (cleaned === 'adoration' || cleaned === 'louange' || cleaned === 'both') {
    return cleaned;
  }
  return null;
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
        worshipCategory,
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
  const worshipCategory = normalizeWorshipCategoryValue(payload.worshipCategory);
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

    // Server-side anti-duplicate check before creating in Sanity
    const existingSongs = await writeClient.fetch<Song[]>(
      `*[_type == "song" && defined(title)] {
        _id,
        title,
        language,
        hymnBook,
        hymnNumber,
        worshipCategory,
        defaultKey,
        lyrics
      }`,
    );

    const { exactMatch } = findSongDuplicateMatches(
      {
        title,
        hymnNumber,
        hymnBook,
        worshipCategory,
      },
      existingSongs ?? [],
    );

    if (exactMatch) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Ce chant existe déjà dans le répertoire.',
          existingSong: exactMatch,
        },
        { status: 409 },
      );
    }

    const created = await writeClient.create({
      _type: 'song',
      title,
      language,
      hymnBook,
      ...(hymnNumber ? { hymnNumber } : {}),
      ...(worshipCategory ? { worshipCategory } : {}),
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
      worshipCategory,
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
  const worshipCategory = normalizeWorshipCategoryValue(payload.worshipCategory);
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

    const existingSongs = await writeClient.fetch<Song[]>(
      `*[_type == "song" && defined(title)] {
        _id,
        title,
        language,
        hymnBook,
        hymnNumber,
        worshipCategory,
        defaultKey,
        lyrics
      }`,
    );

    const { exactMatch } = findSongDuplicateMatches(
      {
        title,
        hymnNumber,
        hymnBook,
        worshipCategory,
      },
      existingSongs ?? [],
      songId,
    );

    if (exactMatch) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Ce chant existe déjà dans le répertoire.',
          existingSong: exactMatch,
        },
        { status: 409 },
      );
    }

    const patch = writeClient.patch(songId).set({
      title,
      language,
      hymnBook,
      ...(hymnNumber ? { hymnNumber } : {}),
      ...(worshipCategory ? { worshipCategory } : {}),
      ...(defaultKey ? { defaultKey } : {}),
      ...(lyrics ? { lyrics } : {}),
    });

    const unsetFields: string[] = [];
    if (!hymnNumber) unsetFields.push('hymnNumber');
    if (!worshipCategory) unsetFields.push('worshipCategory');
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
      worshipCategory,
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

export async function DELETE(request: Request) {
  const auth = await authorizeSongsRequest();
  if (auth.error) return auth.error;

  const sanityWriteToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!sanityWriteToken || !isSanityConfigured || !projectId) {
    return NextResponse.json(
      { ok: false, error: 'sanity_write_unconfigured' },
      { status: 503 },
    );
  }

  let songId = '';
  try {
    const url = new URL(request.url);
    songId = cleanString(url.searchParams.get('id'), 120);
  } catch {
    songId = '';
  }

  if (!songId) {
    try {
      const payload = (await request.json()) as { _id?: unknown };
      songId = cleanString(payload?._id, 120);
    } catch {
      songId = '';
    }
  }

  if (!songId) {
    return NextResponse.json(
      { ok: false, error: 'missing_id' },
      { status: 400 },
    );
  }

  try {
    const writeClient = createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: false,
      token: sanityWriteToken,
    });

    const referenceCount = await writeClient.fetch<number>(
      `count(*[_type == "worshipPlan" && references($songId)])`,
      { songId },
    );

    if (referenceCount > 0) {
      return NextResponse.json(
        { ok: false, error: 'song_referenced', referenceCount },
        { status: 409 },
      );
    }

    await writeClient.delete(songId);

    revalidateTag('worshipPlan', { expire: 0 });
    revalidatePath('/', 'layout');

    return NextResponse.json({
      ok: true,
      deletedId: songId,
    });
  } catch (error) {
    console.error('[api/admin/songs] DELETE error:', error);
    return NextResponse.json(
      { ok: false, error: 'delete_failed' },
      { status: 500 },
    );
  }
}

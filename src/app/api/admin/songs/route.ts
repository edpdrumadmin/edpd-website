import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  canAccessWorshipAdmin,
  getAdminSessionFromCookies,
} from '@/lib/adminAuth';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';
import type { Song, SongLanguage } from '@/sanity/lib/types';

interface CreateSongPayload {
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

export async function POST(request: Request) {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'unauthorized' },
      { status: 401 },
    );
  }

  if (!canAccessWorshipAdmin(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'forbidden' },
      { status: 403 },
    );
  }

  const sanityWriteToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!sanityWriteToken || !isSanityConfigured || !projectId) {
    return NextResponse.json(
      { ok: false, error: 'sanity_write_unconfigured' },
      { status: 503 },
    );
  }

  let payload: CreateSongPayload;
  try {
    payload = (await request.json()) as CreateSongPayload;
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
  const hymnBook = cleanString(payload.hymnBook, 32) || 'Libre';
  const hymnNumber =
    hymnBook === 'Libre' ? '' : cleanString(payload.hymnNumber, 24);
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

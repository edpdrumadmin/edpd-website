import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';

type MobilePlatform = 'ios' | 'android';

const EXPO_TOKEN_REGEX = /^(?:ExponentPushToken|ExpoPushToken)\[[^\s\]]+\]$/;
const MAX_TOKEN_LENGTH = 256;

function normalizePlatform(value: unknown): MobilePlatform | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'ios' || normalized === 'android') {
    return normalized;
  }
  return null;
}

function isValidExpoPushToken(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_TOKEN_LENGTH) return false;
  return EXPO_TOKEN_REGEX.test(trimmed);
}

function buildDeterministicDeviceId(token: string): string {
  const digest = createHash('sha256')
    .update(token, 'utf8')
    .digest('hex')
    .slice(0, 32);
  return `pushDeviceToken-${digest}`;
}

function createSanityWriteClient(token: string) {
  return createClient({
    projectId: projectId || 'missing-project-id',
    dataset,
    apiVersion,
    useCdn: false,
    token,
  });
}

export async function POST(request: Request) {
  let payload: { token?: unknown; platform?: unknown };
  try {
    payload = (await request.json()) as { token?: unknown; platform?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_json' },
      { status: 400 },
    );
  }

  const rawToken = typeof payload.token === 'string' ? payload.token.trim() : '';
  if (!isValidExpoPushToken(rawToken)) {
    return NextResponse.json(
      { ok: false, error: 'invalid_expo_push_token' },
      { status: 400 },
    );
  }

  const platform = normalizePlatform(payload.platform);
  if (!platform) {
    return NextResponse.json(
      { ok: false, error: 'invalid_platform' },
      { status: 400 },
    );
  }

  const writeToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!writeToken || !isSanityConfigured || !projectId) {
    return NextResponse.json(
      { ok: false, error: 'sanity_write_unconfigured' },
      { status: 503 },
    );
  }

  const nowIso = new Date().toISOString();
  const client = createSanityWriteClient(writeToken);

  try {
    // Check if a document for this exact token already exists (even if created manually in Studio)
    const existing = await client.fetch<{ _id?: string | null } | null>(
      `*[_type == "pushDeviceToken" && token == $deviceToken][0] { _id }`,
      { deviceToken: rawToken },
    );

    if (existing?._id) {
      await client
        .patch(existing._id)
        .set({
          platform,
          active: true,
          lastSeenAt: nowIso,
        })
        .commit();

      return NextResponse.json({
        ok: true,
        id: existing._id,
        platform,
        active: true,
        lastSeenAt: nowIso,
      });
    }

    const docId = buildDeterministicDeviceId(rawToken);
    await client.createOrReplace({
      _id: docId,
      _type: 'pushDeviceToken',
      token: rawToken,
      platform,
      active: true,
      lastSeenAt: nowIso,
    });

    return NextResponse.json({
      ok: true,
      id: docId,
      platform,
      active: true,
      lastSeenAt: nowIso,
    });
  } catch (error) {
    console.error('[api/push/register] POST error:', error);
    return NextResponse.json(
      { ok: false, error: 'registration_failed' },
      { status: 500 },
    );
  }
}

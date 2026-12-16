import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  canAccessLiveControl,
  getAdminSessionFromCookies,
} from '@/lib/adminAuth';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';

const EXPO_PUSH_API_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_BATCH_SIZE = 100;
const EXPO_TOKEN_REGEX = /^(?:ExponentPushToken|ExpoPushToken)\[[^\s\]]+\]$/;

interface StoredPushDevice {
  _id: string;
  token?: string | null;
  platform?: string | null;
}

interface ExpoPushTicket {
  status?: 'ok' | 'error';
  id?: string;
  message?: string;
  details?: {
    error?: string;
  };
}

interface ExpoPushResponse {
  data?: ExpoPushTicket[];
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

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function sanitizeRoute(value: unknown): string {
  const cleaned = cleanText(value, 200);
  if (!cleaned) return '/';
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

async function authorizeStaffPush() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return {
      error: NextResponse.json(
        { ok: false, error: 'unauthorized' },
        { status: 401 },
      ),
    };
  }
  if (!canAccessLiveControl(session.role)) {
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
  const auth = await authorizeStaffPush();
  if (auth.error) return auth.error;

  if (!isSanityConfigured || !projectId) {
    return NextResponse.json({
      ok: true,
      activeCount: 0,
      iosCount: 0,
      androidCount: 0,
    });
  }

  try {
    const token =
      process.env.SANITY_API_WRITE_TOKEN?.trim() ||
      process.env.SANITY_API_READ_TOKEN?.trim();
    const client = createSanityClient(token);
    const devices = await client.fetch<StoredPushDevice[]>(
      `*[_type == "pushDeviceToken" && active != false && defined(token)] { _id, token, platform }`,
    );

    const seenTokens = new Set<string>();
    let iosCount = 0;
    let androidCount = 0;

    for (const device of devices ?? []) {
      const rawToken = device.token?.trim() ?? '';
      if (!rawToken || !EXPO_TOKEN_REGEX.test(rawToken)) continue;
      if (seenTokens.has(rawToken)) continue;
      seenTokens.add(rawToken);
      if (device.platform === 'ios') {
        iosCount += 1;
      } else if (device.platform === 'android') {
        androidCount += 1;
      }
    }

    return NextResponse.json({
      ok: true,
      activeCount: seenTokens.size,
      iosCount,
      androidCount,
    });
  } catch (error) {
    console.error('[api/push] GET error:', error);
    return NextResponse.json(
      { ok: false, error: 'fetch_failed' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await authorizeStaffPush();
  if (auth.error) return auth.error;

  let payload: { title?: unknown; body?: unknown; route?: unknown };
  try {
    payload = (await request.json()) as {
      title?: unknown;
      body?: unknown;
      route?: unknown;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_json' },
      { status: 400 },
    );
  }

  const title = cleanText(payload.title, 120);
  const body = cleanText(payload.body, 500);
  const route = sanitizeRoute(payload.route);

  if (!title || !body) {
    return NextResponse.json(
      { ok: false, error: 'missing_title_or_body' },
      { status: 400 },
    );
  }

  if (!isSanityConfigured || !projectId) {
    return NextResponse.json(
      { ok: false, error: 'sanity_unconfigured' },
      { status: 503 },
    );
  }

  const writeToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  const readOrWriteToken =
    writeToken || process.env.SANITY_API_READ_TOKEN?.trim();
  const sanityClient = createSanityClient(readOrWriteToken);

  try {
    const rawDevices = await sanityClient.fetch<StoredPushDevice[]>(
      `*[_type == "pushDeviceToken" && active != false && defined(token)] { _id, token, platform }`,
    );

    const uniqueDevices: Array<{ _id: string; token: string }> = [];
    const seen = new Set<string>();

    for (const device of rawDevices ?? []) {
      const normalizedToken = device.token?.trim() ?? '';
      if (!normalizedToken || !EXPO_TOKEN_REGEX.test(normalizedToken)) {
        continue;
      }
      if (seen.has(normalizedToken)) continue;
      seen.add(normalizedToken);
      uniqueDevices.push({ _id: device._id, token: normalizedToken });
    }

    if (uniqueDevices.length === 0) {
      return NextResponse.json({
        ok: true,
        sentCount: 0,
        totalDevices: 0,
      });
    }

    let sentCount = 0;
    const staleDeviceIds: string[] = [];

    for (let i = 0; i < uniqueDevices.length; i += EXPO_BATCH_SIZE) {
      const batch = uniqueDevices.slice(i, i + EXPO_BATCH_SIZE);
      const messages = batch.map((device) => ({
        to: device.token,
        sound: 'default' as const,
        title,
        body,
        data: { route },
      }));

      const expoResponse = await fetch(EXPO_PUSH_API_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });

      if (!expoResponse.ok) {
        const errorText = await expoResponse.text().catch(() => '');
        console.error(
          `[api/push] Expo Push API returned ${expoResponse.status}:`,
          errorText,
        );
        return NextResponse.json(
          { ok: false, error: 'expo_push_failed', sentCount },
          { status: 502 },
        );
      }

      const expoResult = (await expoResponse.json()) as ExpoPushResponse;
      const tickets = Array.isArray(expoResult.data) ? expoResult.data : [];

      if (tickets.length === 0) {
        sentCount += batch.length;
      } else {
        tickets.forEach((ticket, idx) => {
          if (ticket.status === 'ok') {
            sentCount += 1;
          } else if (ticket.details?.error === 'DeviceNotRegistered') {
            const stale = batch[idx];
            if (stale?._id) {
              staleDeviceIds.push(stale._id);
            }
          }
        });
      }
    }

    // Best-effort deactivation of unregistered devices so activeCount stays accurate
    if (writeToken && staleDeviceIds.length > 0) {
      const writeClient = createSanityClient(writeToken);
      const tx = writeClient.transaction();
      for (const staleId of staleDeviceIds) {
        tx.patch(staleId, (patch) => patch.set({ active: false }));
      }
      await tx.commit().catch((err) => {
        console.error('[api/push] Failed to deactivate stale tokens:', err);
      });
    }

    return NextResponse.json({
      ok: true,
      sentCount,
      totalDevices: uniqueDevices.length,
    });
  } catch (error) {
    console.error('[api/push] POST error:', error);
    return NextResponse.json(
      { ok: false, error: 'send_failed' },
      { status: 500 },
    );
  }
}

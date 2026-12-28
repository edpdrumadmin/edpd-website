import { revalidatePath, revalidateTag } from 'next/cache';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  ADMIN_SESSION_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  authenticateStaffAccessCode,
  canAccessLiveControl,
  signAdminSession,
  verifyAdminSessionToken,
} from '@/lib/adminAuth';
import {
  computeSmartPresetExpirationMs,
  DEFAULT_LIVE_MEETING_ID,
  DEFAULT_LIVE_MEETING_URL,
  DEFAULT_LIVE_PHONE_NUMBER,
  DEFAULT_LIVE_PRESETS,
  getEffectiveLivePresets,
  LIVE_ADMIN_COOKIE_NAME,
  LIVE_ADMIN_COOKIE_VALUE,
  MANUAL_OFF_DURATION_MS,
  resolveLiveServiceState,
} from '@/lib/liveService';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';
import { getLiveServiceUncached } from '@/sanity/lib/siteSettingsQueries';
import type { SiteSettingsLiveService } from '@/sanity/lib/types';

type LiveControlAction =
  | 'auth'
  | 'start'
  | 'fasting'
  | 'prayer'
  | 'off'
  | 'auto'
  | 'toggle_auto';

interface LiveControlPayload {
  code?: unknown;
  action?: unknown;
  presetId?: unknown;
  autoScheduleEnabled?: unknown;
}

const FRESH_LIVE_SERVICE_BY_ID_QUERY = `
  *[_id == $id][0] {
    "autoScheduleEnabled": liveService.autoScheduleEnabled,
    "manualOverride": liveService.manualOverride,
    "manualExpiresAt": liveService.manualExpiresAt,
    "presets": liveService.presets[] {
      _key,
      id,
      title {
        fr,
        en
      },
      dayOfWeek,
      startTime,
      endTime,
      fallbackDurationHours,
      durationHours,
      isActiveNow
    },
    "meetingUrl": liveService.meetingUrl,
    "meetingId": liveService.meetingId,
    "phoneNumber": liveService.phoneNumber,
    _updatedAt
  }
`;

function attachAdminSessionCookie(
  response: NextResponse,
  sessionToken: string,
) {
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE_NAME,
    value: sessionToken,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });
}

function isValidAction(value: unknown): value is LiveControlAction {
  return (
    value === 'auth' ||
    value === 'start' ||
    value === 'fasting' ||
    value === 'prayer' ||
    value === 'off' ||
    value === 'auto' ||
    value === 'toggle_auto'
  );
}

export async function GET() {
  const cookieStore = await cookies();
  const hasLegacyCookie =
    cookieStore.get(LIVE_ADMIN_COOKIE_NAME)?.value === LIVE_ADMIN_COOKIE_VALUE;
  const adminSession = verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value,
  );
  const authenticated =
    hasLegacyCookie ||
    Boolean(adminSession && canAccessLiveControl(adminSession.role));

  const liveService = await getLiveServiceUncached();
  const resolved = resolveLiveServiceState(liveService, Date.now());

  return NextResponse.json({
    ok: true,
    authenticated,
    liveService,
    resolved,
  });
}

export async function POST(request: Request) {
  let payload: LiveControlPayload;

  try {
    payload = (await request.json()) as LiveControlPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_request' },
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  const hasLegacyCookie =
    cookieStore.get(LIVE_ADMIN_COOKIE_NAME)?.value === LIVE_ADMIN_COOKIE_VALUE;
  const adminSession = verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value,
  );
  let authenticated =
    hasLegacyCookie ||
    Boolean(adminSession && canAccessLiveControl(adminSession.role));
  let signedSessionToken: string | null = null;

  if (!authenticated) {
    const submittedCode = typeof payload.code === 'string' ? payload.code : '';
    if (!submittedCode.trim()) {
      return NextResponse.json(
        { ok: false, error: 'empty_code' },
        { status: 400 },
      );
    }

    const matched = await authenticateStaffAccessCode(submittedCode);
    if (!matched) {
      return NextResponse.json(
        { ok: false, error: 'invalid_code' },
        { status: 401 },
      );
    }

    authenticated = true;
    signedSessionToken = signAdminSession({
      label: matched.label,
      role: matched.role,
      authMethod: 'code',
    });
  }

  const action: LiveControlAction = isValidAction(payload.action)
    ? payload.action
    : 'auth';

  if (action === 'auth') {
    const liveService = await getLiveServiceUncached();
    const resolved = resolveLiveServiceState(liveService, Date.now());
    const response = NextResponse.json({
      ok: true,
      authenticated: true,
      liveService,
      resolved,
    });
    if (signedSessionToken) {
      attachAdminSessionCookie(response, signedSessionToken);
    }
    return response;
  }

  const sanityWriteToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!sanityWriteToken || !isSanityConfigured || !projectId) {
    return NextResponse.json(
      { ok: false, error: 'sanity_write_unconfigured' },
      { status: 503 },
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

    const existingDocId = await writeClient.fetch<string | null>(
      `*[_type == "siteSettings"][0]._id`,
    );
    const targetDocId = existingDocId || 'siteSettings';

    if (!existingDocId) {
      await writeClient.createIfNotExists({
        _id: targetDocId,
        _type: 'siteSettings',
        liveService: {
          autoScheduleEnabled: true,
          manualOverride: 'auto',
          presets: DEFAULT_LIVE_PRESETS.map((preset) => ({
            _type: 'liveServicePreset',
            _key: preset._key || preset.id,
            id: preset.id,
            title: preset.title,
            dayOfWeek: preset.dayOfWeek,
            startTime: preset.startTime,
            endTime: preset.endTime,
            fallbackDurationHours: preset.fallbackDurationHours ?? 2,
            isActiveNow: false,
          })),
          meetingUrl: DEFAULT_LIVE_MEETING_URL,
          meetingId: DEFAULT_LIVE_MEETING_ID,
          phoneNumber: DEFAULT_LIVE_PHONE_NUMBER,
        },
      });
    }

    const currentLiveService =
      await writeClient.fetch<SiteSettingsLiveService | null>(
        FRESH_LIVE_SERVICE_BY_ID_QUERY,
        { id: targetDocId },
      );

    const effectivePresets = getEffectiveLivePresets(currentLiveService);
    const nowMs = Date.now();
    const patch = writeClient.patch(targetDocId).setIfMissing({
      liveService: {
        autoScheduleEnabled: true,
        manualOverride: 'auto',
        meetingUrl: DEFAULT_LIVE_MEETING_URL,
        meetingId: DEFAULT_LIVE_MEETING_ID,
        phoneNumber: DEFAULT_LIVE_PHONE_NUMBER,
      },
    });

    const hasStudioActivePresets = (currentLiveService?.presets ?? []).some(
      (item) => item?.isActiveNow === true,
    );
    const resetPresets = hasStudioActivePresets
      ? (currentLiveService?.presets ?? []).map((item, idx) => ({
          _type: 'liveServicePreset',
          _key: item._key || item.id || `preset-${idx}`,
          id: item.id,
          title: item.title,
          ...(typeof item.dayOfWeek === 'number'
            ? { dayOfWeek: item.dayOfWeek }
            : {}),
          ...(item.startTime ? { startTime: item.startTime } : {}),
          ...(item.endTime ? { endTime: item.endTime } : {}),
          fallbackDurationHours:
            item.fallbackDurationHours ?? item.durationHours ?? 2,
          isActiveNow: false,
        }))
      : null;

    if (action === 'start' || action === 'fasting' || action === 'prayer') {
      const targetPresetId =
        action === 'start'
          ? typeof payload.presetId === 'string'
            ? payload.presetId.trim()
            : ''
          : action;

      if (!targetPresetId) {
        return NextResponse.json(
          { ok: false, error: 'missing_preset_id' },
          { status: 400 },
        );
      }

      const matchedPreset = effectivePresets.find(
        (item) => item.id.trim() === targetPresetId,
      );
      const expiresAtMs = computeSmartPresetExpirationMs(matchedPreset, nowMs);
      const manualExpiresAt = new Date(expiresAtMs).toISOString();

      await patch
        .set({
          'liveService.manualOverride': targetPresetId,
          'liveService.manualExpiresAt': manualExpiresAt,
          ...(resetPresets ? { 'liveService.presets': resetPresets } : {}),
        })
        .commit();
    } else if (action === 'off') {
      const manualExpiresAt = new Date(
        nowMs + MANUAL_OFF_DURATION_MS,
      ).toISOString();
      await patch
        .set({
          'liveService.manualOverride': 'off',
          'liveService.manualExpiresAt': manualExpiresAt,
          ...(resetPresets ? { 'liveService.presets': resetPresets } : {}),
        })
        .commit();
    } else if (action === 'auto') {
      await patch
        .set({
          'liveService.manualOverride': 'auto',
          ...(resetPresets ? { 'liveService.presets': resetPresets } : {}),
        })
        .unset(['liveService.manualExpiresAt'])
        .commit();
    } else if (action === 'toggle_auto') {
      await patch
        .set({
          'liveService.autoScheduleEnabled': Boolean(
            payload.autoScheduleEnabled,
          ),
        })
        .commit();
    }

    revalidateTag('siteSettings', { expire: 0 });
    revalidatePath('/', 'layout');

    const updatedLiveService =
      await writeClient.fetch<SiteSettingsLiveService | null>(
        FRESH_LIVE_SERVICE_BY_ID_QUERY,
        { id: targetDocId },
      );

    const resolved = resolveLiveServiceState(updatedLiveService, Date.now());
    const response = NextResponse.json({
      ok: true,
      authenticated: true,
      liveService: updatedLiveService,
      resolved,
    });
    if (signedSessionToken) {
      attachAdminSessionCookie(response, signedSessionToken);
    }
    return response;
  } catch (error) {
    console.error('[api/live-control] Failed to update liveService:', error);
    return NextResponse.json(
      { ok: false, error: 'update_failed' },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: LIVE_ADMIN_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}

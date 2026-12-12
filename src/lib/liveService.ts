import type {
  LiveServicePresetItem,
  SiteSettingsLiveService,
} from '@/sanity/lib/types';

export const LIVE_ADMIN_COOKIE_NAME = 'edpd_live_admin';
export const LIVE_ADMIN_COOKIE_VALUE = 'verified';
export const LIVE_ADMIN_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const DEFAULT_LIVE_ADMIN_CODE = 'EDPD-DIRECT';

export const DEFAULT_LIVE_MEETING_URL = 'https://meet.goto.com/154325517';
export const DEFAULT_LIVE_MEETING_ID = '154-325-517';
export const DEFAULT_LIVE_PHONE_NUMBER = '+1 (888) 299-1889';

export const DEFAULT_FALLBACK_DURATION_HOURS = 2;
export const MANUAL_OFF_DURATION_MS = 2 * 60 * 60 * 1000; // 2 hours

export const CHURCH_TIMEZONE = 'America/Toronto';

export const DEFAULT_LIVE_PRESETS: LiveServicePresetItem[] = [
  {
    _key: 'fasting',
    id: 'fasting',
    title: {
      fr: 'Service de jeûne en cours',
      en: 'Fasting Service Live Now',
    },
    dayOfWeek: 6, // Saturday
    startTime: '09:00',
    endTime: '12:00',
    fallbackDurationHours: 2,
    isActiveNow: false,
  },
  {
    _key: 'prayer',
    id: 'prayer',
    title: {
      fr: 'Service de prière en cours',
      en: 'Prayer Service Live Now',
    },
    dayOfWeek: 1, // Monday
    startTime: '19:00',
    endTime: '21:00',
    fallbackDurationHours: 2,
    isActiveNow: false,
  },
];

const WEEKDAY_TO_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export interface TorontoDateTimeParts {
  year: number;
  month: number;
  day: number;
  dayOfWeek: number;
  hour: number;
  minute: number;
  second: number;
  totalMinutes: number;
}

export interface LiveServiceResolvedState {
  activeId: string | null;
  activeTitleFr: string | null;
  activeTitleEn: string | null;
  source: 'manual' | 'studio_preset' | 'schedule' | 'off';
  expiresAtMs: number | null;
}

export function normalizeLiveAdminCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function parseClockTime(
  value?: string | null,
): { hour: number; minute: number; totalMinutes: number } | null {
  if (!value) return null;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (
    !Number.isFinite(hour) ||
    !Number.isFinite(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  return { hour, minute, totalMinutes: hour * 60 + minute };
}

export function getTorontoDateTimeParts(nowMs: number): TorontoDateTimeParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: CHURCH_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(new Date(nowMs));
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const year = Number.parseInt(read('year'), 10);
  const month = Number.parseInt(read('month'), 10);
  const day = Number.parseInt(read('day'), 10);
  const weekdayStr = read('weekday');
  const dayOfWeek = WEEKDAY_TO_INDEX[weekdayStr] ?? -1;
  const rawHour = Number.parseInt(read('hour'), 10);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number.parseInt(read('minute'), 10);
  const second = Number.parseInt(read('second'), 10);

  return {
    year,
    month,
    day,
    dayOfWeek,
    hour,
    minute,
    second,
    totalMinutes: hour * 60 + minute,
  };
}

/**
 * Computes the exact UTC epoch timestamp for a given wall-clock (hour:minute)
 * on the current calendar day in America/Toronto, handling EST/EDT transitions.
 */
export function getTorontoTimestampForTodayTime(
  nowMs: number,
  targetHour: number,
  targetMinute: number,
): number {
  const nowParts = getTorontoDateTimeParts(nowMs);
  const desiredAsUtc = Date.UTC(
    nowParts.year,
    nowParts.month - 1,
    nowParts.day,
    targetHour,
    targetMinute,
    0,
    0,
  );

  let guessMs =
    nowMs +
    (targetHour * 60 + targetMinute - nowParts.totalMinutes) * 60_000 -
    nowParts.second * 1000;

  for (let i = 0; i < 2; i++) {
    const guessParts = getTorontoDateTimeParts(guessMs);
    const guessAsUtc = Date.UTC(
      guessParts.year,
      guessParts.month - 1,
      guessParts.day,
      guessParts.hour,
      guessParts.minute,
      guessParts.second,
      0,
    );
    const diffMs = desiredAsUtc - guessAsUtc;
    if (diffMs === 0) break;
    guessMs += diffMs;
  }

  return guessMs;
}

export function getPresetFallbackDurationHours(
  preset?: LiveServicePresetItem | null,
): number {
  const raw = preset?.fallbackDurationHours ?? preset?.durationHours;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return raw;
  }
  return DEFAULT_FALLBACK_DURATION_HOURS;
}

/**
 * Merges configured Sanity presets with official schedule fallbacks for known
 * default presets ('fasting', 'prayer') if those fields weren't yet populated.
 */
export function getEffectiveLivePresets(
  liveService?: SiteSettingsLiveService | null,
): LiveServicePresetItem[] {
  const configured = (liveService?.presets ?? []).filter(
    (item): item is LiveServicePresetItem =>
      Boolean(item && typeof item.id === 'string' && item.id.trim().length > 0),
  );

  if (configured.length === 0) {
    return DEFAULT_LIVE_PRESETS;
  }

  return configured.map((item) => {
    const normalizedId = item.id.trim();
    const defaultMatch = DEFAULT_LIVE_PRESETS.find(
      (d) => d.id === normalizedId,
    );

    if (!defaultMatch) {
      return item;
    }

    return {
      ...item,
      dayOfWeek:
        typeof item.dayOfWeek === 'number'
          ? item.dayOfWeek
          : defaultMatch.dayOfWeek,
      startTime: item.startTime?.trim() || defaultMatch.startTime,
      endTime: item.endTime?.trim() || defaultMatch.endTime,
      fallbackDurationHours:
        typeof item.fallbackDurationHours === 'number' &&
        item.fallbackDurationHours > 0
          ? item.fallbackDurationHours
          : defaultMatch.fallbackDurationHours,
    };
  });
}

export function getPresetTitles(
  presetId: string,
  presets: LiveServicePresetItem[],
): { fr: string; en: string } {
  const normalizedId = presetId.trim();
  const match =
    presets.find((item) => item.id.trim() === normalizedId) ??
    DEFAULT_LIVE_PRESETS.find((item) => item.id === normalizedId);

  if (match) {
    const fr =
      match.title?.fr?.trim() || match.title?.en?.trim() || normalizedId;
    const en =
      match.title?.en?.trim() || match.title?.fr?.trim() || normalizedId;
    return { fr, en };
  }

  return {
    fr: normalizedId,
    en: normalizedId,
  };
}

/**
 * Computes the smart auto-stop timestamp when a preset is manually activated:
 * - If today in America/Toronto matches preset.dayOfWeek (or no day is restricted)
 *   AND current Toronto time is before preset.endTime today, stops cleanly at
 *   preset.endTime today in America/Toronto (e.g. 12:00 on Saturday).
 * - Otherwise uses now + fallbackDurationHours.
 */
export function computeSmartPresetExpirationMs(
  preset: LiveServicePresetItem | null | undefined,
  nowMs: number,
): number {
  try {
    const endClock = parseClockTime(preset?.endTime);
    if (endClock) {
      const nowParts = getTorontoDateTimeParts(nowMs);
      const dayMatches =
        typeof preset?.dayOfWeek !== 'number' ||
        preset.dayOfWeek === nowParts.dayOfWeek;

      if (dayMatches) {
        const endTodayMs = getTorontoTimestampForTodayTime(
          nowMs,
          endClock.hour,
          endClock.minute,
        );
        if (nowMs < endTodayMs) {
          return endTodayMs;
        }
      }
    }
  } catch {
    // Fall through to fallbackDurationHours
  }

  const fallbackHours = getPresetFallbackDurationHours(preset);
  return nowMs + fallbackHours * 60 * 60 * 1000;
}

/**
 * Finds a preset whose official weekly schedule (dayOfWeek + startTime..endTime
 * in America/Toronto) is active right now.
 */
export function findScheduledActivePreset(
  presets: LiveServicePresetItem[],
  nowMs: number,
): { preset: LiveServicePresetItem; expiresAtMs: number } | null {
  try {
    const nowParts = getTorontoDateTimeParts(nowMs);

    for (const preset of presets) {
      if (typeof preset.dayOfWeek !== 'number') continue;
      if (preset.dayOfWeek !== nowParts.dayOfWeek) continue;

      const startClock = parseClockTime(preset.startTime);
      const endClock = parseClockTime(preset.endTime);
      if (!startClock || !endClock) continue;

      if (
        nowParts.totalMinutes >= startClock.totalMinutes &&
        nowParts.totalMinutes < endClock.totalMinutes
      ) {
        const expiresAtMs = getTorontoTimestampForTodayTime(
          nowMs,
          endClock.hour,
          endClock.minute,
        );
        return { preset, expiresAtMs };
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function resolveLiveServiceState(
  liveService: SiteSettingsLiveService | null | undefined,
  nowMs: number,
): LiveServiceResolvedState {
  const presets = getEffectiveLivePresets(liveService);
  const override = liveService?.manualOverride?.trim() || 'auto';
  const parsedExpiresAt = liveService?.manualExpiresAt
    ? Date.parse(liveService.manualExpiresAt)
    : Number.NaN;
  const hasFutureManualExpiry =
    Number.isFinite(parsedExpiresAt) && nowMs < parsedExpiresAt;

  // 1. Manual override from /direct (active while manualExpiresAt is in the future)
  if (override !== 'auto' && hasFutureManualExpiry) {
    if (override === 'off') {
      return {
        activeId: null,
        activeTitleFr: null,
        activeTitleEn: null,
        source: 'off',
        expiresAtMs: parsedExpiresAt,
      };
    }

    const titles = getPresetTitles(override, presets);
    return {
      activeId: override,
      activeTitleFr: titles.fr,
      activeTitleEn: titles.en,
      source: 'manual',
      expiresAtMs: parsedExpiresAt,
    };
  }

  // 2. Sanity Studio preset toggle (isActiveNow === true), auto-expiring at official endTime or after fallbackDurationHours
  const activeStudioPreset = presets.find((item) => item?.isActiveNow === true);
  if (activeStudioPreset) {
    const updatedAtMs = liveService?._updatedAt
      ? Date.parse(liveService._updatedAt)
      : Number.NaN;
    const presetExpiresAtMs = Number.isFinite(updatedAtMs)
      ? computeSmartPresetExpirationMs(activeStudioPreset, updatedAtMs)
      : null;

    if (presetExpiresAtMs === null || nowMs < presetExpiresAtMs) {
      const titles = getPresetTitles(activeStudioPreset.id, presets);
      return {
        activeId: activeStudioPreset.id.trim(),
        activeTitleFr: titles.fr,
        activeTitleEn: titles.en,
        source: 'studio_preset',
        expiresAtMs: presetExpiresAtMs,
      };
    }
  }

  // 3. Automatic weekly schedule driven by siteSettings.liveService.presets (America/Toronto)
  const autoScheduleEnabled = liveService?.autoScheduleEnabled !== false;
  if (autoScheduleEnabled) {
    const scheduledMatch = findScheduledActivePreset(presets, nowMs);
    if (scheduledMatch) {
      const titles = getPresetTitles(scheduledMatch.preset.id, presets);
      return {
        activeId: scheduledMatch.preset.id.trim(),
        activeTitleFr: titles.fr,
        activeTitleEn: titles.en,
        source: 'schedule',
        expiresAtMs: scheduledMatch.expiresAtMs,
      };
    }
  }

  return {
    activeId: null,
    activeTitleFr: null,
    activeTitleEn: null,
    source: 'off',
    expiresAtMs: null,
  };
}

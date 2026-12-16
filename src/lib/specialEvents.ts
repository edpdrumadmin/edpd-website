import type { AppLocale } from '@/i18n/routing';

export type SpecialEventTheme = 'warm' | 'nocturnal';

export interface LocalizedEventText {
  fr: string;
  en: string;
}

export interface SpecialEventAdminRecord {
  _key: string;
  isActive: boolean;
  replaceHeroSlider: boolean;
  theme: SpecialEventTheme;
  badge: LocalizedEventText;
  title: LocalizedEventText;
  description: LocalizedEventText;
  scripture: LocalizedEventText;
  location: string;
  imageAssetId: string | null;
  imageUrl: string | null;
  startDateTime: string;
  endDateTime: string;
  expiresAt: string;
  ctaLabel: LocalizedEventText;
  ctaHref: string;
}

export interface ResolvedSpecialEvent {
  id: string;
  isActive: boolean;
  replaceHeroSlider: boolean;
  theme: SpecialEventTheme;
  badge: string;
  title: string;
  description: string;
  scripture: string | null;
  location: string | null;
  imageUrl: string | null;
  imageIsGif?: boolean;
  imageObjectPosition: string;
  startDateTime: string | null;
  endDateTime: string | null;
  expiresAt: string;
  ctaLabel: string | null;
  ctaHref: string | null;
}

export const EVENTS_TIME_ZONE = 'America/Toronto';

export const DEFAULT_SPECIAL_EVENTS: readonly SpecialEventAdminRecord[] = [
  {
    _key: 'default-fete-enfants-2026',
    isActive: true,
    replaceHeroSlider: true,
    theme: 'warm',
    badge: {
      fr: 'DIMANCHE 20 DÉCEMBRE 2026 · ÉCOLE DU DIMANCHE',
      en: 'SUNDAY, DECEMBER 20, 2026 · SUNDAY SCHOOL',
    },
    title: {
      fr: 'Fête Annuelle des Enfants',
      en: "Annual Children's Celebration",
    },
    description: {
      fr: 'Une journée spéciale dédiée aux enfants de 2 à 13 ans : chants, présentations bibliques, activités et moments de joie en famille dès 09h30.',
      en: 'A special day dedicated to children ages 2 to 13: songs, Bible presentations, activities, and joyful family moments starting at 9:30 AM.',
    },
    scripture: {
      fr: '',
      en: '',
    },
    location: '',
    imageAssetId: null,
    imageUrl: null,
    startDateTime: '2026-12-20T09:30:00-05:00',
    endDateTime: '2026-12-20T13:00:00-05:00',
    expiresAt: '2026-12-21T00:00:00-05:00',
    ctaLabel: {
      fr: 'Planifier votre venue',
      en: 'Plan Your Visit',
    },
    ctaHref: '/nous-visiter',
  },
  {
    _key: 'default-nuit-traversee-2026',
    isActive: true,
    replaceHeroSlider: true,
    theme: 'nocturnal',
    badge: {
      fr: 'MERCREDI 31 DÉCEMBRE 2026 · 19H00 À 02H00',
      en: 'WEDNESDAY, DECEMBER 31, 2026 · 7:00 PM TO 2:00 AM',
    },
    title: {
      fr: 'Nuit de la Traversée — Passage à 2027',
      en: 'Watch Night Service — Crossing into 2027',
    },
    description: {
      fr: "Veillée d'actions de grâce, de louange et de prière au Centre Communautaire de Loisirs Claude-Nault (Salle Desjardins, 1080 Rue Clair) pour remettre l'année écoulée au Seigneur et entrer ensemble dans la nouvelle année, en présentiel et en direct sur GoToMeeting.",
      en: 'An evening of thanksgiving, worship, and prayer at Centre Communautaire de Loisirs Claude-Nault (Salle Desjardins, 1080 Rue Clair) to commit the past year to the Lord and step together into the new year, in person and live on GoToMeeting.',
    },
    scripture: {
      fr: "« Voici, je vais faire une chose nouvelle, sur le point d'arriver » — Ésaïe 43:19",
      en: '“See, I am doing a new thing! Now it springs up” — Isaiah 43:19',
    },
    location:
      'Centre Communautaire de Loisirs Claude-Nault, 1080 Rue Clair, Saint-Nicéphore, QC J2A 2K2 (Salle Desjardins)',
    imageAssetId: null,
    imageUrl: null,
    startDateTime: '2026-12-31T19:00:00-05:00',
    endDateTime: '2027-01-01T02:00:00-05:00',
    expiresAt: '2027-01-01T03:00:00-05:00',
    ctaLabel: {
      fr: '',
      en: '',
    },
    ctaHref: '',
  },
] as const;

export function cloneDefaultSpecialEvents(): SpecialEventAdminRecord[] {
  return DEFAULT_SPECIAL_EVENTS.map((item) => ({
    ...item,
    badge: { ...item.badge },
    title: { ...item.title },
    description: { ...item.description },
    scripture: { ...item.scripture },
    ctaLabel: { ...item.ctaLabel },
  }));
}

export function resolveDefaultSpecialEvents(
  locale: AppLocale,
): ResolvedSpecialEvent[] {
  return DEFAULT_SPECIAL_EVENTS.map((item) => ({
    id: item._key,
    isActive: item.isActive,
    replaceHeroSlider: item.replaceHeroSlider,
    theme: item.theme,
    badge: locale === 'en' ? item.badge.en || item.badge.fr : item.badge.fr,
    title: locale === 'en' ? item.title.en || item.title.fr : item.title.fr,
    description:
      locale === 'en'
        ? item.description.en || item.description.fr
        : item.description.fr,
    scripture:
      (locale === 'en'
        ? item.scripture.en || item.scripture.fr
        : item.scripture.fr
      ).trim() || null,
    location: item.location.trim() || null,
    imageUrl: item.imageUrl,
    imageIsGif: false,
    imageObjectPosition: '50% 50%',
    startDateTime: item.startDateTime || null,
    endDateTime: item.endDateTime || null,
    expiresAt: item.expiresAt,
    ctaLabel:
      (locale === 'en'
        ? item.ctaLabel.en || item.ctaLabel.fr
        : item.ctaLabel.fr
      ).trim() || null,
    ctaHref: item.ctaHref.trim() || null,
  }));
}

/**
 * Computes the UTC offset string ("-05:00" or "-04:00") for America/Toronto
 * at a given wall-clock date/time, accurately accounting for Daylight Saving Time.
 */
function getTorontoOffsetString(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string {
  const approxUtcMs = Date.UTC(year, month - 1, day, hour + 5, minute, 0);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: EVENTS_TIME_ZONE,
    timeZoneName: 'shortOffset',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(approxUtcMs));

  const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT-5';
  const match = /GMT([+-])(\d{1,2})(?::?(\d{2}))?/.exec(tzPart);
  if (!match) {
    return '-05:00';
  }
  const sign = match[1];
  const offsetHours = match[2].padStart(2, '0');
  const offsetMinutes = (match[3] ?? '00').padStart(2, '0');
  return `${sign}${offsetHours}:${offsetMinutes}`;
}

/**
 * Converts a YYYY-MM-DDTHH:mm wall-clock string (from <input type="datetime-local">)
 * into a full ISO 8601 string anchored in America/Toronto.
 */
export function fromTorontoDatetimeLocalValue(
  rawValue?: string | null,
): string {
  const trimmed = rawValue?.trim() ?? '';
  if (!trimmed) return '';

  // Already has explicit timezone offset or Z
  if (/(?:Z|[+-]\d{2}:\d{2})$/i.test(trimmed)) {
    return trimmed;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    trimmed,
  );
  if (!match) return trimmed;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] ?? '00';
  const offset = getTorontoOffsetString(year, month, day, hour, minute);

  return `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${second}${offset}`;
}

/**
 * Converts an ISO datetime string into YYYY-MM-DDTHH:mm wall-clock time
 * in America/Toronto for <input type="datetime-local">.
 */
export function toTorontoDatetimeLocalValue(isoValue?: string | null): string {
  const trimmed = isoValue?.trim() ?? '';
  if (!trimmed) return '';

  // If already bare YYYY-MM-DDTHH:mm
  const bareMatch = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(trimmed);
  if (!/(?:Z|[+-]\d{2}:\d{2})$/i.test(trimmed) && bareMatch) {
    return bareMatch[1];
  }

  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) {
    return bareMatch ? bareMatch[1] : '';
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: EVENTS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(parsed));

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '00';
  const rawHour = get('hour');
  const normalizedHour = rawHour === '24' ? '00' : rawHour;

  return `${get('year')}-${get('month')}-${get('day')}T${normalizedHour}:${get('minute')}`;
}

/**
 * Safely parses an event datetime string (anchoring bare datetimes to America/Toronto).
 */
export function parseEventTimestampMs(raw?: string | null): number | null {
  const normalized = fromTorontoDatetimeLocalValue(raw);
  if (!normalized) return null;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Returns true if the event's expiresAt timestamp has passed relative to nowMs.
 */
export function isSpecialEventExpired(
  expiresAt?: string | null,
  nowMs: number = Date.now(),
): boolean {
  const expiryMs = parseEventTimestampMs(expiresAt);
  if (expiryMs === null) return false;
  return nowMs >= expiryMs;
}

/**
 * Filters active non-expired special events and selects the single closest upcoming
 * event with `replaceHeroSlider: true` to temporarily take over the HeroSlider slot.
 * All remaining active non-expired events are returned as `secondaryEvents`.
 */
export function partitionActiveSpecialEvents(
  events: ReadonlyArray<ResolvedSpecialEvent>,
  nowMs: number | null,
): {
  heroEvent: ResolvedSpecialEvent | null;
  secondaryEvents: ResolvedSpecialEvent[];
} {
  const activeEvents = events.filter((event) => {
    if (!event.isActive) return false;
    if (nowMs !== null && isSpecialEventExpired(event.expiresAt, nowMs)) {
      return false;
    }
    return true;
  });

  const heroCandidates = activeEvents
    .filter((event) => event.replaceHeroSlider)
    .sort((a, b) => {
      const timeA =
        parseEventTimestampMs(a.startDateTime) ??
        parseEventTimestampMs(a.expiresAt) ??
        Number.MAX_SAFE_INTEGER;
      const timeB =
        parseEventTimestampMs(b.startDateTime) ??
        parseEventTimestampMs(b.expiresAt) ??
        Number.MAX_SAFE_INTEGER;
      return timeA - timeB;
    });

  const heroEvent = heroCandidates[0] ?? null;
  const secondaryEvents = heroEvent
    ? activeEvents.filter((event) => event.id !== heroEvent.id)
    : activeEvents;

  return { heroEvent, secondaryEvents };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatUtcIcsDate(ms: number): string {
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate(),
  )}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(
    date.getUTCSeconds(),
  )}Z`;
}

/**
 * Builds a valid RFC 5545 .ics calendar payload for downloading a special event.
 */
export function buildSpecialEventIcs(
  event: Pick<
    ResolvedSpecialEvent,
    | 'id'
    | 'title'
    | 'description'
    | 'scripture'
    | 'location'
    | 'startDateTime'
    | 'endDateTime'
  >,
  fallbackLocation: string,
): string | null {
  const startMs = parseEventTimestampMs(event.startDateTime);
  if (startMs === null) return null;

  const parsedEndMs = parseEventTimestampMs(event.endDateTime);
  const endMs =
    parsedEndMs !== null && parsedEndMs > startMs
      ? parsedEndMs
      : startMs + 2 * 60 * 60 * 1000;

  const resolvedLocation = event.location?.trim() || fallbackLocation;

  const fullDescription = [event.description, event.scripture]
    .filter(Boolean)
    .join('\n\n');

  const uid = `${event.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'event'}@edpdrummondville.ca`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EDPD//Special Events//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatUtcIcsDate(Date.now())}`,
    `DTSTART:${formatUtcIcsDate(startMs)}`,
    `DTEND:${formatUtcIcsDate(endMs)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(fullDescription)}`,
    `LOCATION:${escapeIcsText(resolvedLocation)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

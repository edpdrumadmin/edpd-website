import type { Song, SongLanguage } from '@/sanity/lib/types';

const HYMN_LANG_ABBR: Record<SongLanguage, string> = {
  FR: 'Fr.',
  KR: 'Kr.',
  EN: 'En.',
};

/**
 * Formats a song reference according to EDPD conventions:
 * e.g. 305 + FR + C.E -> "305 Fr. C.E", 89 + KR + C.E -> "89 Kr. C.E".
 * Returns null for free/chorus songs without a hymn number.
 */
export function formatSongReference(
  song: Pick<Song, 'hymnBook' | 'hymnNumber' | 'language'>,
): string | null {
  const number = song.hymnNumber?.trim();
  const langAbbr = HYMN_LANG_ABBR[song.language] ?? song.language;

  if (song.hymnBook === 'C.E' && number) {
    return `${number} ${langAbbr} C.E`;
  }

  if (number && song.hymnBook && song.hymnBook !== 'Libre') {
    return `${number} ${langAbbr} ${song.hymnBook}`;
  }

  if (number) {
    return `${number} ${langAbbr}`;
  }

  return null;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) safely without UTC off-by-one drift.
 */
export function formatWorshipDate(
  isoDate: string,
  locale: 'fr' | 'en',
  style: 'long' | 'short' = 'long',
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return isoDate;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const intlLocale = locale === 'en' ? 'en-CA' : 'fr-CA';

  const formatted = new Intl.DateTimeFormat(intlLocale, {
    timeZone: 'UTC',
    weekday: style === 'long' ? 'long' : undefined,
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    year: 'numeric',
  }).format(utcDate);

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/**
 * Splits a momentLabel like "01 - Adoration" into badge number ("01") and title ("Adoration").
 */
export function parseMomentLabel(label: string): {
  number: string | null;
  title: string;
} {
  const match = /^(\d{1,2})\s*[-–—:\.]\s*(.+)$/.exec(label.trim());
  if (!match) {
    return { number: null, title: label.trim() };
  }
  return { number: match[1].padStart(2, '0'), title: match[2].trim() };
}

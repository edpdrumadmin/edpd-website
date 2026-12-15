import type { AppLocale } from '@/i18n/routing';
import { getHymnBookReferenceCode, isFreeSongBook } from '@/lib/hymnBooks';
import type { Song } from '@/sanity/lib/types';

/**
 * Formats a song reference according to EDPD hymn book sections:
 * e.g. 305 + CE_FR -> "305 CE (FR)", 305 + CEF -> "305 CEF", 12 + MJ -> "12 MJ".
 * Returns null whenever hymnBook is empty, missing, "CHOEUR", or "Libre", or when hymnNumber is absent.
 */
export function formatSongReference(
  song: Pick<Song, 'hymnBook' | 'hymnNumber'>,
): string | null {
  const number = song.hymnNumber?.trim();
  const book = song.hymnBook?.trim();

  if (!book || isFreeSongBook(book) || !number) {
    return null;
  }

  const code = getHymnBookReferenceCode(book);
  if (!code) {
    return null;
  }

  return `${number} ${code}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) safely without UTC off-by-one drift.
 */
export function formatWorshipDate(
  isoDate: string,
  locale: AppLocale,
  style: 'long' | 'short' | 'compactLong' = 'long',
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
    weekday: style === 'long' || style === 'compactLong' ? 'long' : undefined,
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

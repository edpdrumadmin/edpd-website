import type { AppLocale } from '@/i18n/routing';

function parseUtcDate(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const date = new Date(`${dateStr}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatProgramDateLong(
  dateStr: string,
  locale: AppLocale,
): string {
  const date = parseUtcDate(dateStr);
  if (!date) return dateStr;

  const formatted = new Intl.DateTimeFormat(
    locale === 'en' ? 'en-CA' : 'fr-CA',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    },
  ).format(date);

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatProgramDateShort(
  dateStr: string,
  locale: AppLocale,
): string {
  const date = parseUtcDate(dateStr);
  if (!date) return dateStr;

  return new Intl.DateTimeFormat(locale === 'en' ? 'en-CA' : 'fr-CA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatProgramDateOfficialUpper(dateStr: string): string {
  const date = parseUtcDate(dateStr);
  if (!date) return dateStr.toUpperCase();

  return new Intl.DateTimeFormat('fr-CA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
    .format(date)
    .toUpperCase();
}

export function buildProgramPdfFilename(dateStr: string): string {
  const date = parseUtcDate(dateStr);
  if (!date) {
    return `PROGRAMME DU ${dateStr.toUpperCase()}.pdf`;
  }

  const rawDate = new Intl.DateTimeFormat('fr-CA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);

  const asciiUpper = rawDate
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

  return `PROGRAMME DU ${asciiUpper}.pdf`;
}

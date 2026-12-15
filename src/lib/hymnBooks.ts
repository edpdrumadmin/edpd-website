import type { AppLocale } from '@/i18n/routing';

export type HymnBookCode =
  | 'CE_FR'
  | 'CE_KR'
  | 'MJ'
  | 'VR'
  | 'HCRL'
  | 'CHOEUR';

export interface HymnBookSectionDefinition {
  value: HymnBookCode;
  titleFr: string;
  titleEn: string;
  shortLabelFr: string;
  shortLabelEn: string;
  referenceCode: string;
}

export const HYMN_BOOK_SECTIONS: readonly HymnBookSectionDefinition[] = [
  {
    value: 'CE_FR',
    titleFr: "Chants d'Espérance (Français)",
    titleEn: "Chants d'Espérance (French)",
    shortLabelFr: "Chants d'Espérance (FR)",
    shortLabelEn: "Chants d'Espérance (FR)",
    referenceCode: 'CE (FR)',
  },
  {
    value: 'CE_KR',
    titleFr: "Chants d'Espérance (Créole)",
    titleEn: "Chants d'Espérance (Creole)",
    shortLabelFr: "Chants d'Espérance (KR)",
    shortLabelEn: "Chants d'Espérance (KR)",
    referenceCode: 'CE (KR)',
  },
  {
    value: 'MJ',
    titleFr: 'Mélodies Joyeuses',
    titleEn: 'Mélodies Joyeuses',
    shortLabelFr: 'Mélodies Joyeuses',
    shortLabelEn: 'Mélodies Joyeuses',
    referenceCode: 'MJ',
  },
  {
    value: 'VR',
    titleFr: 'La Voix du Réveil',
    titleEn: 'La Voix du Réveil',
    shortLabelFr: 'La Voix du Réveil',
    shortLabelEn: 'La Voix du Réveil',
    referenceCode: 'VR',
  },
  {
    value: 'HCRL',
    titleFr: 'Haïti Chante avec Radio Lumière',
    titleEn: 'Haïti Chante avec Radio Lumière',
    shortLabelFr: 'Radio Lumière',
    shortLabelEn: 'Radio Lumière',
    referenceCode: 'HCRL',
  },
  {
    value: 'CHOEUR',
    titleFr: 'Chœurs / Chants libres',
    titleEn: 'Choruses / Free Songs',
    shortLabelFr: 'Chœurs / Chants libres',
    shortLabelEn: 'Choruses / Free Songs',
    referenceCode: '',
  },
] as const;

const LEGACY_SECTION_MAP: Record<string, HymnBookCode> = {
  CE_FR: 'CE_FR',
  CEF: 'CE_FR',
  CE_KR: 'CE_KR',
  CEK: 'CE_KR',
  MJ: 'MJ',
  MJF: 'MJ',
  MJC: 'MJ',
  VR: 'VR',
  LVRF: 'VR',
  LVRC: 'VR',
  HCRL: 'HCRL',
  HCARL: 'HCRL',
  CHOEUR: 'CHOEUR',
  LIBRE: 'CHOEUR',
};

const LEGACY_LABELS_FR: Record<string, string> = {
  'RN-C': 'Réveillons-nous chrétien',
  'R-NF': 'Réveillons-Nous (FR)',
  'R-NC': 'Réveillons-Nous (KR)',
  OR: "L'Ombre du Réveil",
  EDE: 'Écho des élus',
};

/**
 * Normalizes both canonical section values (CE_FR, CE_KR, MJ, VR, HCRL, CHOEUR)
 * and legacy Sanity hymnBook values (CEF, CEK, MJF, MJC, LVRF, LVRC, HCARL, Libre).
 * Returns null when empty/missing or when belonging to an unmapped legacy book.
 */
export function normalizeHymnBookSection(
  raw?: string | null,
): HymnBookCode | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  return LEGACY_SECTION_MAP[trimmed.toUpperCase()] ?? null;
}

/**
 * Returns true when the song belongs to the free/chorus section (no hymn number).
 */
export function isFreeSongBook(raw?: string | null): boolean {
  const normalized = normalizeHymnBookSection(raw);
  return normalized === 'CHOEUR';
}

/**
 * Returns the compact display code used alongside a hymn number (e.g. "CE (FR)", "MJ", "CEF").
 */
export function getHymnBookReferenceCode(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed || isFreeSongBook(trimmed)) {
    return null;
  }

  const canonical = HYMN_BOOK_SECTIONS.find(
    (section) => section.value === trimmed,
  );
  if (canonical) {
    return canonical.referenceCode || null;
  }

  return trimmed;
}

/**
 * Returns a human-readable section label for display in lists and Sanity Studio.
 * Falls back to "Répertoire général" / "General Repertoire" when hymnBook is empty.
 */
export function getHymnBookSectionLabel(
  raw?: string | null,
  locale: AppLocale = 'fr',
  variant: 'short' | 'full' = 'short',
): string {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return locale === 'en' ? 'General Repertoire' : 'Répertoire général';
  }

  const normalized = normalizeHymnBookSection(trimmed);
  if (normalized) {
    const match = HYMN_BOOK_SECTIONS.find(
      (section) => section.value === normalized,
    );
    if (match) {
      if (variant === 'full') {
        return locale === 'en' ? match.titleEn : match.titleFr;
      }
      return locale === 'en' ? match.shortLabelEn : match.shortLabelFr;
    }
  }

  return LEGACY_LABELS_FR[trimmed.toUpperCase()] ?? trimmed;
}

import type { AppLocale } from '@/i18n/routing';

export type HymnBookCode =
  | 'CE_FR'
  | 'CE_KR'
  | 'MJ'
  | 'VR'
  | 'HCRL'
  | 'CHOEUR';

export type WorshipCategoryValue = 'adoration' | 'louange' | 'both';
export type WorshipCategoryFilter = 'ALL' | 'adoration' | 'louange';
export type RepertoireQuickTab = 'adoration' | 'louange' | 'choeurs';

export interface WorshipCategoryOption {
  value: WorshipCategoryValue;
  titleFr: string;
  titleEn: string;
  shortLabelFr: string;
  shortLabelEn: string;
}

export const WORSHIP_CATEGORY_OPTIONS: readonly WorshipCategoryOption[] = [
  {
    value: 'adoration',
    titleFr: 'Adoration (Recueillement / Solennel)',
    titleEn: 'Worship / Adoration (Reflective / Solemn)',
    shortLabelFr: 'Adoration',
    shortLabelEn: 'Adoration',
  },
  {
    value: 'louange',
    titleFr: 'Louange (Célébration / Rythmé)',
    titleEn: 'Praise (Celebration / Upbeat)',
    shortLabelFr: 'Louange',
    shortLabelEn: 'Praise',
  },
  {
    value: 'both',
    titleFr: 'Adoration & Louange',
    titleEn: 'Adoration & Praise',
    shortLabelFr: 'Adoration & Louange',
    shortLabelEn: 'Adoration & Praise',
  },
] as const;

export function normalizeWorshipCategory(
  raw?: string | null,
): WorshipCategoryValue | null {
  const trimmed = raw?.trim().toLowerCase();
  if (trimmed === 'adoration' || trimmed === 'louange' || trimmed === 'both') {
    return trimmed;
  }
  return null;
}

export function matchesWorshipCategoryFilter(
  rawCategory: string | null | undefined,
  filter: WorshipCategoryFilter,
): boolean {
  if (filter === 'ALL') return true;
  const normalized = normalizeWorshipCategory(rawCategory);
  if (!normalized) return false;
  if (normalized === 'both') return true;
  return normalized === filter;
}

export function matchesRepertoireQuickTab(
  song: {
    hymnBook?: string | null;
    worshipCategory?: string | null;
    lastSungMoment?: string | null;
  },
  tab: RepertoireQuickTab,
): boolean {
  const isChorus = isFreeSongBook(song.hymnBook);
  if (tab === 'choeurs') {
    return isChorus;
  }

  const explicitCategory = normalizeWorshipCategory(song.worshipCategory);
  if (explicitCategory) {
    return explicitCategory === 'both' || explicitCategory === tab;
  }

  // Fallback for legacy songs without an explicit worshipCategory yet
  if (isChorus) {
    return false;
  }

  const moment = (song.lastSungMoment ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const inferredLouange =
    moment.includes('louange') ||
    moment.includes('offrande') ||
    moment.includes('praise') ||
    moment.includes('offering');

  if (tab === 'louange') {
    return inferredLouange;
  }

  // Default untagged hymn book songs to Adoration so legacy songs stay visible
  return !inferredLouange;
}

export function getWorshipCategoryLabel(
  rawCategory?: string | null,
  locale: AppLocale = 'fr',
  variant: 'short' | 'full' = 'short',
): string | null {
  const normalized = normalizeWorshipCategory(rawCategory);
  if (!normalized) return null;
  const option = WORSHIP_CATEGORY_OPTIONS.find(
    (item) => item.value === normalized,
  );
  if (!option) return null;
  if (variant === 'full') {
    return locale === 'en' ? option.titleEn : option.titleFr;
  }
  return locale === 'en' ? option.shortLabelEn : option.shortLabelFr;
}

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

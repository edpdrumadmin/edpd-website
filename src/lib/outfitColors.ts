export type OutfitColorPreset =
  | 'blanc'
  | 'noir'
  | 'rouge'
  | 'bordeaux'
  | 'bleu_roi'
  | 'bleu_marine'
  | 'bleu_ciel'
  | 'or'
  | 'vert_emeraude'
  | 'violet'
  | 'rose'
  | 'beige'
  | 'gris'
  | 'jaune'
  | 'turquoise'
  | 'corail'
  | 'vert_sauge'
  | 'marron'
  | 'terracotta'
  | 'autre';

export interface OutfitColorOption {
  value: OutfitColorPreset;
  labelFr: string;
  labelEn: string;
  hex?: string;
}

export const OUTFIT_COLORS: readonly OutfitColorOption[] = [
  { value: 'blanc', labelFr: 'Blanc', labelEn: 'White', hex: '#FFFFFF' },
  { value: 'noir', labelFr: 'Noir', labelEn: 'Black', hex: '#111827' },
  { value: 'rouge', labelFr: 'Rouge', labelEn: 'Red', hex: '#DC2626' },
  { value: 'bordeaux', labelFr: 'Bordeaux', labelEn: 'Burgundy', hex: '#7F1D1D' },
  { value: 'bleu_roi', labelFr: 'Bleu roi', labelEn: 'Royal Blue', hex: '#1D4ED8' },
  { value: 'bleu_marine', labelFr: 'Bleu marine', labelEn: 'Navy Blue', hex: '#1E3A8A' },
  { value: 'bleu_ciel', labelFr: 'Bleu ciel', labelEn: 'Sky Blue', hex: '#38BDF8' },
  { value: 'or', labelFr: 'Or', labelEn: 'Gold', hex: '#D97706' },
  { value: 'vert_emeraude', labelFr: 'Vert émeraude', labelEn: 'Emerald Green', hex: '#059669' },
  { value: 'violet', labelFr: 'Violet', labelEn: 'Purple', hex: '#7C3AED' },
  { value: 'rose', labelFr: 'Rose', labelEn: 'Pink', hex: '#DB2777' },
  { value: 'beige', labelFr: 'Beige', labelEn: 'Cream', hex: '#F5F5DC' },
  { value: 'gris', labelFr: 'Gris', labelEn: 'Gray', hex: '#6B7280' },
  { value: 'jaune', labelFr: 'Jaune', labelEn: 'Yellow', hex: '#EAB308' },
  { value: 'turquoise', labelFr: 'Turquoise', labelEn: 'Turquoise', hex: '#06B6D4' },
  { value: 'corail', labelFr: 'Corail', labelEn: 'Coral', hex: '#F97316' },
  { value: 'vert_sauge', labelFr: 'Vert sauge', labelEn: 'Sage Green', hex: '#84A98C' },
  { value: 'marron', labelFr: 'Marron', labelEn: 'Brown', hex: '#78350F' },
  { value: 'terracotta', labelFr: 'Terracotta (orange brûlé)', labelEn: 'Terracotta', hex: '#C2410C' },
  { value: 'autre', labelFr: 'Autre couleur', labelEn: 'Custom color' },
] as const;

export const OUTFIT_COLOR_MAP: Record<OutfitColorPreset, OutfitColorOption> =
  Object.fromEntries(
    OUTFIT_COLORS.map((color) => [color.value, color]),
  ) as Record<OutfitColorPreset, OutfitColorOption>;

export const HEX_COLOR_PATTERN = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

const FALLBACK_CUSTOM_HEX = '#94A3B8';

export interface DressCodeColorInput {
  preset?: OutfitColorPreset | string | null;
  customName?: string | null;
  customHex?: string | null;
}

export interface ResolvedOutfitColor {
  label: string;
  hex: string;
}

export function isValidHexColor(value?: string | null): value is string {
  return Boolean(value && HEX_COLOR_PATTERN.test(value.trim()));
}

export function resolveOutfitColor(
  entry: DressCodeColorInput,
  locale: 'fr' | 'en' = 'fr',
): ResolvedOutfitColor | null {
  if (!entry.preset) {
    return null;
  }

  const presetKey = entry.preset as OutfitColorPreset;
  const option = OUTFIT_COLOR_MAP[presetKey];

  if (presetKey === 'autre') {
    const label =
      entry.customName?.trim() ||
      (locale === 'en' ? option.labelEn : option.labelFr);
    const hex = isValidHexColor(entry.customHex)
      ? entry.customHex.trim()
      : FALLBACK_CUSTOM_HEX;
    return { label, hex };
  }

  if (!option) {
    return null;
  }

  return {
    label: locale === 'en' ? option.labelEn : option.labelFr,
    hex: option.hex ?? FALLBACK_CUSTOM_HEX,
  };
}

export function resolveDressCodeColors(
  colors?: DressCodeColorInput[] | null,
  locale: 'fr' | 'en' = 'fr',
): ResolvedOutfitColor[] {
  if (!Array.isArray(colors)) {
    return [];
  }

  return colors
    .map((entry) => resolveOutfitColor(entry, locale))
    .filter((item): item is ResolvedOutfitColor => item !== null);
}

export function formatDressCodeSummary(
  colors?: DressCodeColorInput[] | null,
  locale: 'fr' | 'en' = 'fr',
): string {
  return resolveDressCodeColors(colors, locale)
    .map((color) => color.label)
    .join(' + ');
}

export interface DressCodeThemeInput {
  isFreeChoice?: boolean | null;
  colors?: DressCodeColorInput[] | null;
}

export interface PlanThemeColors {
  colors: string[];
  primary: string;
  secondary: string;
  accent: string;
  secondaryAccent: string;
  isFromDressCode: boolean;
}

const FREE_CHOICE_PALETTES: readonly [string, string][] = [
  ['#1D4ED8', '#D97706'], // Bleu roi + Or
  ['#7F1D1D', '#D97706'], // Bordeaux + Or
  ['#059669', '#06B6D4'], // Vert émeraude + Turquoise
  ['#C2410C', '#78350F'], // Terracotta + Marron
  ['#1E3A8A', '#06B6D4'], // Bleu marine + Turquoise
  ['#7C3AED', '#DB2777'], // Violet + Rose
  ['#1D4ED8', '#059669'], // Bleu roi + Vert émeraude
  ['#C2410C', '#D97706'], // Terracotta + Or
];

const DEFAULT_FALLBACK_ACCENT = '#1E3A8A';

function parseHexRgb(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    const r = Number.parseInt(cleaned[0] + cleaned[0], 16);
    const g = Number.parseInt(cleaned[1] + cleaned[1], 16);
    const b = Number.parseInt(cleaned[2] + cleaned[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  if (cleaned.length === 6) {
    const r = Number.parseInt(cleaned.slice(0, 2), 16);
    const g = Number.parseInt(cleaned.slice(2, 4), 16);
    const b = Number.parseInt(cleaned.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  return null;
}

export function getRelativeLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Returns `#0F172A` for very light colors (White, Cream/Beige, Yellow, etc.)
 * and `#FFFFFF` for dark or vibrant colors to guarantee crisp contrast.
 */
export function getContrastTextColor(hex: string): '#FFFFFF' | '#0F172A' {
  return getRelativeLuminance(hex) > 0.6 ? '#0F172A' : '#FFFFFF';
}

export function isVeryLightColor(hex: string): boolean {
  return getRelativeLuminance(hex) > 0.85;
}

export function hexToRgba(hex: string, alpha: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return `rgba(30, 58, 138, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Resolves the color palette for a Worship Plan from its `dressCode`.
 * When `isFreeChoice` is true or no colors are provided, deterministically picks
 * a harmonious 2-color palette seeded by `planDate`.
 */
export function resolvePlanThemeColors(
  dressCode?: DressCodeThemeInput | null,
  planDate?: string | null,
): PlanThemeColors {
  const resolvedDressColors = !dressCode?.isFreeChoice
    ? resolveDressCodeColors(dressCode?.colors, 'fr').map((c) => c.hex)
    : [];

  if (resolvedDressColors.length > 0) {
    const primary = resolvedDressColors[0];
    const secondary = resolvedDressColors[1] ?? primary;
    const vibrantColors = resolvedDressColors.filter(
      (hex) => !isVeryLightColor(hex),
    );
    const accent = vibrantColors[0] ?? DEFAULT_FALLBACK_ACCENT;
    const secondaryAccent = vibrantColors[1] ?? accent;

    return {
      colors: resolvedDressColors,
      primary,
      secondary,
      accent,
      secondaryAccent,
      isFromDressCode: true,
    };
  }

  const index =
    hashSeed(planDate?.trim() || 'edpd-default') % FREE_CHOICE_PALETTES.length;
  const [primary, secondary] = FREE_CHOICE_PALETTES[index];

  return {
    colors: [primary, secondary],
    primary,
    secondary,
    accent: primary,
    secondaryAccent: secondary,
    isFromDressCode: false,
  };
}

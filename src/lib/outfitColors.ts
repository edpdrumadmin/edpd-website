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

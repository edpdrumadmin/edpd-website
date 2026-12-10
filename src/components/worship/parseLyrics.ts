export type LyricStanzaKind = 'verse' | 'chorus' | 'bridge' | 'stanza';

export interface LyricStanza {
  kind: LyricStanzaKind;
  label?: string;
  lines: string[];
}

const CHORUS_HEADER_REGEX =
  /^(?:\[?\s*)?(refrain|ch[oœ]eur|k[eè]|chorus|ref\.?)\s*(?:\]|\s*[:\-–])?\s*(.*)$/i;

const BRIDGE_HEADER_REGEX =
  /^(?:\[?\s*)?(pont|bridge|pr[eé]-?refrain|pre-?chorus|coda|final|outro)\s*(?:\]|\s*[:\-–])?\s*(.*)$/i;

const STANDALONE_VERSE_LABEL_REGEX =
  /^(?:(?:couplet|verset|verse|strophe)\s*)?(\d{1,2})\s*[.)\-:]?$/i;

const INLINE_VERSE_NUMBER_REGEX = /^(\d{1,2})\s*[.)]\s+(.+)$/;

const INLINE_VERSE_WORD_REGEX =
  /^(?:couplet|verset|verse|strophe)\s+(\d{1,2})\s*[:.\-–]?\s*(.*)$/i;

function normalizeChorusLabel(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.startsWith('ref')) return 'Refrain';
  if (lower.startsWith('chœ') || lower.startsWith('choe')) return 'Chœur';
  if (lower.startsWith('k')) return 'Kè';
  return 'Chorus';
}

function normalizeBridgeLabel(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

export function parseLyricsStanzas(rawLyrics: string): LyricStanza[] {
  const normalized = rawLyrics.replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return [];
  }

  const rawBlocks = normalized
    .split(/\n\s*\n+/)
    .map((block) =>
      block
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .filter((lines) => lines.length > 0);

  return rawBlocks.map((lines): LyricStanza => {
    const [firstLine, ...restLines] = lines;

    // 1. Chorus / Refrain / Chœur / Kè
    const chorusMatch = firstLine.match(CHORUS_HEADER_REGEX);
    if (chorusMatch) {
      const label = normalizeChorusLabel(chorusMatch[1]);
      const remainder = chorusMatch[2]?.trim();
      const bodyLines = remainder ? [remainder, ...restLines] : restLines;
      return {
        kind: 'chorus',
        label,
        lines: bodyLines.length > 0 ? bodyLines : [firstLine],
      };
    }

    // 2. Bridge / Pont / Pre-chorus / Final
    const bridgeMatch = firstLine.match(BRIDGE_HEADER_REGEX);
    if (bridgeMatch) {
      const label = normalizeBridgeLabel(bridgeMatch[1]);
      const remainder = bridgeMatch[2]?.trim();
      const bodyLines = remainder ? [remainder, ...restLines] : restLines;
      return {
        kind: 'bridge',
        label,
        lines: bodyLines.length > 0 ? bodyLines : [firstLine],
      };
    }

    // 3. Standalone verse number line (e.g. "1." or "Couplet 2")
    const standaloneVerse = firstLine.match(STANDALONE_VERSE_LABEL_REGEX);
    if (standaloneVerse && restLines.length > 0) {
      return {
        kind: 'verse',
        label: standaloneVerse[1],
        lines: restLines,
      };
    }

    // 4. Inline "Couplet 1 : ..." / "Verse 2: ..."
    const inlineWordVerse = firstLine.match(INLINE_VERSE_WORD_REGEX);
    if (inlineWordVerse) {
      const remainder = inlineWordVerse[2]?.trim();
      const bodyLines = remainder ? [remainder, ...restLines] : restLines;
      if (bodyLines.length > 0) {
        return {
          kind: 'verse',
          label: inlineWordVerse[1],
          lines: bodyLines,
        };
      }
    }

    // 5. Inline numbered verse (e.g. "1. Quel ami fidèle...")
    const inlineNumberVerse = firstLine.match(INLINE_VERSE_NUMBER_REGEX);
    if (inlineNumberVerse) {
      return {
        kind: 'verse',
        label: inlineNumberVerse[1],
        lines: [inlineNumberVerse[2].trim(), ...restLines],
      };
    }

    // 6. Standard stanza
    return {
      kind: 'stanza',
      lines,
    };
  });
}

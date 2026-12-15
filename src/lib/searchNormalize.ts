import { formatSongReference } from '@/components/worship/formatters';
import {
  normalizeHymnBookSection,
  normalizeWorshipCategory,
} from '@/lib/hymnBooks';

interface SearchableSongInput {
  title?: string | null;
  hymnNumber?: string | null;
  hymnBook?: string | null;
  language?: string | null;
  lyrics?: unknown;
}

export interface DuplicateCandidateInput {
  title: string;
  hymnNumber?: string | null;
  hymnBook?: string | null;
  worshipCategory?: string | null;
}

export interface DuplicateCheckSong {
  _id: string;
  title: string;
  hymnNumber?: string | null;
  hymnBook?: string | null;
  worshipCategory?: string | null;
}

export interface SongDuplicateMatchResult<T extends DuplicateCheckSong> {
  exactMatch: T | null;
  similarSongs: T[];
}

export interface ExistingDuplicateSummary {
  duplicateSongIds: Set<string>;
  duplicateGroupCount: number;
  extraCount: number;
}

/**
 * Strips accents/diacritics, converts to lowercase, and trims whitespace
 * for accent-insensitive matching (e.g. "esperance" matches "Espérance").
 */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Extracts plain text from song lyrics whether stored as a raw string
 * or as an array of Sanity Portable Text blocks.
 */
export function extractLyricsPlainText(lyrics: unknown): string {
  if (typeof lyrics === 'string') {
    return lyrics;
  }

  if (Array.isArray(lyrics)) {
    const lines: string[] = [];
    for (const block of lyrics) {
      if (!block || typeof block !== 'object') continue;
      const obj = block as Record<string, unknown>;
      if (Array.isArray(obj.children)) {
        const blockText = obj.children
          .map((child) => {
            if (!child || typeof child !== 'object') return '';
            const text = (child as Record<string, unknown>).text;
            return typeof text === 'string' ? text : '';
          })
          .join('')
          .trim();
        if (blockText) {
          lines.push(blockText);
        }
      } else if (typeof obj.text === 'string' && obj.text.trim()) {
        lines.push(obj.text.trim());
      }
    }
    return lines.join('\n');
  }

  return '';
}

/**
 * Concatenates a song's hymn number, formatted reference, title, and full lyrics
 * (string or Portable Text) and normalizes it for accent-insensitive search.
 */
export function extractSongSearchableText(song: SearchableSongInput): string {
  const reference = formatSongReference({
    hymnBook: song.hymnBook ?? null,
    hymnNumber: song.hymnNumber ?? null,
  });
  const lyricsText = extractLyricsPlainText(song.lyrics);

  return normalizeSearchText(
    [
      song.hymnNumber ?? '',
      reference ?? '',
      song.hymnBook ?? '',
      song.title ?? '',
      lyricsText,
    ]
      .filter(Boolean)
      .join(' '),
  );
}

/**
 * Returns the first matching lyric line as a concise excerpt when a normalized
 * search query matches inside the song's lyrics.
 */
export function extractMatchingLyricsExcerpt(
  lyrics: unknown,
  normalizedQuery: string,
): string | null {
  if (!normalizedQuery) return null;
  const plainLyrics = extractLyricsPlainText(lyrics);
  if (!plainLyrics.trim()) return null;

  const lines = plainLyrics
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (normalizeSearchText(line).includes(normalizedQuery)) {
      return line.length > 115 ? `${line.slice(0, 112).trimEnd()}…` : line;
    }
  }

  return null;
}

function isSameNumberScope(
  a: Pick<DuplicateCandidateInput, 'hymnBook' | 'worshipCategory'>,
  b: Pick<DuplicateCandidateInput, 'hymnBook' | 'worshipCategory'>,
): boolean {
  const secA = normalizeHymnBookSection(a.hymnBook);
  const secB = normalizeHymnBookSection(b.hymnBook);
  if (secA && secB && secA === secB) {
    return true;
  }

  const rawBookA = normalizeSearchText(a.hymnBook ?? '');
  const rawBookB = normalizeSearchText(b.hymnBook ?? '');
  if (rawBookA && rawBookB && rawBookA === rawBookB) {
    return true;
  }

  const catA = normalizeWorshipCategory(a.worshipCategory);
  const catB = normalizeWorshipCategory(b.worshipCategory);
  if (catA && catB && (catA === catB || catA === 'both' || catB === 'both')) {
    return true;
  }

  return false;
}

/**
 * Checks a candidate song against existing repertoire songs using accent-insensitive
 * normalization. Returns an exact duplicate (same normalized title, or same number
 * within the same hymn book/category) and up to 3 similar songs for real-time warnings.
 */
export function findSongDuplicateMatches<T extends DuplicateCheckSong>(
  candidate: DuplicateCandidateInput,
  existingSongs: ReadonlyArray<T>,
  excludeSongId?: string | null,
): SongDuplicateMatchResult<T> {
  const normalizedTitle = normalizeSearchText(candidate.title);
  const normalizedNumber = normalizeSearchText(candidate.hymnNumber ?? '');

  if (normalizedTitle.length < 2 && !normalizedNumber) {
    return { exactMatch: null, similarSongs: [] };
  }

  let exactMatch: T | null = null;
  const similar: T[] = [];

  for (const song of existingSongs) {
    if (excludeSongId && song._id === excludeSongId) continue;

    const songTitleNorm = normalizeSearchText(song.title);
    const songNumberNorm = normalizeSearchText(song.hymnNumber ?? '');

    const isExactTitle =
      normalizedTitle.length >= 2 &&
      songTitleNorm.length >= 2 &&
      songTitleNorm === normalizedTitle;

    const isExactNumberInScope =
      Boolean(normalizedNumber) &&
      songNumberNorm === normalizedNumber &&
      isSameNumberScope(candidate, song);

    if (isExactTitle || isExactNumberInScope) {
      if (!exactMatch) {
        exactMatch = song;
      }
      similar.push(song);
      continue;
    }

    const isSimilarTitle =
      normalizedTitle.length >= 3 &&
      songTitleNorm.length >= 3 &&
      (songTitleNorm.includes(normalizedTitle) ||
        normalizedTitle.includes(songTitleNorm));

    const isSameNumber =
      Boolean(normalizedNumber) && songNumberNorm === normalizedNumber;

    if (isSimilarTitle || isSameNumber) {
      similar.push(song);
    }
  }

  // Place exact match first and cap at 3 entries
  const orderedSimilar: T[] = [];
  if (exactMatch) {
    orderedSimilar.push(exactMatch);
  }
  for (const item of similar) {
    if (orderedSimilar.length >= 3) break;
    if (!orderedSimilar.some((existing) => existing._id === item._id)) {
      orderedSimilar.push(item);
    }
  }

  return {
    exactMatch,
    similarSongs: orderedSimilar,
  };
}

/**
 * Scans the repertoire catalog to detect existing songs sharing the same
 * accent-insensitive normalized title.
 */
export function findExistingDuplicateSongIds<
  T extends Pick<DuplicateCheckSong, '_id' | 'title'>,
>(songs: ReadonlyArray<T>): ExistingDuplicateSummary {
  const groups = new Map<string, T[]>();

  for (const song of songs) {
    const key = normalizeSearchText(song.title);
    if (!key) continue;
    const existing = groups.get(key);
    if (existing) {
      existing.push(song);
    } else {
      groups.set(key, [song]);
    }
  }

  const duplicateSongIds = new Set<string>();
  let duplicateGroupCount = 0;
  let extraCount = 0;

  for (const group of groups.values()) {
    if (group.length >= 2) {
      duplicateGroupCount += 1;
      extraCount += group.length - 1;
      for (const song of group) {
        duplicateSongIds.add(song._id);
      }
    }
  }

  return {
    duplicateSongIds,
    duplicateGroupCount,
    extraCount,
  };
}

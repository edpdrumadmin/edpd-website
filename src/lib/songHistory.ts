import { isFreeSongBook, normalizeWorshipCategory } from '@/lib/hymnBooks';
import { normalizeSearchText } from '@/lib/searchNormalize';
import type { DressCode, Song } from '@/sanity/lib/types';

export type NormalizedSectionBucket = 'adoration' | 'louange' | 'choeurs';

export interface SongUsageHistory {
  lastSungDate: string | null;
  lastSungLeader: string | null;
  lastSungKey: string | null;
  lastSungMoment?: string | null;
  timesSung: number;
}

export interface SongHistorySongRef {
  _id?: string | null;
  title?: string | null;
  hymnBook?: string | null;
  hymnNumber?: string | null;
  defaultKey?: string | null;
}

export interface SongHistorySongEntry {
  _key?: string | null;
  customKey?: string | null;
  key?: string | null;
  song?: SongHistorySongRef | null;
}

export interface SongHistoryOrderBlock {
  _key?: string | null;
  _type?: string | null;
  momentLabel?: string | null;
  blockKey?: string | null;
  songs?: SongHistorySongEntry[] | null;
}

export interface SongHistoryCommunionSection {
  enabled?: boolean | null;
  items?: SongHistoryOrderBlock[] | null;
  songs?: SongHistorySongEntry[] | null;
}

export interface SongHistoryPlanInput {
  _id?: string;
  date?: string | null;
  title?: string | null;
  isPublished?: boolean | null;
  leader?: string | null;
  choristers?: Array<string | null> | null;
  backup?: Array<string | null> | null;
  adorationKey?: string | null;
  kompaKey?: string | null;
  dressCode?: DressCode | null;
  orderOfService?: SongHistoryOrderBlock[] | null;
  holyCommunion?: SongHistoryCommunionSection | null;
}

export interface LeaderServiceSongItem {
  _key: string;
  songId: string;
  title: string;
  hymnBook: string | null;
  hymnNumber: string | null;
  key: string | null;
  momentLabel: string;
  blockKey: string | null;
  isCommunion: boolean;
}

export interface LeaderServiceBlock {
  momentLabel: string;
  blockKey: string | null;
  isCommunion: boolean;
  songs: LeaderServiceSongItem[];
}

export interface LeaderServiceSummary {
  planId: string;
  date: string;
  title: string | null;
  primaryKey: string | null;
  adorationKey: string | null;
  kompaKey: string | null;
  dressCode: DressCode | null;
  choristers: string[];
  backup: string[];
  songs: LeaderServiceSongItem[];
  songBlocks: LeaderServiceBlock[];
}

export interface LeaderHistoryEntry {
  normalizedKey: string;
  leaderName: string;
  totalServices: number;
  lastService: LeaderServiceSummary;
  previousServices: LeaderServiceSummary[];
}

interface ExtractedPlanSongUsage {
  songId: string;
  effectiveKey: string | null;
  momentLabel: string | null;
}

function cleanText(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function normalizeLeaderName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function collectBlockUsages(
  blocks: SongHistoryOrderBlock[] | null | undefined,
  sink: ExtractedPlanSongUsage[],
): void {
  if (!Array.isArray(blocks)) return;

  for (const block of blocks) {
    if (!block || (block._type && block._type !== 'songBlock')) continue;
    const blockKey = cleanText(block.blockKey);
    const momentLabel = cleanText(block.momentLabel);
    const entries = block.songs;
    if (!Array.isArray(entries)) continue;

    for (const entry of entries) {
      const songId = cleanText(entry?.song?._id);
      if (!songId) continue;

      const effectiveKey =
        cleanText(entry?.customKey) ||
        cleanText(entry?.key) ||
        blockKey ||
        cleanText(entry?.song?.defaultKey);

      sink.push({ songId, effectiveKey, momentLabel });
    }
  }
}

function collectPlanSongUsages(
  plan: SongHistoryPlanInput,
): Map<string, { effectiveKey: string | null; momentLabel: string | null }> {
  const rawUsages: ExtractedPlanSongUsage[] = [];

  // 1. Main order of service song blocks
  collectBlockUsages(plan.orderOfService, rawUsages);

  // 2. Holy Communion section (only when enabled)
  if (plan.holyCommunion?.enabled) {
    collectBlockUsages(plan.holyCommunion.items, rawUsages);

    if (Array.isArray(plan.holyCommunion.songs)) {
      for (const entry of plan.holyCommunion.songs) {
        const songId = cleanText(entry?.song?._id);
        if (!songId) continue;
        const effectiveKey =
          cleanText(entry?.key) ||
          cleanText(entry?.customKey) ||
          cleanText(entry?.song?.defaultKey);
        rawUsages.push({
          songId,
          effectiveKey,
          momentLabel: 'Sainte-Cène',
        });
      }
    }
  }

  // Deduplicate per service plan while preserving the first resolved non-null key
  const uniqueBySongId = new Map<
    string,
    { effectiveKey: string | null; momentLabel: string | null }
  >();
  for (const usage of rawUsages) {
    const existing = uniqueBySongId.get(usage.songId);
    if (existing === undefined) {
      uniqueBySongId.set(usage.songId, {
        effectiveKey: usage.effectiveKey,
        momentLabel: usage.momentLabel,
      });
    } else if (existing.effectiveKey === null && usage.effectiveKey !== null) {
      uniqueBySongId.set(usage.songId, {
        effectiveKey: usage.effectiveKey,
        momentLabel: existing.momentLabel ?? usage.momentLabel,
      });
    }
  }

  return uniqueBySongId;
}

function extractLeaderServiceBlocks(
  blocks: SongHistoryOrderBlock[] | null | undefined,
  defaultMomentLabel: string,
  isCommunion: boolean,
  planKey: string,
): LeaderServiceBlock[] {
  if (!Array.isArray(blocks)) return [];
  const extractedBlocks: LeaderServiceBlock[] = [];

  blocks.forEach((block, blockIdx) => {
    if (!block || (block._type && block._type !== 'songBlock')) return;
    const momentLabel = cleanText(block.momentLabel) || defaultMomentLabel;
    const blockKey = cleanText(block.blockKey);
    const entries = block.songs;
    if (!Array.isArray(entries)) return;

    const songs: LeaderServiceSongItem[] = [];
    entries.forEach((entry, entryIdx) => {
      const songId = cleanText(entry?.song?._id);
      if (!songId) return;

      const title = cleanText(entry?.song?.title) || '';
      const key =
        cleanText(entry?.customKey) ||
        cleanText(entry?.key) ||
        blockKey ||
        cleanText(entry?.song?.defaultKey);

      songs.push({
        _key:
          cleanText(entry?._key) ||
          `${planKey}-${isCommunion ? 'c' : 'm'}-${blockIdx}-${entryIdx}-${songId}`,
        songId,
        title,
        hymnBook: cleanText(entry?.song?.hymnBook),
        hymnNumber: cleanText(entry?.song?.hymnNumber),
        key,
        momentLabel,
        blockKey,
        isCommunion,
      });
    });

    if (songs.length > 0) {
      extractedBlocks.push({
        momentLabel,
        blockKey,
        isCommunion,
        songs,
      });
    }
  });

  return extractedBlocks;
}

function buildLeaderServiceSummary(
  plan: SongHistoryPlanInput,
  index: number,
): LeaderServiceSummary {
  const planId = cleanText(plan._id) || `plan-${index}`;
  const date = cleanText(plan.date) || '';
  const adorationKey = cleanText(plan.adorationKey);
  const kompaKey = cleanText(plan.kompaKey);

  const mainBlocks = extractLeaderServiceBlocks(
    plan.orderOfService,
    'Adoration',
    false,
    planId,
  );

  let communionBlocks: LeaderServiceBlock[] = [];
  if (plan.holyCommunion?.enabled) {
    communionBlocks = extractLeaderServiceBlocks(
      plan.holyCommunion.items,
      'Sainte-Cène',
      true,
      planId,
    );

    if (
      communionBlocks.length === 0 &&
      Array.isArray(plan.holyCommunion.songs)
    ) {
      const legacySongs: LeaderServiceSongItem[] = [];
      plan.holyCommunion.songs.forEach((entry, entryIdx) => {
        const songId = cleanText(entry?.song?._id);
        if (!songId) return;
        legacySongs.push({
          _key:
            cleanText(entry?._key) || `${planId}-legacy-c-${entryIdx}-${songId}`,
          songId,
          title: cleanText(entry?.song?.title) || '',
          hymnBook: cleanText(entry?.song?.hymnBook),
          hymnNumber: cleanText(entry?.song?.hymnNumber),
          key:
            cleanText(entry?.key) ||
            cleanText(entry?.customKey) ||
            cleanText(entry?.song?.defaultKey),
          momentLabel: 'Sainte-Cène',
          blockKey: null,
          isCommunion: true,
        });
      });

      if (legacySongs.length > 0) {
        communionBlocks = [
          {
            momentLabel: 'Sainte-Cène',
            blockKey: null,
            isCommunion: true,
            songs: legacySongs,
          },
        ];
      }
    }
  }

  const songBlocks = [...mainBlocks, ...communionBlocks];
  const songs = songBlocks.flatMap((block) => block.songs);
  const firstBlockKey =
    songBlocks.find((block) => Boolean(block.blockKey))?.blockKey ?? null;
  const primaryKey = adorationKey || kompaKey || firstBlockKey || null;

  const choristers = Array.isArray(plan.choristers)
    ? plan.choristers
        .map((name) => cleanText(name))
        .filter((name): name is string => Boolean(name))
    : [];

  const backup = Array.isArray(plan.backup)
    ? plan.backup
        .map((name) => cleanText(name))
        .filter((name): name is string => Boolean(name))
    : [];

  return {
    planId,
    date,
    title: cleanText(plan.title),
    primaryKey,
    adorationKey,
    kompaKey,
    dressCode: plan.dressCode ?? null,
    choristers,
    backup,
    songs,
    songBlocks,
  };
}

/**
 * Pure helper that computes each song's usage memory from published worship plans
 * (`isPublished != false`) sorted by `date desc`, inspecting both the main order of
 * service and the Holy Communion section when enabled.
 */
export function computeSongUsageHistory(
  songs: ReadonlyArray<Pick<Song, '_id'>>,
  worshipPlans: ReadonlyArray<SongHistoryPlanInput>,
): Record<string, SongUsageHistory> {
  const history: Record<string, SongUsageHistory> = {};

  for (const song of songs) {
    const id = cleanText(song?._id);
    if (id && !history[id]) {
      history[id] = {
        lastSungDate: null,
        lastSungLeader: null,
        lastSungKey: null,
        timesSung: 0,
      };
    }
  }

  const publishedSortedPlans = [...worshipPlans]
    .filter((plan) => plan && plan.isPublished !== false && cleanText(plan.date))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

  for (const plan of publishedSortedPlans) {
    const planDate = cleanText(plan.date);
    if (!planDate) continue;

    const leaderName = cleanText(plan.leader);
    const songUsages = collectPlanSongUsages(plan);

    for (const [songId, usage] of songUsages.entries()) {
      const current = history[songId] ?? {
        lastSungDate: null,
        lastSungLeader: null,
        lastSungKey: null,
        lastSungMoment: null,
        timesSung: 0,
      };

      if (current.lastSungDate === null) {
        current.lastSungDate = planDate;
        current.lastSungLeader = leaderName;
        current.lastSungKey = usage.effectiveKey;
        current.lastSungMoment = usage.momentLabel;
      }

      current.timesSung += 1;
      history[songId] = current;
    }
  }

  return history;
}

/**
 * Attaches computed usage history fields directly onto a list of song objects.
 */
export function enrichSongsWithUsageHistory<T extends Pick<Song, '_id'>>(
  songs: ReadonlyArray<T>,
  worshipPlans: ReadonlyArray<SongHistoryPlanInput>,
): Array<T & SongUsageHistory> {
  const historyMap = computeSongUsageHistory(songs, worshipPlans);

  return songs.map((song) => {
    const usage = historyMap[song._id] ?? {
      lastSungDate: null,
      lastSungLeader: null,
      lastSungKey: null,
      timesSung: 0,
    };

    return {
      ...song,
      lastSungDate: usage.lastSungDate,
      lastSungLeader: usage.lastSungLeader,
      lastSungKey: usage.lastSungKey,
      lastSungMoment: usage.lastSungMoment ?? null,
      timesSung: usage.timesSung,
    };
  });
}

/**
 * Pure helper that groups published worship plans (`isPublished != false`)
 * sorted by `date desc` by normalized worship leader name.
 */
export function computeLeadersHistory(
  worshipPlans: ReadonlyArray<SongHistoryPlanInput>,
): LeaderHistoryEntry[] {
  const publishedSortedPlans = [...worshipPlans]
    .filter(
      (plan) =>
        plan &&
        plan.isPublished !== false &&
        cleanText(plan.date) &&
        cleanText(plan.leader),
    )
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

  const grouped = new Map<
    string,
    { leaderName: string; services: LeaderServiceSummary[] }
  >();

  publishedSortedPlans.forEach((plan, idx) => {
    const leaderName = cleanText(plan.leader);
    if (!leaderName) return;

    const normalizedKey = normalizeLeaderName(leaderName);
    if (!normalizedKey) return;

    const summary = buildLeaderServiceSummary(plan, idx);
    const existing = grouped.get(normalizedKey);
    if (existing) {
      existing.services.push(summary);
    } else {
      grouped.set(normalizedKey, {
        leaderName,
        services: [summary],
      });
    }
  });

  const entries: LeaderHistoryEntry[] = [];
  for (const [normalizedKey, group] of grouped.entries()) {
    if (group.services.length === 0) continue;
    entries.push({
      normalizedKey,
      leaderName: group.leaderName,
      totalServices: group.services.length,
      lastService: group.services[0],
      previousServices: group.services.slice(1),
    });
  }

  return entries.sort((a, b) => {
    const dateDiff = b.lastService.date.localeCompare(a.lastService.date);
    if (dateDiff !== 0) return dateDiff;
    return a.leaderName.localeCompare(b.leaderName, 'fr-CA', {
      sensitivity: 'base',
    });
  });
}

/**
 * Unifies worship plan section label variants and song metadata into one of
 * the 3 canonical buckets: 'adoration', 'louange', or 'choeurs'.
 */
export function normalizeSectionBucket(
  sectionTitle?: string | null,
  song?: {
    hymnBook?: string | null;
    worshipCategory?: string | null;
    lastSungMoment?: string | null;
  } | null,
): NormalizedSectionBucket {
  const normalizedTitle = normalizeSearchText(sectionTitle ?? '');
  const normalizedMoment = normalizeSearchText(song?.lastSungMoment ?? '');
  const explicitCategory = normalizeWorshipCategory(song?.worshipCategory);

  if (
    isFreeSongBook(song?.hymnBook) ||
    normalizedTitle.includes('choeur') ||
    normalizedTitle.includes('chorus')
  ) {
    return 'choeurs';
  }

  if (
    explicitCategory === 'louange' ||
    normalizedTitle.includes('louange') ||
    normalizedTitle.includes('offrande') ||
    normalizedTitle.includes('praise') ||
    normalizedTitle.includes('offering')
  ) {
    return 'louange';
  }

  if (
    explicitCategory === 'adoration' ||
    normalizedTitle.includes('adoration') ||
    normalizedTitle.includes('worship')
  ) {
    return 'adoration';
  }

  if (
    normalizedMoment.includes('louange') ||
    normalizedMoment.includes('offrande') ||
    normalizedMoment.includes('praise') ||
    normalizedMoment.includes('offering')
  ) {
    return 'louange';
  }

  return 'adoration';
}

/**
 * Evaluates whether a song belongs in a given unified tab ('adoration', 'louange', or 'choeurs').
 * Songs tagged 'both' appear in both Adoration and Louange.
 */
export function songMatchesSectionBucket(
  song: {
    hymnBook?: string | null;
    worshipCategory?: string | null;
    lastSungMoment?: string | null;
  },
  bucket: NormalizedSectionBucket,
  sectionTitle?: string | null,
): boolean {
  if (bucket === 'choeurs') {
    return (
      isFreeSongBook(song.hymnBook) ||
      normalizeSectionBucket(sectionTitle, song) === 'choeurs'
    );
  }

  const explicitCategory = normalizeWorshipCategory(song.worshipCategory);
  if (explicitCategory === 'both') {
    return true;
  }
  if (explicitCategory === 'adoration') {
    return bucket === 'adoration';
  }
  if (explicitCategory === 'louange') {
    return bucket === 'louange';
  }

  if (isFreeSongBook(song.hymnBook)) {
    return false;
  }

  return normalizeSectionBucket(sectionTitle, song) === bucket;
}

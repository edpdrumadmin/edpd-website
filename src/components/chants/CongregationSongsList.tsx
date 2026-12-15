'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, Music, Music2, Search, Users, X } from 'lucide-react';
import { LeadersHistoryView } from '@/components/chants/LeadersHistoryView';
import {
  formatSongReference,
  formatWorshipDate,
  parseMomentLabel,
} from '@/components/worship/formatters';
import {
  ReadingView,
  type ReadableSongItem,
  type ReadingViewItem,
} from '@/components/worship/ReadingView';
import type { AppLocale } from '@/i18n/routing';
import {
  getHymnBookSectionLabel,
  HYMN_BOOK_SECTIONS,
  normalizeHymnBookSection,
  type HymnBookCode,
} from '@/lib/hymnBooks';
import type { LeaderHistoryEntry } from '@/lib/songHistory';
import type { PublicSong, PublicSongBlock } from '@/sanity/lib/types';

type SectionFilter = 'ALL' | HymnBookCode;
type TopMode = 'repertoire' | 'leaders';
type ActiveView = 'sunday' | 'repertoire';
type SortMode = 'default' | 'lastSung';

interface CongregationSongsListProps {
  songBlocks: PublicSongBlock[];
  repertoireSongs?: PublicSong[];
  leadersHistory?: LeaderHistoryEntry[];
}

const ACCENT_COLOR = '#1E1B4B';

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLyricsExcerpt(
  lyrics: string,
  normalizedQuery: string,
): string | null {
  if (!normalizedQuery) return null;
  const lines = lyrics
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

function evaluateSongMatch(
  song: PublicSong,
  sectionFilter: SectionFilter,
  normalizedQuery: string,
  locale: AppLocale,
): { matched: boolean; lyricsExcerpt: string | null } {
  if (sectionFilter !== 'ALL') {
    const normalizedSection = normalizeHymnBookSection(song.hymnBook);
    if (normalizedSection !== sectionFilter) {
      return { matched: false, lyricsExcerpt: null };
    }
  }

  if (!normalizedQuery) {
    return { matched: true, lyricsExcerpt: null };
  }

  const reference = formatSongReference(song) ?? '';
  const sectionLabel = getHymnBookSectionLabel(song.hymnBook, locale, 'full');
  const primaryHaystack = normalizeSearchText(
    [
      song.hymnNumber ?? '',
      reference,
      song.hymnBook ?? '',
      sectionLabel,
      song.title,
    ].join(' '),
  );

  if (primaryHaystack.includes(normalizedQuery)) {
    return { matched: true, lyricsExcerpt: null };
  }

  if (song.lyrics?.trim()) {
    const normalizedLyrics = normalizeSearchText(song.lyrics);
    if (normalizedLyrics.includes(normalizedQuery)) {
      return {
        matched: true,
        lyricsExcerpt: extractLyricsExcerpt(song.lyrics, normalizedQuery),
      };
    }
  }

  return { matched: false, lyricsExcerpt: null };
}

function compareSongs(
  a: PublicSong,
  b: PublicSong,
  sectionFilter: SectionFilter,
  sortMode: SortMode,
  locale: AppLocale,
): number {
  if (sortMode === 'lastSung') {
    const dateA = a.lastSungDate ?? '';
    const dateB = b.lastSungDate ?? '';
    if (dateA && dateB && dateA !== dateB) {
      return dateB.localeCompare(dateA);
    }
    if (Boolean(dateA) !== Boolean(dateB)) {
      return dateA ? -1 : 1;
    }
  }

  if (sectionFilter !== 'ALL' && sectionFilter !== 'CHOEUR') {
    const numA = Number.parseInt(a.hymnNumber ?? '', 10);
    const numB = Number.parseInt(b.hymnNumber ?? '', 10);
    const validA = Number.isFinite(numA);
    const validB = Number.isFinite(numB);
    if (validA && validB && numA !== numB) {
      return numA - numB;
    }
    if (validA !== validB) {
      return validA ? -1 : 1;
    }
  }

  return a.title.localeCompare(b.title, locale === 'en' ? 'en-CA' : 'fr-CA', {
    sensitivity: 'base',
  });
}

function SongHistoryLine({
  song,
  locale,
  lastSungPrefix,
  leaderShortPrefix,
  neverSungLabel,
}: {
  song: PublicSong;
  locale: AppLocale;
  lastSungPrefix: string;
  leaderShortPrefix: string;
  neverSungLabel: string;
}) {
  if (!song.lastSungDate) {
    return (
      <span className="mt-1 block pl-6 text-xs text-slate-500">
        {neverSungLabel}
      </span>
    );
  }

  const formattedDate = formatWorshipDate(song.lastSungDate, locale, 'short');

  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pl-6 text-xs text-slate-500">
      <span>
        {lastSungPrefix}
        {formattedDate}
      </span>
      {song.lastSungLeader && (
        <>
          <span aria-hidden="true" className="text-stone-300">
            ·
          </span>
          <span>
            {leaderShortPrefix}
            {song.lastSungLeader}
          </span>
        </>
      )}
      {song.lastSungKey && (
        <>
          <span aria-hidden="true" className="text-stone-300">
            ·
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-slate-600">
            <Music2 className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{song.lastSungKey}</span>
          </span>
        </>
      )}
    </span>
  );
}

function SongMetaOverline({
  song,
  locale,
}: {
  song: PublicSong;
  locale: AppLocale;
}) {
  const reference = formatSongReference(song);
  const sectionLabel = getHymnBookSectionLabel(song.hymnBook, locale, 'short');

  if (reference) {
    return (
      <span className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium tracking-[0.16em] uppercase">
        <span className="text-amber-700">{reference}</span>
        <span aria-hidden="true" className="text-stone-300">
          ·
        </span>
        <span className="text-slate-500">{sectionLabel}</span>
      </span>
    );
  }

  return (
    <span className="block text-[11px] font-medium tracking-[0.16em] text-slate-500 uppercase">
      {sectionLabel}
    </span>
  );
}

export function CongregationSongsList({
  songBlocks,
  repertoireSongs = [],
  leadersHistory = [],
}: CongregationSongsListProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('chants');

  const hasSundaySongs = songBlocks.length > 0;
  const hasRepertoireSongs = repertoireSongs.length > 0;

  const [topMode, setTopMode] = useState<TopMode>('repertoire');
  const [activeView, setActiveView] = useState<ActiveView>(
    hasSundaySongs ? 'sunday' : 'repertoire',
  );
  const [selectedSection, setSelectedSection] = useState<SectionFilter>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReading, setActiveReading] = useState<ReadingViewItem | null>(
    null,
  );
  const pushedHistoryRef = useRef(false);

  const songsById = useMemo(() => {
    const map = new Map<string, PublicSong>();
    repertoireSongs.forEach((song) => {
      map.set(song._id, song);
    });
    songBlocks.forEach((block) => {
      (block.songs ?? []).forEach((entry) => {
        if (entry?.song?._id && !map.has(entry.song._id)) {
          map.set(entry.song._id, entry.song);
        }
      });
    });
    return map;
  }, [repertoireSongs, songBlocks]);

  const normalizedQuery = useMemo(
    () => normalizeSearchText(searchQuery),
    [searchQuery],
  );
  const hasActiveFilter =
    selectedSection !== 'ALL' || normalizedQuery.length > 0;

  const effectiveView: ActiveView = !hasSundaySongs
    ? 'repertoire'
    : !hasRepertoireSongs
      ? 'sunday'
      : activeView;

  const openLyrics = useCallback(
    (sectionTitle: string, songs: ReadableSongItem[], currentIndex: number) => {
      setActiveReading({
        kind: 'song',
        sectionTitle,
        songs,
        currentIndex,
      });

      if (!pushedHistoryRef.current && typeof window !== 'undefined') {
        window.history.pushState({ chantsReadingView: true }, '');
        pushedHistoryRef.current = true;
      }
    },
    [],
  );

  const closeLyrics = useCallback(() => {
    if (pushedHistoryRef.current && typeof window !== 'undefined') {
      window.history.back();
      return;
    }
    setActiveReading(null);
  }, []);

  const handleSelectSongIndex = useCallback((nextIndex: number) => {
    setActiveReading((current) => {
      if (!current || current.kind !== 'song') return current;
      const clamped = Math.max(
        0,
        Math.min(nextIndex, current.songs.length - 1),
      );
      return {
        ...current,
        currentIndex: clamped,
      };
    });
  }, []);

  useEffect(() => {
    function handlePopState() {
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        setActiveReading(null);
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const filteredSundayBlocks = useMemo(() => {
    return songBlocks
      .map((block, blockIndex) => {
        const { number, title: sectionTitle } = parseMomentLabel(
          block.momentLabel,
        );
        const displayNumber =
          number || String(blockIndex + 1).padStart(2, '0');
        const matchedEntries = (block.songs ?? [])
          .filter((entry): entry is typeof entry & { song: PublicSong } =>
            Boolean(entry?.song),
          )
          .map((entry) => ({
            entry,
            match: evaluateSongMatch(
              entry.song,
              selectedSection,
              normalizedQuery,
              locale,
            ),
          }))
          .filter((item) => item.match.matched);

        if (sortMode === 'lastSung') {
          matchedEntries.sort((a, b) =>
            compareSongs(a.entry.song, b.entry.song, selectedSection, sortMode, locale),
          );
        }

        return {
          block,
          displayNumber,
          sectionTitle,
          matchedEntries,
        };
      })
      .filter((item) => item.matchedEntries.length > 0);
  }, [songBlocks, selectedSection, normalizedQuery, sortMode, locale]);

  const sundayMatchedSongIds = useMemo(() => {
    const ids = new Set<string>();
    filteredSundayBlocks.forEach(({ matchedEntries }) => {
      matchedEntries.forEach(({ entry }) => {
        ids.add(entry.song._id);
      });
    });
    return ids;
  }, [filteredSundayBlocks]);

  const filteredRepertoire = useMemo(() => {
    return repertoireSongs
      .map((song) => ({
        song,
        match: evaluateSongMatch(song, selectedSection, normalizedQuery, locale),
      }))
      .filter((item) => item.match.matched)
      .sort((a, b) =>
        compareSongs(a.song, b.song, selectedSection, sortMode, locale),
      );
  }, [repertoireSongs, selectedSection, normalizedQuery, sortMode, locale]);

  const extraRepertoireMatches = useMemo(() => {
    if (effectiveView !== 'sunday' || !hasActiveFilter) {
      return [];
    }
    return filteredRepertoire.filter(
      ({ song }) => !sundayMatchedSongIds.has(song._id),
    );
  }, [effectiveView, hasActiveFilter, filteredRepertoire, sundayMatchedSongIds]);

  const sectionFilterButtons = useMemo(
    () => [
      { value: 'ALL' as const, label: t('filterAll') },
      ...HYMN_BOOK_SECTIONS.map((section) => ({
        value: section.value,
        label: locale === 'en' ? section.shortLabelEn : section.shortLabelFr,
      })),
    ],
    [locale, t],
  );

  function resetFilters() {
    setSelectedSection('ALL');
    setSearchQuery('');
  }

  function renderSongListItems(
    items: Array<{
      key: string;
      song: PublicSong;
      lyricsExcerpt: string | null;
    }>,
    readingSectionTitle: string,
  ) {
    const readableSongs: ReadableSongItem[] = [];
    const readableIndexByItemIndex = new Map<number, number>();

    items.forEach((item, idx) => {
      if (item.song.lyrics?.trim()) {
        readableIndexByItemIndex.set(idx, readableSongs.length);
        readableSongs.push({
          song: {
            ...item.song,
            defaultKey: null,
          },
          effectiveKey: null,
        });
      }
    });

    return (
      <ul className="divide-y divide-stone-200/80">
        {items.map((item, idx) => {
          const { song, lyricsExcerpt } = item;
          const readableIndex = readableIndexByItemIndex.get(idx);

          return (
            <li key={item.key} className="py-4">
              {readableIndex !== undefined ? (
                <button
                  type="button"
                  onClick={() =>
                    openLyrics(
                      readingSectionTitle,
                      readableSongs,
                      readableIndex,
                    )
                  }
                  aria-label={t('readLyricsAria', { title: song.title })}
                  className="group flex w-full cursor-pointer items-center justify-between gap-4 text-left focus:outline-none"
                >
                  <div className="min-w-0 flex-1">
                    <SongMetaOverline song={song} locale={locale} />
                    <span className="mt-1 flex items-center gap-2 font-serif text-base leading-snug font-medium tracking-tight break-words text-slate-900 transition-colors group-hover:text-[#1E1B4B] md:text-[17px]">
                      <Music
                        className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-[#1E1B4B]"
                        aria-hidden="true"
                      />
                      <span className="break-words">{song.title}</span>
                    </span>
                    <SongHistoryLine
                      song={song}
                      locale={locale}
                      lastSungPrefix={t('lastSungPrefix')}
                      leaderShortPrefix={t('leaderShortPrefix')}
                      neverSungLabel={t('neverSungLabel')}
                    />
                    {lyricsExcerpt && (
                      <p className="mt-1.5 pl-6 font-serif text-xs leading-relaxed italic text-slate-500">
                        « {lyricsExcerpt} »
                      </p>
                    )}
                  </div>

                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-stone-400 transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#1E1B4B]"
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <div className="min-w-0">
                  <SongMetaOverline song={song} locale={locale} />
                  <p className="mt-1 flex items-center gap-2 font-serif text-base leading-snug font-medium tracking-tight break-words text-slate-900 md:text-[17px]">
                    <Music
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <span className="break-words">{song.title}</span>
                  </p>
                  <SongHistoryLine
                    song={song}
                    locale={locale}
                    lastSungPrefix={t('lastSungPrefix')}
                    leaderShortPrefix={t('leaderShortPrefix')}
                    neverSungLabel={t('neverSungLabel')}
                  />
                  {lyricsExcerpt && (
                    <p className="mt-1.5 pl-6 font-serif text-xs leading-relaxed italic text-slate-500">
                      « {lyricsExcerpt} »
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  const totalDisplayed =
    effectiveView === 'sunday'
      ? filteredSundayBlocks.reduce(
          (sum, b) => sum + b.matchedEntries.length,
          0,
        ) + extraRepertoireMatches.length
      : filteredRepertoire.length;

  return (
    <>
      {/* Sober Top View Switcher: Song Repertoire vs History by Leader (rounded-sm, 1px border) */}
      <div
        role="tablist"
        aria-label={t('viewSwitcherAria')}
        className="mb-8 grid grid-cols-2 rounded-sm border border-stone-300 bg-white divide-x divide-stone-300 overflow-hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={topMode === 'repertoire'}
          onClick={() => setTopMode('repertoire')}
          className={`inline-flex cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase transition ${
            topMode === 'repertoire'
              ? 'bg-[#1E1B4B] text-white'
              : 'text-slate-700 hover:bg-stone-50 hover:text-slate-950'
          }`}
        >
          <Music className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('viewRepertoire')}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={topMode === 'leaders'}
          onClick={() => setTopMode('leaders')}
          className={`inline-flex cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase transition ${
            topMode === 'leaders'
              ? 'bg-[#1E1B4B] text-white'
              : 'text-slate-700 hover:bg-stone-50 hover:text-slate-950'
          }`}
        >
          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('viewLeaders')}</span>
        </button>
      </div>

      {topMode === 'leaders' ? (
        <LeadersHistoryView
          leadersHistory={leadersHistory}
          songsById={songsById}
          onOpenLyrics={openLyrics}
        />
      ) : (
        <>
          {/* Editorial Directory Controls: View Tabs, Search Bar & Section Filters */}
          <div className="mb-9 space-y-4">
        {hasSundaySongs && hasRepertoireSongs && (
          <div
            role="tablist"
            className="flex items-center gap-6 border-b border-stone-300"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveView === 'sunday'}
              onClick={() => setActiveView('sunday')}
              className={`-mb-px cursor-pointer border-b-2 pb-2.5 text-xs font-semibold tracking-[0.16em] uppercase transition ${
                effectiveView === 'sunday'
                  ? 'border-[#1E1B4B] text-[#1E1B4B]'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t('sundayTab')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveView === 'repertoire'}
              onClick={() => setActiveView('repertoire')}
              className={`-mb-px cursor-pointer border-b-2 pb-2.5 text-xs font-semibold tracking-[0.16em] uppercase transition ${
                effectiveView === 'repertoire'
                  ? 'border-[#1E1B4B] text-[#1E1B4B]'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t('repertoireTab')} ({repertoireSongs.length})
            </button>
          </div>
        )}

        {/* Instant Search Input (Number, Title, or Lyrics Excerpt) */}
        <div className="relative">
          <label htmlFor="chants-repertoire-search" className="sr-only">
            {t('searchLabel')}
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="chants-repertoire-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full rounded-sm border border-stone-300 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-950 placeholder:text-slate-400 transition focus:border-[#1E1B4B] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t('clearSearchAria')}
              className="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-slate-400 transition hover:bg-stone-100 hover:text-slate-800"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Sober Section Filter Bar & Sort Option (rounded-sm, 1px fine border, zero pill badges) */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div
            role="group"
            aria-label={t('filterSectionAria')}
            className="flex flex-wrap gap-1.5"
          >
            {sectionFilterButtons.map((option) => {
              const isActive = selectedSection === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedSection(option.value)}
                  className={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium tracking-wide transition ${
                    isActive
                      ? 'border-[#1E1B4B] bg-[#1E1B4B] text-white'
                      : 'border-stone-300 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-950'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label={t('sortAria')}
            className="flex shrink-0 items-center gap-1.5 self-start"
          >
            <span className="text-[11px] font-medium tracking-[0.14em] text-slate-400 uppercase">
              {t('sortLabel')}
            </span>
            <div className="inline-flex rounded-sm border border-stone-300 bg-white divide-x divide-stone-300 overflow-hidden">
              <button
                type="button"
                aria-pressed={sortMode === 'default'}
                onClick={() => setSortMode('default')}
                className={`cursor-pointer px-2.5 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                  sortMode === 'default'
                    ? 'bg-[#1E1B4B] text-white'
                    : 'text-slate-700 hover:bg-stone-50 hover:text-slate-950'
                }`}
              >
                {t('sortDefault')}
              </button>
              <button
                type="button"
                aria-pressed={sortMode === 'lastSung'}
                onClick={() => setSortMode('lastSung')}
                className={`cursor-pointer px-2.5 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                  sortMode === 'lastSung'
                    ? 'bg-[#1E1B4B] text-white'
                    : 'text-slate-700 hover:bg-stone-50 hover:text-slate-950'
                }`}
              >
                {t('sortLastSung')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Empty Search / Filter State */}
      {totalDisplayed === 0 ? (
        <div className="rounded-sm border border-dashed border-stone-300 bg-white/60 p-8 text-center">
          <p className="font-serif text-lg font-medium text-slate-900">
            {t('noResultsTitle')}
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            {t('noResultsDescription')}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex cursor-pointer items-center rounded-sm border border-stone-300 bg-white px-4 py-2 text-xs font-medium tracking-wide text-slate-800 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
            >
              {t('resetFilters')}
            </button>
          )}
        </div>
      ) : effectiveView === 'sunday' ? (
        <div className="space-y-12">
          {filteredSundayBlocks.length > 0 && (
            <ol className="space-y-12">
              {filteredSundayBlocks.map(
                ({ block, displayNumber, sectionTitle, matchedEntries }) => (
                  <li key={block._key}>
                    {/* Classic Hymnal Table-of-Contents Section Heading */}
                    <div className="flex items-baseline justify-between gap-4 border-b-2 border-[#1E1B4B]/25 pb-3">
                      <h2 className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.18em] uppercase md:text-sm">
                        <span className="text-amber-700">{displayNumber}</span>
                        <span aria-hidden="true" className="text-stone-300">
                          ·
                        </span>
                        <span className="text-slate-950">{sectionTitle}</span>
                      </h2>
                      <span className="shrink-0 text-[11px] font-medium tracking-[0.16em] text-slate-400 uppercase">
                        {t('songCount', { count: matchedEntries.length })}
                      </span>
                    </div>

                    {renderSongListItems(
                      matchedEntries.map(({ entry, match }, idx) => ({
                        key: entry._key || `${entry.song._id}-${idx}`,
                        song: entry.song,
                        lyricsExcerpt: match.lyricsExcerpt,
                      })),
                      sectionTitle,
                    )}
                  </li>
                ),
              )}
            </ol>
          )}

          {extraRepertoireMatches.length > 0 && (
            <section>
              <div className="flex items-baseline justify-between gap-4 border-b-2 border-stone-300 pb-3">
                <h2 className="text-xs font-semibold tracking-[0.18em] text-slate-900 uppercase md:text-sm">
                  {t('repertoireMatchesHeading')}
                </h2>
                <span className="shrink-0 text-[11px] font-medium tracking-[0.16em] text-slate-400 uppercase">
                  {t('songCount', { count: extraRepertoireMatches.length })}
                </span>
              </div>

              {renderSongListItems(
                extraRepertoireMatches.map(({ song, match }) => ({
                  key: `rep-${song._id}`,
                  song,
                  lyricsExcerpt: match.lyricsExcerpt,
                })),
                t('repertoireHeading'),
              )}
            </section>
          )}
        </div>
      ) : (
        <section>
          <div className="flex items-baseline justify-between gap-4 border-b-2 border-[#1E1B4B]/25 pb-3">
            <h2 className="text-xs font-semibold tracking-[0.18em] text-slate-950 uppercase md:text-sm">
              {selectedSection === 'ALL'
                ? t('repertoireHeading')
                : getHymnBookSectionLabel(selectedSection, locale, 'full')}
            </h2>
            <span className="shrink-0 text-[11px] font-medium tracking-[0.16em] text-slate-400 uppercase">
              {t('songCount', { count: filteredRepertoire.length })}
            </span>
          </div>

          {renderSongListItems(
            filteredRepertoire.map(({ song, match }) => ({
              key: song._id,
              song,
              lyricsExcerpt: match.lyricsExcerpt,
            })),
            selectedSection === 'ALL'
              ? t('repertoireHeading')
              : getHymnBookSectionLabel(selectedSection, locale, 'full'),
          )}
        </section>
      )}
        </>
      )}

      <ReadingView
        item={activeReading}
        accentColor={ACCENT_COLOR}
        onBack={closeLyrics}
        onSelectSongIndex={handleSelectSongIndex}
      />
    </>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, Music, Music2, Search, Users, X } from 'lucide-react';
import { LeadersHistoryView } from '@/components/chants/LeadersHistoryView';
import {
  formatSongReference,
  formatWorshipDate,
} from '@/components/worship/formatters';
import {
  ReadingView,
  type ReadableSongItem,
  type ReadingViewItem,
} from '@/components/worship/ReadingView';
import type { AppLocale } from '@/i18n/routing';
import {
  getHymnBookSectionLabel,
  type RepertoireQuickTab,
} from '@/lib/hymnBooks';
import {
  extractMatchingLyricsExcerpt,
  extractSongSearchableText,
  normalizeSearchText,
} from '@/lib/searchNormalize';
import {
  songMatchesSectionBucket,
  type LeaderHistoryEntry,
} from '@/lib/songHistory';
import type { PublicSong, PublicSongBlock } from '@/sanity/lib/types';

type TopMode = 'repertoire' | 'leaders';

interface CongregationSongsListProps {
  songBlocks?: PublicSongBlock[];
  repertoireSongs?: PublicSong[];
  leadersHistory?: LeaderHistoryEntry[];
}

const ACCENT_COLOR = '#1E1B4B';

function evaluateSongSearch(
  song: PublicSong,
  normalizedQuery: string,
  locale: AppLocale,
): { matched: boolean; lyricsExcerpt: string | null } {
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

  const fullSearchable = extractSongSearchableText(song);
  if (fullSearchable.includes(normalizedQuery)) {
    return {
      matched: true,
      lyricsExcerpt: extractMatchingLyricsExcerpt(song.lyrics, normalizedQuery),
    };
  }

  return { matched: false, lyricsExcerpt: null };
}

function SongHistoryLine({
  song,
  locale,
  lastSungPrefix,
  leaderShortPrefix,
  keyBoldPrefix,
  neverSungLabel,
}: {
  song: PublicSong;
  locale: AppLocale;
  lastSungPrefix: string;
  leaderShortPrefix: string;
  keyBoldPrefix: string;
  neverSungLabel: string;
}) {
  if (!song.lastSungDate) {
    return (
      <span className="mt-1.5 block pl-6 text-xs font-semibold text-slate-900">
        {neverSungLabel}
      </span>
    );
  }

  const formattedDate = formatWorshipDate(song.lastSungDate, locale, 'short');

  return (
    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-6 text-xs text-slate-700">
      <span className="font-semibold text-slate-900">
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
            <strong className="font-semibold text-slate-900">
              {song.lastSungLeader}
            </strong>
          </span>
        </>
      )}
      {song.lastSungKey && (
        <>
          <span aria-hidden="true" className="text-stone-300">
            ·
          </span>
          <span className="inline-flex items-center gap-1">
            <span>{keyBoldPrefix}</span>
            <Music2
              className="h-3.5 w-3.5 shrink-0 text-slate-700"
              aria-hidden="true"
            />
            <strong className="font-semibold text-slate-900">
              {song.lastSungKey}
            </strong>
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

  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium tracking-[0.16em] uppercase">
      {reference && (
        <>
          <span className="text-amber-700">{reference}</span>
          <span aria-hidden="true" className="text-stone-300">
            ·
          </span>
        </>
      )}
      <span className="text-slate-500">{sectionLabel}</span>
    </span>
  );
}

export function CongregationSongsList({
  songBlocks = [],
  repertoireSongs = [],
  leadersHistory = [],
}: CongregationSongsListProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('chants');

  const [topMode, setTopMode] = useState<TopMode>('repertoire');
  const [activeTab, setActiveTab] = useState<RepertoireQuickTab>('adoration');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReading, setActiveReading] = useState<ReadingViewItem | null>(
    null,
  );
  const pushedHistoryRef = useRef(false);

  // Track any Sunday block section titles per song for unified bucket classification
  const sectionTitleBySongId = useMemo(() => {
    const map = new Map<string, string>();
    for (const block of songBlocks) {
      for (const entry of block.songs ?? []) {
        if (entry?.song?._id && block.momentLabel && !map.has(entry.song._id)) {
          map.set(entry.song._id, block.momentLabel);
        }
      }
    }
    return map;
  }, [songBlocks]);

  // Merge full repertoire with any Sunday block songs (deduplicated by _id)
  const allCatalogSongs = useMemo(() => {
    const byId = new Map<string, PublicSong>();
    for (const song of repertoireSongs) {
      byId.set(song._id, song);
    }
    for (const block of songBlocks) {
      for (const entry of block.songs ?? []) {
        if (entry?.song?._id && !byId.has(entry.song._id)) {
          byId.set(entry.song._id, entry.song);
        }
      }
    }
    return Array.from(byId.values()).sort((a, b) =>
      a.title.localeCompare(b.title, locale === 'en' ? 'en-CA' : 'fr-CA', {
        sensitivity: 'base',
      }),
    );
  }, [repertoireSongs, songBlocks, locale]);

  const songsById = useMemo(() => {
    const map = new Map<string, PublicSong>();
    allCatalogSongs.forEach((song) => {
      map.set(song._id, song);
    });
    return map;
  }, [allCatalogSongs]);

  const normalizedQuery = useMemo(
    () => normalizeSearchText(searchQuery),
    [searchQuery],
  );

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

  const tabSongs = useMemo(() => {
    return allCatalogSongs
      .filter((song) =>
        songMatchesSectionBucket(
          song,
          activeTab,
          sectionTitleBySongId.get(song._id) ?? song.lastSungMoment,
        ),
      )
      .map((song) => ({
        song,
        match: evaluateSongSearch(song, normalizedQuery, locale),
      }))
      .filter((item) => item.match.matched);
  }, [
    allCatalogSongs,
    activeTab,
    sectionTitleBySongId,
    normalizedQuery,
    locale,
  ]);

  const activeTabTitle =
    activeTab === 'adoration'
      ? t('momentAdoration')
      : activeTab === 'louange'
        ? t('momentLouange')
        : t('momentChoeurs');

  const readableSongs: ReadableSongItem[] = [];
  const readableIndexBySongId = new Map<string, number>();
  tabSongs.forEach(({ song }) => {
    if (song.lyrics?.trim()) {
      readableIndexBySongId.set(song._id, readableSongs.length);
      readableSongs.push({
        song: {
          ...song,
          defaultKey: song.lastSungKey ?? null,
        },
        effectiveKey: song.lastSungKey ?? null,
      });
    }
  });

  return (
    <>
      {/* Sober Top View Switcher: Song Repertoire vs History by Leader */}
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
        <div className="space-y-6">
          {/* Single Instant Search Input */}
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

          {/* 3 Direct Main Buttons: Adoration | Louange | Chœurs */}
          <div
            role="tablist"
            aria-label={t('momentFilterAria')}
            className="grid grid-cols-3 rounded-sm border border-stone-300 bg-white divide-x divide-stone-300 overflow-hidden"
          >
            {(
              [
                { value: 'adoration', label: t('momentAdoration') },
                { value: 'louange', label: t('momentLouange') },
                { value: 'choeurs', label: t('momentChoeurs') },
              ] as const
            ).map((option) => {
              const isActive = activeTab === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(option.value)}
                  className={`cursor-pointer px-3 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase transition ${
                    isActive
                      ? 'bg-[#1E1B4B] text-white'
                      : 'text-slate-700 hover:bg-stone-50 hover:text-slate-950'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Active Tab Song List */}
          <section>
            <div className="flex items-baseline justify-between gap-4 border-b-2 border-[#1E1B4B]/25 pb-3">
              <h2 className="font-serif text-lg font-semibold tracking-tight text-slate-950">
                {activeTabTitle}
              </h2>
              <span className="shrink-0 text-[11px] font-medium tracking-[0.16em] text-slate-500 uppercase">
                {t('songCount', { count: tabSongs.length })}
              </span>
            </div>

            {tabSongs.length === 0 ? (
              <div className="mt-4 rounded-sm border border-dashed border-stone-300 bg-white/60 p-8 text-center">
                <p className="font-serif text-lg font-medium text-slate-900">
                  {t('noResultsTitle')}
                </p>
                <p className="mt-1.5 text-sm text-slate-500">
                  {t('noResultsDescription')}
                </p>
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="mt-4 inline-flex cursor-pointer items-center rounded-sm border border-stone-300 bg-white px-4 py-2 text-xs font-medium tracking-wide text-slate-800 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
                  >
                    {t('resetFilters')}
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-stone-200/80">
                {tabSongs.map(({ song, match }) => {
                  const readableIndex = readableIndexBySongId.get(song._id);

                  return (
                    <li key={song._id} className="py-4">
                      {readableIndex !== undefined ? (
                        <button
                          type="button"
                          onClick={() =>
                            openLyrics(
                              activeTabTitle,
                              readableSongs,
                              readableIndex,
                            )
                          }
                          aria-label={t('readLyricsAria', {
                            title: song.title,
                          })}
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
                              keyBoldPrefix={t('keyBoldPrefix')}
                              neverSungLabel={t('neverSungLabel')}
                            />
                            {match.lyricsExcerpt && (
                              <p className="mt-1.5 pl-6 font-serif text-xs leading-relaxed italic text-slate-500">
                                « {match.lyricsExcerpt} »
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
                            keyBoldPrefix={t('keyBoldPrefix')}
                            neverSungLabel={t('neverSungLabel')}
                          />
                          {match.lyricsExcerpt && (
                            <p className="mt-1.5 pl-6 font-serif text-xs leading-relaxed italic text-slate-500">
                              « {match.lyricsExcerpt} »
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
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

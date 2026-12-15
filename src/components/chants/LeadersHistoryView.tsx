'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Music,
  Music2,
} from 'lucide-react';
import {
  formatSongReference,
  formatWorshipDate,
} from '@/components/worship/formatters';
import type { ReadableSongItem } from '@/components/worship/ReadingView';
import type { AppLocale } from '@/i18n/routing';
import type {
  LeaderHistoryEntry,
  LeaderServiceSummary,
} from '@/lib/songHistory';
import type { PublicSong } from '@/sanity/lib/types';

interface LeadersHistoryViewProps {
  leadersHistory: LeaderHistoryEntry[];
  songsById: Map<string, PublicSong>;
  onOpenLyrics: (
    sectionTitle: string,
    songs: ReadableSongItem[],
    currentIndex: number,
  ) => void;
}

function AccordionServiceRow({
  service,
  isOpen,
  onToggle,
  locale,
  songsById,
  onOpenLyrics,
  songCountLabel,
  readLyricsAria,
  noSongsLabel,
}: {
  service: LeaderServiceSummary;
  isOpen: boolean;
  onToggle: () => void;
  locale: AppLocale;
  songsById: Map<string, PublicSong>;
  onOpenLyrics: (
    sectionTitle: string,
    songs: ReadableSongItem[],
    currentIndex: number,
  ) => void;
  songCountLabel: string;
  readLyricsAria: (title: string) => string;
  noSongsLabel: string;
}) {
  const formattedDate = formatWorshipDate(service.date, locale, 'compactLong');

  const readableSongs: ReadableSongItem[] = [];
  const readableIndexByItemKey = new Map<string, number>();

  if (isOpen) {
    service.songs.forEach((item) => {
      const fullSong = songsById.get(item.songId);
      if (fullSong?.lyrics?.trim()) {
        readableIndexByItemKey.set(item._key, readableSongs.length);
        readableSongs.push({
          song: {
            ...fullSong,
            defaultKey: item.key,
          },
          effectiveKey: item.key,
        });
      }
    });
  }

  return (
    <div>
      {/* Compact Closed Sunday Header: Date + Song Count + Chevron */}
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-stone-50/80 sm:px-5"
      >
        <span className="font-serif text-base font-semibold tracking-tight text-slate-950">
          {formattedDate}
        </span>

        <span className="flex shrink-0 items-center gap-2.5 text-xs font-medium text-slate-500">
          <span>{songCountLabel}</span>
          {isOpen ? (
            <ChevronDown
              className="h-4 w-4 text-[#1E1B4B]"
              aria-hidden="true"
            />
          ) : (
            <ChevronRight
              className="h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
          )}
        </span>
      </button>

      {/* Accordion Body: Songs Performed That Sunday Only */}
      {isOpen && (
        <div className="border-t border-stone-200 bg-stone-50/40 px-4 py-2 sm:px-5">
          {service.songs.length === 0 ? (
            <p className="py-3 text-xs italic text-slate-500">{noSongsLabel}</p>
          ) : (
            <ul className="divide-y divide-stone-200/80">
              {service.songs.map((item) => {
                const reference = formatSongReference({
                  hymnBook: item.hymnBook,
                  hymnNumber: item.hymnNumber,
                });
                const readableIndex = readableIndexByItemKey.get(item._key);

                const rowContent = (
                  <>
                    <div className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-serif text-base leading-snug font-medium tracking-tight text-slate-900 transition-colors group-hover:text-[#1E1B4B]">
                        <Music
                          className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-[#1E1B4B]"
                          aria-hidden="true"
                        />
                        <span className="break-words">{item.title}</span>
                        {reference && (
                          <span className="font-sans text-[11px] font-medium tracking-[0.14em] text-amber-700 uppercase">
                            · {reference}
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      {item.key && (
                        <span className="inline-flex items-center gap-1 rounded-sm border border-stone-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-900">
                          <Music2
                            className="h-3 w-3 shrink-0 text-slate-600"
                            aria-hidden="true"
                          />
                          <span>{item.key}</span>
                        </span>
                      )}
                      {readableIndex !== undefined && (
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-stone-400 transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#1E1B4B]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </>
                );

                return (
                  <li key={item._key} className="py-3">
                    {readableIndex !== undefined ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenLyrics(
                            formattedDate,
                            readableSongs,
                            readableIndex,
                          )
                        }
                        aria-label={readLyricsAria(item.title)}
                        className="group flex w-full cursor-pointer items-center justify-between gap-3 text-left focus:outline-none"
                      >
                        {rowContent}
                      </button>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        {rowContent}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function LeadersHistoryView({
  leadersHistory,
  songsById,
  onOpenLyrics,
}: LeadersHistoryViewProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('chants');

  const [selectedLeaderKey, setSelectedLeaderKey] = useState<string>(
    leadersHistory[0]?.normalizedKey ?? '',
  );
  const [expandedServiceIds, setExpandedServiceIds] = useState<
    Record<string, boolean>
  >({});

  const activeLeader = useMemo(() => {
    return (
      leadersHistory.find(
        (entry) => entry.normalizedKey === selectedLeaderKey,
      ) ??
      leadersHistory[0] ??
      null
    );
  }, [leadersHistory, selectedLeaderKey]);

  function toggleService(planId: string) {
    setExpandedServiceIds((prev) => ({
      ...prev,
      [planId]: !prev[planId],
    }));
  }

  if (leadersHistory.length === 0 || !activeLeader) {
    return (
      <div className="rounded-sm border border-dashed border-stone-300 bg-white/60 p-8 text-center">
        <p className="font-serif text-lg font-medium text-slate-900">
          {t('leaderHistory.emptyTitle')}
        </p>
        <p className="mt-1.5 text-sm text-slate-500">
          {t('leaderHistory.emptyDescription')}
        </p>
      </div>
    );
  }

  const allServices = [
    activeLeader.lastService,
    ...activeLeader.previousServices,
  ];

  return (
    <div className="space-y-6">
      {/* Sober Leader Selector */}
      <div className="rounded-sm border border-stone-300 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="chants-leader-selector"
              className="block text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase"
            >
              {t('leaderHistory.selectLeaderLabel')}
            </label>
            <select
              id="chants-leader-selector"
              value={activeLeader.normalizedKey}
              onChange={(event) => {
                setSelectedLeaderKey(event.target.value);
                setExpandedServiceIds({});
              }}
              className="mt-1.5 w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-slate-950 transition focus:border-[#1E1B4B] focus:outline-none"
            >
              {leadersHistory.map((entry) => (
                <option key={entry.normalizedKey} value={entry.normalizedKey}>
                  {entry.leaderName} —{' '}
                  {t('leaderHistory.serviceCount', {
                    count: entry.totalServices,
                  })}
                </option>
              ))}
            </select>
          </div>

          <p className="shrink-0 text-xs font-medium text-slate-600 sm:pb-2">
            {t('leaderHistory.serviceCount', {
              count: activeLeader.totalServices,
            })}
          </p>
        </div>
      </div>

      {/* Compact Closed List of Sundays -> Click to Expand Songs */}
      <div className="rounded-sm border border-stone-300 bg-white divide-y divide-stone-200 overflow-hidden">
        {allServices.map((service) => (
          <AccordionServiceRow
            key={service.planId}
            service={service}
            isOpen={Boolean(expandedServiceIds[service.planId])}
            onToggle={() => toggleService(service.planId)}
            locale={locale}
            songsById={songsById}
            onOpenLyrics={onOpenLyrics}
            songCountLabel={t('songCount', { count: service.songs.length })}
            readLyricsAria={(title) => t('readLyricsAria', { title })}
            noSongsLabel={t('leaderHistory.noSongsRecorded')}
          />
        ))}
      </div>
    </div>
  );
}

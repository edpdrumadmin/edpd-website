'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  ArrowRight,
  ChevronDown,
  Music,
  Music2,
  Shirt,
  Users,
} from 'lucide-react';
import {
  formatSongReference,
  formatWorshipDate,
  parseMomentLabel,
} from '@/components/worship/formatters';
import type { ReadableSongItem } from '@/components/worship/ReadingView';
import type { AppLocale } from '@/i18n/routing';
import { resolveDressCodeColors } from '@/lib/outfitColors';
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

function ServiceSongList({
  service,
  locale,
  songsById,
  onOpenLyrics,
  readLyricsAria,
  noSongsLabel,
}: {
  service: LeaderServiceSummary;
  locale: AppLocale;
  songsById: Map<string, PublicSong>;
  onOpenLyrics: (
    sectionTitle: string,
    songs: ReadableSongItem[],
    currentIndex: number,
  ) => void;
  readLyricsAria: (title: string) => string;
  noSongsLabel: string;
}) {
  if (service.songs.length === 0) {
    return <p className="text-xs italic text-slate-500">{noSongsLabel}</p>;
  }

  const readableSongs: ReadableSongItem[] = [];
  const readableIndexByItemKey = new Map<string, number>();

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

  const formattedDate = formatWorshipDate(service.date, locale, 'short');

  return (
    <ul className="divide-y divide-stone-200/80">
      {service.songs.map((item) => {
        const reference = formatSongReference({
          hymnBook: item.hymnBook,
          hymnNumber: item.hymnNumber,
        });
        const parsedMoment = parseMomentLabel(item.momentLabel);
        const readableIndex = readableIndexByItemKey.get(item._key);

        const content = (
          <>
            <div className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium tracking-[0.15em] uppercase">
                {reference && (
                  <>
                    <span className="text-amber-700">{reference}</span>
                    <span aria-hidden="true" className="text-stone-300">
                      ·
                    </span>
                  </>
                )}
                <span className="text-slate-500">{parsedMoment.title}</span>
              </span>

              <span className="mt-0.5 flex items-center gap-2 font-serif text-base leading-snug font-medium tracking-tight break-words text-slate-900 transition-colors group-hover:text-[#1E1B4B]">
                <Music
                  className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-[#1E1B4B]"
                  aria-hidden="true"
                />
                <span className="break-words">{item.title}</span>
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {item.key && (
                <span className="inline-flex items-center gap-1 rounded-sm border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-medium text-slate-700">
                  <Music2
                    className="h-3 w-3 shrink-0 text-slate-400"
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
                  onOpenLyrics(formattedDate, readableSongs, readableIndex)
                }
                aria-label={readLyricsAria(item.title)}
                className="group flex w-full cursor-pointer items-center justify-between gap-3 text-left focus:outline-none"
              >
                {content}
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3">
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ServiceMetaStrip({
  service,
  locale,
  t,
}: {
  service: LeaderServiceSummary;
  locale: AppLocale;
  t: ReturnType<typeof useTranslations<'chants'>>;
}) {
  const dressColors = resolveDressCodeColors(
    service.dressCode?.isFreeChoice ? null : service.dressCode?.colors,
    locale,
  );
  const allTeam = [...service.choristers, ...service.backup];
  const hasAnyMeta =
    Boolean(service.primaryKey) ||
    allTeam.length > 0 ||
    dressColors.length > 0 ||
    Boolean(service.dressCode?.isFreeChoice);

  if (!hasAnyMeta) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-stone-200 py-3 text-xs text-slate-600">
      {service.primaryKey && (
        <div className="inline-flex items-center gap-1.5">
          <Music2
            className="h-3.5 w-3.5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span className="text-[11px] font-medium tracking-[0.14em] text-slate-400 uppercase">
            {t('leaderHistory.keyLabel')}
          </span>
          <span className="font-semibold text-slate-900">
            {service.primaryKey}
          </span>
        </div>
      )}

      {allTeam.length > 0 && (
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <Users
            className="h-3.5 w-3.5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <span className="text-[11px] font-medium tracking-[0.14em] text-slate-400 uppercase">
            {t('leaderHistory.choristersLabel')}
          </span>
          <span className="text-slate-700">{allTeam.join(', ')}</span>
        </div>
      )}

      {(dressColors.length > 0 || service.dressCode?.isFreeChoice) && (
        <div className="inline-flex items-center gap-1.5">
          <Shirt
            className="h-3.5 w-3.5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          {service.dressCode?.isFreeChoice && dressColors.length === 0 ? (
            <span className="text-slate-600">
              {t('leaderHistory.freeDressCode')}
            </span>
          ) : (
            <span className="inline-flex flex-wrap items-center gap-2">
              {dressColors.map((color, colorIdx) => (
                <span
                  key={`${color.label}-${color.hex}-${colorIdx}`}
                  className="inline-flex items-center gap-1.5 text-slate-700"
                >
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm border border-stone-300"
                    style={{ backgroundColor: color.hex }}
                    aria-hidden="true"
                  />
                  <span>{color.label}</span>
                </span>
              ))}
            </span>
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

  function togglePreviousService(planId: string) {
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

  const latestFormattedDate = formatWorshipDate(
    activeLeader.lastService.date,
    locale,
    'long',
  );

  return (
    <div className="space-y-8">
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

          <p className="shrink-0 text-xs text-slate-500 sm:pb-2">
            {t('leaderHistory.serviceCount', {
              count: activeLeader.totalServices,
            })}
          </p>
        </div>
      </div>

      {/* Priority Card: Latest Service */}
      <section className="rounded-sm border border-stone-300 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-amber-700 uppercase">
              {t('leaderHistory.latestServiceEyebrow')} · {latestFormattedDate}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-slate-950">
              {activeLeader.leaderName}
            </h2>
            {activeLeader.lastService.title && (
              <p className="mt-0.5 text-sm text-slate-600">
                {activeLeader.lastService.title}
              </p>
            )}
          </div>

          <span className="text-[11px] font-medium tracking-[0.16em] text-slate-400 uppercase">
            {t('songCount', { count: activeLeader.lastService.songs.length })}
          </span>
        </div>

        <ServiceMetaStrip
          service={activeLeader.lastService}
          locale={locale}
          t={t}
        />

        <ServiceSongList
          service={activeLeader.lastService}
          locale={locale}
          songsById={songsById}
          onOpenLyrics={onOpenLyrics}
          readLyricsAria={(title) => t('readLyricsAria', { title })}
          noSongsLabel={t('leaderHistory.noSongsRecorded')}
        />
      </section>

      {/* Previous Services Accordion */}
      {activeLeader.previousServices.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-4 border-b border-stone-300 pb-2.5">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-slate-900 uppercase">
              {t('leaderHistory.previousServicesTitle')}
            </h3>
            <span className="text-[11px] font-medium tracking-[0.16em] text-slate-400 uppercase">
              {t('leaderHistory.serviceCount', {
                count: activeLeader.previousServices.length,
              })}
            </span>
          </div>

          <div className="space-y-2.5">
            {activeLeader.previousServices.map((service) => {
              const isOpen = Boolean(expandedServiceIds[service.planId]);
              const formattedDate = formatWorshipDate(
                service.date,
                locale,
                'long',
              );

              return (
                <div
                  key={service.planId}
                  className="rounded-sm border border-stone-200 bg-white"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => togglePreviousService(service.planId)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-stone-50/70"
                  >
                    <div className="min-w-0">
                      <p className="font-serif text-base font-medium text-slate-900">
                        {formattedDate}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        <span>
                          {t('songCount', { count: service.songs.length })}
                        </span>
                        {service.primaryKey && (
                          <>
                            <span aria-hidden="true" className="text-stone-300">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                              <Music2
                                className="h-3 w-3 text-slate-400"
                                aria-hidden="true"
                              />
                              <span>{service.primaryKey}</span>
                            </span>
                          </>
                        )}
                        {service.title && (
                          <>
                            <span aria-hidden="true" className="text-stone-300">
                              ·
                            </span>
                            <span className="truncate">{service.title}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#1E1B4B]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <div className="border-t border-stone-200 px-4 py-4 space-y-3">
                      <ServiceMetaStrip
                        service={service}
                        locale={locale}
                        t={t}
                      />
                      <ServiceSongList
                        service={service}
                        locale={locale}
                        songsById={songsById}
                        onOpenLyrics={onOpenLyrics}
                        readLyricsAria={(title) =>
                          t('readLyricsAria', { title })
                        }
                        noSongsLabel={t('leaderHistory.noSongsRecorded')}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

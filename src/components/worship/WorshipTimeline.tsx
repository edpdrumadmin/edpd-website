'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  BookMarked,
  BookOpen,
  BookOpenText,
  CalendarClock,
  FileText,
  Mic2,
  Music2,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  LiturgyBlock,
  LiturgyBlockType,
  OrderOfServiceItem,
  Song,
  SongBlock,
} from '@/sanity/lib/types';
import { formatSongReference, parseMomentLabel } from './formatters';
import { ReadingDrawer, type ReadingDrawerItem } from './ReadingDrawer';

interface WorshipTimelineProps {
  items: OrderOfServiceItem[];
}

const LANGUAGE_BADGE_STYLES: Record<string, string> = {
  FR: 'bg-sky-50 text-sky-800 ring-sky-200/80',
  KR: 'bg-amber-50 text-amber-900 ring-amber-200/80',
  EN: 'bg-indigo-50 text-indigo-800 ring-indigo-200/80',
};

const LITURGY_STYLES: Record<
  LiturgyBlockType,
  {
    icon: typeof Sparkles;
    dotClass: string;
    cardClass: string;
    badgeClass: string;
  }
> = {
  invocation: {
    icon: Sparkles,
    dotClass: 'bg-sky-600 text-white ring-sky-100',
    cardClass: 'border-sky-200/80 bg-sky-50/40',
    badgeClass: 'bg-sky-100 text-sky-900',
  },
  scripture: {
    icon: BookOpen,
    dotClass: 'bg-amber-600 text-white ring-amber-100',
    cardClass: 'border-amber-200/80 bg-amber-50/40',
    badgeClass: 'bg-amber-100 text-amber-950',
  },
  communion_scripture: {
    icon: BookMarked,
    dotClass: 'bg-rose-700 text-white ring-rose-100',
    cardClass: 'border-rose-200/80 bg-rose-50/40',
    badgeClass: 'bg-rose-100 text-rose-950',
  },
  sermon: {
    icon: Mic2,
    dotClass: 'bg-[#0f2544] text-amber-300 ring-slate-200',
    cardClass: 'border-slate-300/80 bg-slate-50/80',
    badgeClass: 'bg-[#0f2544] text-white',
  },
  other: {
    icon: CalendarClock,
    dotClass: 'bg-stone-600 text-white ring-stone-200',
    cardClass: 'border-stone-200 bg-stone-50/70',
    badgeClass: 'bg-stone-200 text-stone-800',
  },
};

function resolveBibleVersion(block: LiturgyBlock): string | null {
  if (block.bibleVersion === 'Autre') {
    return block.customBibleVersion?.trim() || null;
  }
  return block.bibleVersion?.trim() || null;
}

export function WorshipTimeline({ items }: WorshipTimelineProps) {
  const t = useTranslations('worship');
  const [activeReading, setActiveReading] = useState<ReadingDrawerItem | null>(
    null,
  );

  if (items.length === 0) {
    return null;
  }

  const songBlockIndices = items.reduce<Map<string, number>>((acc, item) => {
    if (item._type === 'songBlock') {
      acc.set(item._key, acc.size + 1);
    }
    return acc;
  }, new Map());

  return (
    <section aria-labelledby="timeline-heading" className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h2
          id="timeline-heading"
          className="text-sm font-bold tracking-wider text-slate-600 uppercase"
        >
          {t('timelineTitle')}
        </h2>
      </div>

      <ol className="relative space-y-4 before:absolute before:top-5 before:bottom-5 before:left-4 before:w-0.5 before:bg-stone-200/90 sm:before:left-5">
        {items.map((item) => {
          if (item._type === 'songBlock') {
            const indexNumber = songBlockIndices.get(item._key) ?? 1;
            return (
              <SongBlockTimelineItem
                key={item._key}
                block={item}
                fallbackNumber={String(indexNumber).padStart(2, '0')}
                onSelectLyrics={(song, effectiveKey) =>
                  setActiveReading({ kind: 'song', song, effectiveKey })
                }
              />
            );
          }

          if (item._type === 'liturgyBlock') {
            return (
              <LiturgyBlockTimelineItem
                key={item._key}
                block={item}
                onSelectScripture={(block, stepLabel, bibleVersion) =>
                  setActiveReading({
                    kind: 'scripture',
                    block,
                    stepLabel,
                    bibleVersion,
                  })
                }
              />
            );
          }

          return null;
        })}
      </ol>

      <ReadingDrawer
        item={activeReading}
        onClose={() => setActiveReading(null)}
      />
    </section>
  );
}

interface SongBlockTimelineItemProps {
  block: SongBlock;
  fallbackNumber: string;
  onSelectLyrics: (song: Song, effectiveKey?: string | null) => void;
}

function SongBlockTimelineItem({
  block,
  fallbackNumber,
  onSelectLyrics,
}: SongBlockTimelineItemProps) {
  const t = useTranslations('worship');
  const { number, title } = parseMomentLabel(block.momentLabel);
  const displayNumber = number ?? fallbackNumber;
  const entries = (block.songs ?? []).filter(
    (entry): entry is typeof entry & { song: Song } => Boolean(entry?.song),
  );

  return (
    <li className="relative pl-11 sm:pl-14">
      <span
        aria-hidden="true"
        className="absolute top-4 left-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#0f2544] text-xs font-bold text-amber-300 ring-4 ring-[#faf9f6] sm:left-0.5 sm:h-9 sm:w-9"
      >
        {displayNumber}
      </span>

      <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-stone-50/70 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Music2
              className="h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
          </div>

          <div className="flex items-center gap-2">
            {block.blockKey && (
              <span
                title={t('blockKeyLabel')}
                className="inline-flex items-center rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-950 ring-1 ring-amber-200"
              >
                {t('keyPrefix')} {block.blockKey}
              </span>
            )}
            <span className="text-xs font-medium text-slate-500">
              {t('songCount', { count: entries.length })}
            </span>
          </div>
        </div>

        <ul className="divide-y divide-stone-100">
          {entries.map((entry, idx) => {
            const { song, customKey } = entry;
            const reference = formatSongReference(song);
            const effectiveKey = customKey || song.defaultKey || block.blockKey;
            const hasLyrics = Boolean(song.lyrics?.trim());
            const langStyle =
              LANGUAGE_BADGE_STYLES[song.language] ??
              'bg-stone-100 text-stone-700 ring-stone-200';

            return (
              <li
                key={entry._key || `${song._id}-${idx}`}
                className="flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="shrink-0 text-xs font-semibold text-slate-400">
                      {idx + 1}.
                    </span>
                    <p className="min-w-0 break-words text-[15px] font-semibold leading-snug text-slate-900">
                      {song.title}
                    </p>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-4">
                    {reference ? (
                      <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                        {reference}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        {t('freeSong')}
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-bold ring-1 ${langStyle}`}
                    >
                      {song.language}
                    </span>

                    {effectiveKey && (
                      <span
                        title={customKey ? t('customKeyLabel') : undefined}
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ring-1 ${
                          customKey
                            ? 'bg-teal-50 text-teal-900 ring-teal-200'
                            : 'bg-amber-50/80 text-amber-900 ring-amber-200/80'
                        }`}
                      >
                        {t('keyPrefix')} {effectiveKey}
                      </span>
                    )}
                  </div>
                </div>

                {hasLyrics && (
                  <div className="pl-4 sm:pl-0">
                    <button
                      type="button"
                      onClick={() => onSelectLyrics(song, effectiveKey)}
                      aria-label={t('lyricsAria', { title: song.title })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-slate-900"
                    >
                      <FileText
                        className="h-3.5 w-3.5 text-amber-600"
                        aria-hidden="true"
                      />
                      <span>{t('lyricsButton')}</span>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}

interface LiturgyBlockTimelineItemProps {
  block: LiturgyBlock;
  onSelectScripture: (
    block: LiturgyBlock,
    stepLabel: string,
    bibleVersion?: string | null,
  ) => void;
}

function LiturgyBlockTimelineItem({
  block,
  onSelectScripture,
}: LiturgyBlockTimelineItemProps) {
  const t = useTranslations('worship');
  const style = LITURGY_STYLES[block.type] ?? LITURGY_STYLES.other;
  const Icon = style.icon;
  const stepLabel = t(`liturgy.${block.type}`);
  const bibleVersion = resolveBibleVersion(block);
  const hasScriptureText = Boolean(block.scriptureText?.trim());
  const scriptureRef = block.scriptureReference?.trim();

  const cardBody = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-bold ${style.badgeClass}`}
        >
          {stepLabel}
        </span>

        {scriptureRef && (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-800 shadow-2xs ring-1 ring-stone-200/90">
              <BookOpen
                className="h-3.5 w-3.5 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <span className="break-words">{scriptureRef}</span>
            </span>

            {bibleVersion && (
              <span className="inline-flex shrink-0 items-center rounded-md border border-stone-200 bg-white/90 px-2 py-0.5 text-[11px] font-bold tracking-wide text-slate-600">
                {bibleVersion}
              </span>
            )}
          </div>
        )}
      </div>

      {(block.person || hasScriptureText) && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          {block.person ? (
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <User
                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span>{block.person}</span>
            </div>
          ) : (
            <span />
          )}

          {hasScriptureText && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition group-hover:border-amber-300 group-hover:bg-amber-50 group-hover:text-slate-900">
              <BookOpenText
                className="h-3.5 w-3.5 text-amber-600"
                aria-hidden="true"
              />
              <span>{t('readPassageButton')}</span>
            </span>
          )}
        </div>
      )}
    </>
  );

  return (
    <li className="relative pl-11 sm:pl-14">
      <span
        aria-hidden="true"
        className={`absolute top-3.5 left-0 flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-[#faf9f6] sm:left-0.5 sm:h-9 sm:w-9 ${style.dotClass}`}
      >
        <Icon className="h-4 w-4" />
      </span>

      {hasScriptureText ? (
        <button
          type="button"
          onClick={() => onSelectScripture(block, stepLabel, bibleVersion)}
          aria-label={t('readPassageAria', {
            reference: scriptureRef || stepLabel,
          })}
          className={`group block w-full cursor-pointer rounded-2xl border px-4 py-3.5 text-left transition hover:shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f2544] sm:px-5 ${style.cardClass}`}
        >
          {cardBody}
        </button>
      ) : (
        <div
          className={`rounded-2xl border px-4 py-3.5 sm:px-5 ${style.cardClass}`}
        >
          {cardBody}
        </div>
      )}
    </li>
  );
}

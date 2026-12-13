'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, BookOpen, Music, Music2 } from 'lucide-react';
import {
  hexToRgba,
  isVeryLightColor,
  type PlanThemeColors,
} from '@/lib/outfitColors';
import type {
  LiturgyBlock,
  OrderOfServiceItem,
  Song,
  SongBlock,
} from '@/sanity/lib/types';
import { formatSongReference, parseMomentLabel } from './formatters';
import {
  ReadingView,
  type ReadableSongItem,
  type ReadingViewItem,
} from './ReadingView';

interface WorshipTimelineProps {
  items: OrderOfServiceItem[];
  theme: PlanThemeColors;
}

function resolveBibleVersion(block: LiturgyBlock): string | null {
  if (block.bibleVersion === 'Autre') {
    return block.customBibleVersion?.trim() || null;
  }
  return block.bibleVersion?.trim() || null;
}

function resolveSectionAccent(bannerHex: string, fallbackAccent: string): string {
  return isVeryLightColor(bannerHex) ? fallbackAccent : bannerHex;
}

export function WorshipTimeline({ items, theme }: WorshipTimelineProps) {
  const t = useTranslations('worship');
  const [activeReading, setActiveReading] = useState<ReadingViewItem | null>(
    null,
  );
  const pushedHistoryRef = useRef(false);

  const openReading = useCallback((nextItem: ReadingViewItem) => {
    setActiveReading(nextItem);
    if (!pushedHistoryRef.current && typeof window !== 'undefined') {
      window.history.pushState({ readingView: true }, '');
      pushedHistoryRef.current = true;
    }
  }, []);

  const closeReading = useCallback(() => {
    if (pushedHistoryRef.current && typeof window !== 'undefined') {
      window.history.back();
      return;
    }
    setActiveReading(null);
  }, []);

  const handleSelectSongIndex = useCallback((nextIndex: number) => {
    setActiveReading((current) => {
      if (!current || current.kind !== 'song') return current;
      const clamped = Math.max(0, Math.min(nextIndex, current.songs.length - 1));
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

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="timeline-heading"
      className="space-y-8"
      style={{ '--plan-accent': theme.accent } as React.CSSProperties}
    >
      <div className="flex items-center gap-3 border-b border-stone-200 pb-3">
        <span className="h-px w-7 bg-amber-700/70" aria-hidden="true" />
        <h2
          id="timeline-heading"
          className="text-[11px] font-medium tracking-[0.22em] text-amber-800 uppercase"
        >
          {t('timelineTitle')}
        </h2>
      </div>

      <ol className="space-y-9">
        {items.map((item, sectionIndex) => {
          const bannerHex =
            theme.colors[sectionIndex % theme.colors.length] ?? theme.primary;

          if (item._type === 'songBlock') {
            return (
              <SongBlockSection
                key={item._key}
                block={item}
                bannerHex={bannerHex}
                fallbackAccent={theme.accent}
                onOpenLyrics={(sectionTitle, songs, currentIndex) =>
                  openReading({
                    kind: 'song',
                    sectionTitle,
                    songs,
                    currentIndex,
                  })
                }
              />
            );
          }

          if (item._type === 'liturgyBlock') {
            return (
              <LiturgyBlockSection
                key={item._key}
                block={item}
                bannerHex={bannerHex}
                fallbackAccent={theme.accent}
                onOpenScripture={(block, stepLabel, bibleVersion) =>
                  openReading({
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

      <ReadingView
        item={activeReading}
        accentColor={theme.accent}
        onBack={closeReading}
        onSelectSongIndex={handleSelectSongIndex}
      />
    </section>
  );
}

interface SongBlockSectionProps {
  block: SongBlock;
  bannerHex: string;
  fallbackAccent: string;
  onOpenLyrics: (
    sectionTitle: string,
    songs: ReadableSongItem[],
    currentIndex: number,
  ) => void;
}

function SongBlockSection({
  block,
  bannerHex,
  fallbackAccent,
  onOpenLyrics,
}: SongBlockSectionProps) {
  const t = useTranslations('worship');
  const { title } = parseMomentLabel(block.momentLabel);
  const entries = (block.songs ?? []).filter(
    (entry): entry is typeof entry & { song: Song } => Boolean(entry?.song),
  );
  const readableSongs: ReadableSongItem[] = [];
  const readableIndexByEntryIndex = new Map<number, number>();
  entries.forEach((entry, idx) => {
    if (entry.song.lyrics?.trim()) {
      readableIndexByEntryIndex.set(idx, readableSongs.length);
      readableSongs.push({
        song: entry.song,
        effectiveKey:
          entry.customKey || entry.song.defaultKey || block.blockKey,
      });
    }
  });
  const accentHex = resolveSectionAccent(bannerHex, fallbackAccent);

  return (
    <li>
      <div
        className="flex items-baseline justify-between gap-4 border-b-2 pb-2.5"
        style={{ borderBottomColor: hexToRgba(accentHex, 0.55) }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="h-4 w-[3px] shrink-0"
            style={{ backgroundColor: accentHex }}
            aria-hidden="true"
          />
          <h3
            className="min-w-0 break-words text-xs font-semibold tracking-[0.18em] uppercase md:text-sm"
            style={{ color: accentHex }}
          >
            {title}
          </h3>
        </div>

        {block.blockKey && (
          <span
            aria-label={`${t('keyLabel')} ${block.blockKey}`}
            title={`${t('keyLabel')} ${block.blockKey}`}
            className="inline-flex shrink-0 items-center text-[11px] font-medium tracking-[0.14em] whitespace-nowrap text-slate-600 uppercase"
          >
            <Music2
              className="mr-1 inline-block h-3.5 w-3.5 shrink-0 opacity-75"
              aria-hidden="true"
            />
            <span>{block.blockKey}</span>
          </span>
        )}
      </div>

      <ul className="divide-y divide-stone-200/80">
        {entries.map((entry, idx) => {
          const { song, customKey } = entry;
          const reference = formatSongReference(song);
          const readableIndex = readableIndexByEntryIndex.get(idx);
          const compactKey = customKey || song.defaultKey;
          const hasRightMeta = Boolean(reference || compactKey);

          return (
            <li
              key={entry._key || `${song._id}-${idx}`}
              className="flex items-baseline justify-between gap-4 py-3.5"
            >
              <div className="min-w-0 flex-1">
                {readableIndex !== undefined ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenLyrics(title, readableSongs, readableIndex)
                    }
                    aria-label={t('lyricsAria', { title: song.title })}
                    className="group inline-flex max-w-full cursor-pointer items-center gap-2 text-left font-serif text-base leading-snug font-medium text-slate-900 no-underline transition-colors hover:text-[var(--plan-accent)] focus:outline-none focus-visible:text-[var(--plan-accent)] md:text-[17px]"
                  >
                    <Music
                      className="h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-[var(--plan-accent)]"
                      aria-hidden="true"
                    />
                    <span className="break-words">{song.title}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 opacity-65 transition-all group-hover:translate-x-1 group-hover:opacity-100"
                      style={{ color: accentHex }}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <p className="inline-flex max-w-full items-center gap-2 break-words font-serif text-base leading-snug font-medium text-slate-900 md:text-[17px]">
                    <Music
                      className="h-4 w-4 shrink-0 text-slate-500"
                      aria-hidden="true"
                    />
                    <span className="break-words">{song.title}</span>
                  </p>
                )}
              </div>

              {hasRightMeta && (
                <div className="flex shrink-0 items-baseline gap-1.5 whitespace-nowrap">
                  {reference && (
                    <span className="shrink-0 text-[11px] font-medium tracking-[0.14em] whitespace-nowrap text-amber-800 uppercase">
                      {reference}
                    </span>
                  )}

                  {compactKey && (
                    <span className="shrink-0 text-[11px] font-semibold tracking-[0.1em] whitespace-nowrap text-slate-500">
                      {reference ? `· ${compactKey}` : compactKey}
                    </span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </li>
  );
}

interface LiturgyBlockSectionProps {
  block: LiturgyBlock;
  bannerHex: string;
  fallbackAccent: string;
  onOpenScripture: (
    block: LiturgyBlock,
    stepLabel: string,
    bibleVersion?: string | null,
  ) => void;
}

function LiturgyBlockSection({
  block,
  bannerHex,
  fallbackAccent,
  onOpenScripture,
}: LiturgyBlockSectionProps) {
  const t = useTranslations('worship');
  const stepLabel = t(`liturgy.${block.type}`);
  const bibleVersion = resolveBibleVersion(block);
  const hasScriptureText = Boolean(block.scriptureText?.trim());
  const scriptureRef = block.scriptureReference?.trim();
  const accentHex = resolveSectionAccent(bannerHex, fallbackAccent);

  const hasBodyContent = Boolean(
    block.person || scriptureRef || hasScriptureText,
  );

  return (
    <li>
      <div
        className="flex items-baseline justify-between gap-4 border-b-2 pb-2.5"
        style={{ borderBottomColor: hexToRgba(accentHex, 0.55) }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="h-4 w-[3px] shrink-0"
            style={{ backgroundColor: accentHex }}
            aria-hidden="true"
          />
          <h3
            className="min-w-0 break-words text-xs font-semibold tracking-[0.18em] uppercase md:text-sm"
            style={{ color: accentHex }}
          >
            {stepLabel}
          </h3>
        </div>

        {bibleVersion && (
          <span className="shrink-0 text-[11px] font-medium tracking-[0.16em] whitespace-nowrap text-slate-500 uppercase">
            {bibleVersion}
          </span>
        )}
      </div>

      {hasBodyContent && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 border-b border-stone-200/70 py-3.5">
          <div className="min-w-0 flex-1">
            {scriptureRef ? (
              hasScriptureText ? (
                <button
                  type="button"
                  onClick={() =>
                    onOpenScripture(block, stepLabel, bibleVersion)
                  }
                  aria-label={t('readPassageAria', { reference: scriptureRef })}
                  className="group inline-flex max-w-full cursor-pointer items-center gap-2 text-left font-serif text-base leading-snug font-medium text-slate-900 no-underline transition-colors hover:text-[var(--plan-accent)] focus:outline-none focus-visible:text-[var(--plan-accent)] md:text-[17px]"
                >
                  <BookOpen
                    className="h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-[var(--plan-accent)]"
                    aria-hidden="true"
                  />
                  <span className="break-words">{scriptureRef}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 opacity-65 transition-all group-hover:translate-x-1 group-hover:opacity-100"
                    style={{ color: accentHex }}
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <p className="inline-flex max-w-full items-center gap-2 break-words font-serif text-base leading-snug font-medium text-slate-900 md:text-[17px]">
                  <BookOpen
                    className="h-4 w-4 shrink-0 text-slate-500"
                    aria-hidden="true"
                  />
                  <span className="break-words">{scriptureRef}</span>
                </p>
              )
            ) : hasScriptureText ? (
              <button
                type="button"
                onClick={() => onOpenScripture(block, stepLabel, bibleVersion)}
                aria-label={t('readPassageAria', { reference: stepLabel })}
                className="group inline-flex max-w-full cursor-pointer items-center gap-2 text-left font-serif text-base leading-snug font-medium text-slate-900 no-underline transition-colors hover:text-[var(--plan-accent)] focus:outline-none focus-visible:text-[var(--plan-accent)] md:text-[17px]"
              >
                <BookOpen
                  className="h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-[var(--plan-accent)]"
                  aria-hidden="true"
                />
                <span>{t('readPassageButton')}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 opacity-65 transition-all group-hover:translate-x-1 group-hover:opacity-100"
                  style={{ color: accentHex }}
                  aria-hidden="true"
                />
              </button>
            ) : block.person ? (
              <p className="break-words font-serif text-base leading-snug font-medium text-slate-900 md:text-[17px]">
                {block.person}
              </p>
            ) : null}
          </div>

          {block.person && (scriptureRef || hasScriptureText) && (
            <p className="min-w-0 break-words text-sm text-slate-600">
              {block.person}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

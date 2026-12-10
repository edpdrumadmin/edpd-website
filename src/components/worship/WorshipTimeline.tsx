'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import {
  getContrastTextColor,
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

function getSectionBannerStyles(bannerHex: string, fallbackAccent: string) {
  const textColor = getContrastTextColor(bannerHex);
  const isVeryLight = isVeryLightColor(bannerHex);
  const borderAccent = isVeryLight ? fallbackAccent : bannerHex;

  return {
    cardStyle: {
      borderColor: hexToRgba(borderAccent, 0.24),
    } satisfies React.CSSProperties,
    bannerStyle: isVeryLight
      ? ({
          backgroundColor:
            bannerHex.toUpperCase() === '#FFFFFF' ? '#F8FAFC' : bannerHex,
          color: '#0F172A',
          borderLeft: `4px solid ${fallbackAccent}`,
          borderBottom: '1px solid #E2E8F0',
        } satisfies React.CSSProperties)
      : ({
          backgroundColor: bannerHex,
          color: textColor,
        } satisfies React.CSSProperties),
    bodyTintStyle: {
      backgroundColor: hexToRgba(borderAccent, 0.03),
    } satisfies React.CSSProperties,
    accentHex: borderAccent,
  };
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
      className="space-y-3.5"
      style={{ '--plan-accent': theme.accent } as React.CSSProperties}
    >
      <h2
        id="timeline-heading"
        className="px-1 text-xs font-semibold tracking-wider text-slate-500 uppercase"
      >
        {t('timelineTitle')}
      </h2>

      <ol className="space-y-3.5">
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
  const { cardStyle, bannerStyle, accentHex } = getSectionBannerStyles(
    bannerHex,
    fallbackAccent,
  );

  return (
    <li
      className="overflow-hidden rounded-2xl border bg-white shadow-xs"
      style={cardStyle}
    >
      <div
        className="flex items-baseline justify-between gap-3 px-4 py-2.5 sm:px-5"
        style={bannerStyle}
      >
        <h3 className="min-w-0 break-words text-xs font-bold tracking-wider uppercase">
          {title}
        </h3>
        {block.blockKey && (
          <span className="shrink-0 text-xs font-semibold whitespace-nowrap opacity-90">
            {t('keyPrefix')} {block.blockKey}
          </span>
        )}
      </div>

      <ul className="divide-y divide-slate-100">
        {entries.map((entry, idx) => {
          const { song, customKey } = entry;
          const reference = formatSongReference(song);
          const readableIndex = readableIndexByEntryIndex.get(idx);
          const compactKey = customKey || song.defaultKey;
          const hasRightMeta = Boolean(reference || compactKey);

          return (
            <li
              key={entry._key || `${song._id}-${idx}`}
              className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
            >
              <div className="min-w-0 flex-1">
                {readableIndex !== undefined ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenLyrics(title, readableSongs, readableIndex)
                    }
                    aria-label={t('lyricsAria', { title: song.title })}
                    className="group inline-flex max-w-full cursor-pointer items-center gap-1.5 text-left text-[15px] font-semibold leading-snug text-slate-900 no-underline transition-colors hover:text-[var(--plan-accent)] focus:outline-none focus-visible:text-[var(--plan-accent)]"
                  >
                    <span className="break-words">{song.title}</span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                      style={{ color: accentHex }}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <p className="break-words text-[15px] font-semibold leading-snug text-slate-900">
                    {song.title}
                  </p>
                )}
              </div>

              {hasRightMeta && (
                <div className="flex shrink-0 items-baseline gap-1.5 whitespace-nowrap">
                  {reference && (
                    <span className="shrink-0 text-xs font-medium whitespace-nowrap text-slate-500">
                      {reference}
                    </span>
                  )}

                  {compactKey && (
                    <span className="shrink-0 text-xs font-medium whitespace-nowrap text-slate-400">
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
  const { cardStyle, bannerStyle, bodyTintStyle, accentHex } =
    getSectionBannerStyles(bannerHex, fallbackAccent);

  const hasBodyContent = Boolean(
    block.person || scriptureRef || hasScriptureText,
  );

  return (
    <li
      className="overflow-hidden rounded-2xl border bg-white shadow-xs"
      style={cardStyle}
    >
      <div
        className="flex items-baseline justify-between gap-3 px-4 py-2.5 sm:px-5"
        style={bannerStyle}
      >
        <h3 className="min-w-0 break-words text-xs font-bold tracking-wider uppercase">
          {stepLabel}
        </h3>
        {bibleVersion && (
          <span className="shrink-0 text-xs font-semibold whitespace-nowrap opacity-90">
            {bibleVersion}
          </span>
        )}
      </div>

      {hasBodyContent && (
        <div
          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 py-3 sm:px-5"
          style={bodyTintStyle}
        >
          <div className="min-w-0 flex-1">
            {scriptureRef ? (
              hasScriptureText ? (
                <button
                  type="button"
                  onClick={() =>
                    onOpenScripture(block, stepLabel, bibleVersion)
                  }
                  aria-label={t('readPassageAria', { reference: scriptureRef })}
                  className="group inline-flex max-w-full cursor-pointer items-center gap-1.5 text-left text-[15px] font-semibold leading-snug text-slate-900 no-underline transition-colors hover:text-[var(--plan-accent)] focus:outline-none focus-visible:text-[var(--plan-accent)]"
                >
                  <span className="break-words">{scriptureRef}</span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                    style={{ color: accentHex }}
                    aria-hidden="true"
                  />
                </button>
              ) : (
                <p className="break-words text-[15px] font-semibold leading-snug text-slate-900">
                  {scriptureRef}
                </p>
              )
            ) : hasScriptureText ? (
              <button
                type="button"
                onClick={() => onOpenScripture(block, stepLabel, bibleVersion)}
                aria-label={t('readPassageAria', { reference: stepLabel })}
                className="group inline-flex max-w-full cursor-pointer items-center gap-1.5 text-left text-[15px] font-semibold leading-snug text-slate-900 no-underline transition-colors hover:text-[var(--plan-accent)] focus:outline-none focus-visible:text-[var(--plan-accent)]"
              >
                <span>{t('readPassageButton')}</span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                  style={{ color: accentHex }}
                  aria-hidden="true"
                />
              </button>
            ) : block.person ? (
              <p className="break-words text-[15px] font-semibold leading-snug text-slate-900">
                {block.person}
              </p>
            ) : null}
          </div>

          {block.person && (scriptureRef || hasScriptureText) && (
            <p className="min-w-0 break-words text-sm font-medium text-slate-600">
              {block.person}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
} from 'lucide-react';
import type { LiturgyBlock, Song } from '@/sanity/lib/types';
import { formatSongReference } from './formatters';
import { parseLyricsStanzas } from './parseLyrics';

export interface ReadableSongItem {
  song: Song;
  effectiveKey?: string | null;
}

export type ReadingViewItem =
  | {
      kind: 'song';
      sectionTitle: string;
      songs: ReadableSongItem[];
      currentIndex: number;
    }
  | {
      kind: 'scripture';
      block: LiturgyBlock;
      stepLabel: string;
      bibleVersion?: string | null;
    };

interface ReadingViewProps {
  item: ReadingViewItem | null;
  accentColor: string;
  onBack: () => void;
  onSelectSongIndex?: (nextIndex: number) => void;
}

const FONT_SIZES = [
  'text-base leading-[1.65]',
  'text-lg leading-[1.65]',
  'text-xl leading-[1.65]',
  'text-2xl leading-[1.65]',
] as const;

const SWIPE_MIN_DISTANCE_PX = 55;

export function ReadingView({
  item,
  accentColor,
  onBack,
  onSelectSongIndex,
}: ReadingViewProps) {
  const t = useTranslations('worship');
  const [fontSizeIndex, setFontSizeIndex] = useState(1);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const isSong = item?.kind === 'song';
  const totalSongs = isSong ? item.songs.length : 0;
  const currentSongIndex = isSong
    ? Math.max(0, Math.min(item.currentIndex, totalSongs - 1))
    : 0;
  const hasPrevSong = isSong && currentSongIndex > 0;
  const hasNextSong = isSong && currentSongIndex < totalSongs - 1;

  const goToPrevSong = useCallback(() => {
    if (!hasPrevSong || !onSelectSongIndex) return;
    onSelectSongIndex(currentSongIndex - 1);
  }, [hasPrevSong, onSelectSongIndex, currentSongIndex]);

  const goToNextSong = useCallback(() => {
    if (!hasNextSong || !onSelectSongIndex) return;
    onSelectSongIndex(currentSongIndex + 1);
  }, [hasNextSong, onSelectSongIndex, currentSongIndex]);

  const activeSongEntry = isSong ? item.songs[currentSongIndex] : null;
  const activeSongId = activeSongEntry?.song._id ?? null;

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onBack();
      } else if (event.key === 'ArrowLeft') {
        goToPrevSong();
      } else if (event.key === 'ArrowRight') {
        goToNextSong();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onBack, goToPrevSong, goToNextSong]);

  useEffect(() => {
    if (!item) return;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [item, currentSongIndex, activeSongId]);

  const rawSongLyrics = activeSongEntry?.song.lyrics?.trim() ?? '';
  const stanzas = useMemo(
    () => (isSong ? parseLyricsStanzas(rawSongLyrics) : []),
    [isSong, rawSongLyrics],
  );

  if (!item) {
    return null;
  }

  const content = isSong
    ? rawSongLyrics
    : item.block.scriptureText?.trim() || '';

  if (!content) {
    return null;
  }

  const title =
    isSong && activeSongEntry
      ? activeSongEntry.song.title
      : !isSong
        ? item.block.scriptureReference?.trim() || item.stepLabel
        : '';

  const songReference =
    isSong && activeSongEntry ? formatSongReference(activeSongEntry.song) : null;
  const effectiveKey = isSong ? activeSongEntry?.effectiveKey : null;
  const readerName = !isSong ? item.block.person?.trim() : null;
  const bibleVersion = !isSong ? item.bibleVersion : null;

  const prevSong = hasPrevSong && isSong ? item.songs[currentSongIndex - 1] : null;
  const nextSong = hasNextSong && isSong ? item.songs[currentSongIndex + 1] : null;
  const showSongNavBar = isSong && totalSongs > 1;

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    if (!showSongNavBar) return;
    const touch = event.touches[0];
    if (touch) {
      touchStartXRef.current = touch.clientX;
      touchStartYRef.current = touch.clientY;
    }
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (
      !showSongNavBar ||
      touchStartXRef.current === null ||
      touchStartYRef.current === null
    ) {
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      return;
    }

    const touch = event.changedTouches[0];
    if (touch) {
      const deltaX = touch.clientX - touchStartXRef.current;
      const deltaY = touch.clientY - touchStartYRef.current;

      if (
        Math.abs(deltaX) >= SWIPE_MIN_DISTANCE_PX &&
        Math.abs(deltaX) > Math.abs(deltaY) * 1.25
      ) {
        if (deltaX < 0) {
          goToNextSong();
        } else {
          goToPrevSong();
        }
      }
    }

    touchStartXRef.current = null;
    touchStartYRef.current = null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-view-title"
      className="fixed inset-0 z-50 flex flex-col bg-white"
    >
      {/* Top sticky reading bar: Back + Font Size (- Aa +) */}
      <header
        className="sticky top-0 z-10 shrink-0 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs"
        style={{ borderTop: `3px solid ${accentColor}` }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            style={{ color: accentColor }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg py-1 pr-2 text-sm font-semibold transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('back')}</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setFontSizeIndex((idx) => Math.max(0, idx - 1))}
              disabled={fontSizeIndex === 0}
              aria-label={t('lyricsDecreaseFont')}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="px-1.5 text-xs font-medium text-slate-500">Aa</span>
            <button
              type="button"
              onClick={() =>
                setFontSizeIndex((idx) =>
                  Math.min(FONT_SIZES.length - 1, idx + 1),
                )
              }
              disabled={fontSizeIndex === FONT_SIZES.length - 1}
              aria-label={t('lyricsIncreaseFont')}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Reading Content (with horizontal touch swipe for songs) */}
      <div
        ref={scrollContainerRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex-1 overflow-y-auto"
      >
        <article
          className={`mx-auto max-w-2xl px-5 pt-7 sm:px-8 sm:pt-10 ${
            showSongNavBar ? 'pb-32 sm:pb-28' : 'pb-12 sm:pb-14'
          }`}
        >
          {isSong ? (
            <>
              {/* Refined Section + Hymnal Reference + Tonality Subheader */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="text-[11px] font-bold tracking-[0.16em] uppercase"
                  style={{ color: accentColor }}
                >
                  {item.sectionTitle}
                </span>

                {songReference && (
                  <span className="inline-flex items-center rounded-full border border-indigo-200/80 bg-indigo-50/80 px-2.5 py-0.5 text-xs font-semibold text-indigo-950">
                    {songReference}
                  </span>
                )}

                {effectiveKey && (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {t('keyPrefix')} {effectiveKey}
                  </span>
                )}
              </div>

              {/* Editorial Serif Song Title */}
              <h1
                id="reading-view-title"
                className="mt-2.5 font-serif text-2xl leading-snug font-bold tracking-tight break-words text-slate-900 sm:text-3xl"
              >
                {title}
              </h1>

              <hr className="my-6 border-slate-200/70" />

              {/* Formatted Hymnal Stanzas */}
              <div
                className={`text-slate-800 ${FONT_SIZES[fontSizeIndex]}`}
              >
                {stanzas.map((stanza, stanzaIdx) => {
                  const spacingClass =
                    stanzaIdx < stanzas.length - 1 ? 'mb-6' : '';

                  if (stanza.kind === 'chorus') {
                    return (
                      <section
                        key={`stanza-${stanzaIdx}`}
                        className={`border-l-2 border-indigo-200 pl-4 italic ${spacingClass}`}
                      >
                        {stanza.label && (
                          <p className="mb-1.5 font-sans text-[11px] font-bold tracking-[0.18em] text-indigo-900/80 uppercase not-italic">
                            {stanza.label}
                          </p>
                        )}
                        <div className="space-y-0.5 text-slate-900">
                          {stanza.lines.map((line, lineIdx) => (
                            <p key={lineIdx} className="break-words">
                              {line}
                            </p>
                          ))}
                        </div>
                      </section>
                    );
                  }

                  if (stanza.kind === 'bridge') {
                    return (
                      <section
                        key={`stanza-${stanzaIdx}`}
                        className={`border-l-2 border-slate-300 pl-4 ${spacingClass}`}
                      >
                        {stanza.label && (
                          <p className="mb-1.5 font-sans text-[11px] font-bold tracking-[0.18em] text-slate-500 uppercase">
                            {stanza.label}
                          </p>
                        )}
                        <div className="space-y-0.5">
                          {stanza.lines.map((line, lineIdx) => (
                            <p key={lineIdx} className="break-words">
                              {line}
                            </p>
                          ))}
                        </div>
                      </section>
                    );
                  }

                  if (stanza.kind === 'verse') {
                    return (
                      <section
                        key={`stanza-${stanzaIdx}`}
                        className={`flex items-start gap-3 ${spacingClass}`}
                      >
                        <span
                          aria-hidden="true"
                          className="mt-1 inline-flex min-w-[1.5rem] shrink-0 justify-end font-sans text-sm font-semibold text-indigo-900 tabular-nums"
                        >
                          {stanza.label}.
                        </span>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          {stanza.lines.map((line, lineIdx) => (
                            <p key={lineIdx} className="break-words">
                              {line}
                            </p>
                          ))}
                        </div>
                      </section>
                    );
                  }

                  return (
                    <section
                      key={`stanza-${stanzaIdx}`}
                      className={`space-y-0.5 ${spacingClass}`}
                    >
                      {stanza.lines.map((line, lineIdx) => (
                        <p key={lineIdx} className="break-words">
                          {line}
                        </p>
                      ))}
                    </section>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <p
                className="text-xs font-semibold tracking-wider uppercase"
                style={{ color: accentColor }}
              >
                {item.stepLabel}
              </p>

              <h1
                id="reading-view-title"
                className="mt-1.5 font-serif text-2xl font-bold tracking-tight break-words text-slate-900 sm:text-3xl"
              >
                {title}
              </h1>

              {(bibleVersion || readerName) && (
                <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-slate-500">
                  {bibleVersion && <span>{bibleVersion}</span>}
                  {bibleVersion && readerName && (
                    <span aria-hidden="true" className="text-slate-300">
                      •
                    </span>
                  )}
                  {readerName && (
                    <span>
                      {t('readerLabel')} : {readerName}
                    </span>
                  )}
                </p>
              )}

              <hr className="my-6 border-slate-200/70" />

              <div
                className={`break-words whitespace-pre-line text-slate-800 ${FONT_SIZES[fontSizeIndex]}`}
              >
                {content}
              </div>
            </>
          )}
        </article>
      </div>

      {/* Fixed Translucent Bottom Song Navigation Bar (when block has 2+ readable songs) */}
      {showSongNavBar && (
        <nav
          aria-label={item.sectionTitle}
          className="shrink-0 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
        >
          <div className="mx-auto grid max-w-2xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 sm:px-6">
            {/* Previous Song */}
            <button
              type="button"
              onClick={goToPrevSong}
              disabled={!hasPrevSong}
              aria-label={
                prevSong
                  ? `${t('prevSong')} : ${prevSong.song.title}`
                  : t('prevSong')
              }
              className="group flex min-w-0 cursor-pointer items-center gap-1.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-slate-100/80 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
            >
              <ChevronLeft
                className="h-4 w-4 shrink-0 text-slate-600 transition-transform group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  {t('prevSong')}
                </span>
                <span className="block truncate text-xs font-semibold text-slate-800 sm:text-sm">
                  {prevSong ? prevSong.song.title : '—'}
                </span>
              </span>
            </button>

            {/* Counter Indicator (Chant X / Y) */}
            <span className="rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-slate-600 tabular-nums">
              {t('songCounter', {
                current: currentSongIndex + 1,
                total: totalSongs,
              })}
            </span>

            {/* Next Song */}
            <button
              type="button"
              onClick={goToNextSong}
              disabled={!hasNextSong}
              aria-label={
                nextSong
                  ? `${t('nextSong')} : ${nextSong.song.title}`
                  : t('nextSong')
              }
              className="group flex min-w-0 cursor-pointer items-center justify-end gap-1.5 rounded-xl px-2 py-1.5 text-right transition hover:bg-slate-100/80 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
            >
              <span className="min-w-0">
                <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  {t('nextSong')}
                </span>
                <span className="block truncate text-xs font-semibold text-slate-800 sm:text-sm">
                  {nextSong ? nextSong.song.title : '—'}
                </span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-slate-600 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}

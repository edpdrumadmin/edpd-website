'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Minus,
  Music2,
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
      className="fixed inset-0 z-50 flex flex-col bg-[#FDFBF7]"
    >
      {/* Minimalist Top Bar: Back + Rectangular Fine Font Controls (- Aa +) */}
      <header
        className="sticky top-0 z-10 shrink-0 border-b border-stone-200 bg-[#FDFBF7]/95 backdrop-blur-xs"
        style={{ borderTop: `2px solid ${accentColor}` }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 py-1 pr-2 text-xs font-medium tracking-[0.14em] text-slate-700 uppercase transition hover:text-slate-950 focus:outline-none"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('back')}</span>
          </button>

          <div className="inline-flex items-center rounded-sm border border-stone-300 bg-white">
            <button
              type="button"
              onClick={() => setFontSizeIndex((idx) => Math.max(0, idx - 1))}
              disabled={fontSizeIndex === 0}
              aria-label={t('lyricsDecreaseFont')}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border-r border-stone-200 text-slate-600 transition hover:bg-stone-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="px-2.5 font-serif text-xs font-medium text-slate-600">
              Aa
            </span>
            <button
              type="button"
              onClick={() =>
                setFontSizeIndex((idx) =>
                  Math.min(FONT_SIZES.length - 1, idx + 1),
                )
              }
              disabled={fontSizeIndex === FONT_SIZES.length - 1}
              aria-label={t('lyricsIncreaseFont')}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border-l border-stone-200 text-slate-600 transition hover:bg-stone-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Hymnal Paper Content */}
      <div
        ref={scrollContainerRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex-1 overflow-y-auto"
      >
        <article
          className={`mx-auto max-w-2xl px-5 pt-8 sm:px-8 sm:pt-12 ${
            showSongNavBar ? 'pb-28 sm:pb-28' : 'pb-14 sm:pb-16'
          }`}
        >
          {isSong ? (
            <>
              {/* Pure Editorial Metadata Line (zero pill badges) */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium tracking-[0.2em] uppercase">
                <span className="text-amber-700">{item.sectionTitle}</span>

                {songReference && (
                  <>
                    <span aria-hidden="true" className="text-stone-300">
                      ·
                    </span>
                    <span className="text-slate-700">{songReference}</span>
                  </>
                )}

                {effectiveKey && (
                  <>
                    <span aria-hidden="true" className="text-stone-300">
                      ·
                    </span>
                    <span
                      aria-label={`${t('keyLabel')} ${effectiveKey}`}
                      title={`${t('keyLabel')} ${effectiveKey}`}
                      className="inline-flex items-center text-slate-500"
                    >
                      <Music2
                        className="mr-1 inline-block h-3.5 w-3.5 shrink-0 opacity-75"
                        aria-hidden="true"
                      />
                      <span>{effectiveKey}</span>
                    </span>
                  </>
                )}
              </div>

              {/* Editorial Serif Song Title */}
              <h1
                id="reading-view-title"
                className="mt-3 font-serif text-3xl leading-snug font-semibold tracking-tight break-words text-slate-950 sm:text-4xl"
              >
                {title}
              </h1>

              <hr className="my-7 border-stone-200" />

              {/* Classic Printed Hymnal Stanzas */}
              <div className={`text-slate-800 ${FONT_SIZES[fontSizeIndex]}`}>
                {stanzas.map((stanza, stanzaIdx) => {
                  const spacingClass =
                    stanzaIdx < stanzas.length - 1 ? 'mb-6' : '';

                  if (stanza.kind === 'chorus') {
                    return (
                      <section
                        key={`stanza-${stanzaIdx}`}
                        className={`border-l border-amber-700/40 pl-5 italic ${spacingClass}`}
                      >
                        {stanza.label && (
                          <p className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase not-italic">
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
                        className={`border-l border-stone-300 pl-5 ${spacingClass}`}
                      >
                        {stanza.label && (
                          <p className="mb-1.5 font-sans text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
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
                          className="mt-0.5 inline-flex min-w-[1.5rem] shrink-0 justify-end font-serif text-base font-semibold text-amber-800 tabular-nums"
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
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium tracking-[0.2em] uppercase">
                <span className="text-amber-700">{item.stepLabel}</span>
                {bibleVersion && (
                  <>
                    <span aria-hidden="true" className="text-stone-300">
                      ·
                    </span>
                    <span className="text-slate-600">{bibleVersion}</span>
                  </>
                )}
              </div>

              <h1
                id="reading-view-title"
                className="mt-3 font-serif text-3xl font-semibold tracking-tight break-words text-slate-950 sm:text-4xl"
              >
                {title}
              </h1>

              {readerName && (
                <p className="mt-2 text-sm text-slate-500">
                  {t('readerLabel')} : {readerName}
                </p>
              )}

              <hr className="my-7 border-stone-200" />

              <div
                className={`break-words whitespace-pre-line text-slate-800 ${FONT_SIZES[fontSizeIndex]}`}
              >
                {content}
              </div>
            </>
          )}
        </article>
      </div>

      {/* Ultra-clean Fixed Bottom Navigation Bar (PRÉCÉDENT · Chant X / Y · SUIVANT) */}
      {showSongNavBar && (
        <nav
          aria-label={item.sectionTitle}
          className="shrink-0 border-t border-stone-200 bg-[#FDFBF7]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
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
              className="group flex min-w-0 cursor-pointer items-center gap-1.5 rounded-sm px-2 py-1.5 text-left transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft
                className="h-4 w-4 shrink-0 text-slate-600 transition-transform group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className="block text-[10px] font-medium tracking-[0.18em] text-amber-700 uppercase">
                  {t('prevSong')}
                </span>
                <span className="block truncate font-serif text-xs font-medium text-slate-900 sm:text-sm">
                  {prevSong ? prevSong.song.title : '—'}
                </span>
              </span>
            </button>

            {/* Pure Typographic Counter (zero pill) */}
            <span className="px-2 text-[11px] font-medium tracking-[0.16em] whitespace-nowrap text-slate-500 uppercase tabular-nums">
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
              className="group flex min-w-0 cursor-pointer items-center justify-end gap-1.5 rounded-sm px-2 py-1.5 text-right transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <span className="min-w-0">
                <span className="block text-[10px] font-medium tracking-[0.18em] text-amber-700 uppercase">
                  {t('nextSong')}
                </span>
                <span className="block truncate font-serif text-xs font-medium text-slate-900 sm:text-sm">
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

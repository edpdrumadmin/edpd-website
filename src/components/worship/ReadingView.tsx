'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import type { LiturgyBlock, Song } from '@/sanity/lib/types';
import { formatSongReference } from './formatters';

export type ReadingViewItem =
  | {
      kind: 'song';
      song: Song;
      effectiveKey?: string | null;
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
}

const FONT_SIZES = [
  'text-base leading-relaxed',
  'text-lg leading-loose',
  'text-xl leading-loose',
  'text-2xl leading-loose',
] as const;

export function ReadingView({ item, accentColor, onBack }: ReadingViewProps) {
  const t = useTranslations('worship');
  const [fontSizeIndex, setFontSizeIndex] = useState(1);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onBack();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onBack]);

  if (!item) {
    return null;
  }

  const content =
    item.kind === 'song'
      ? item.song.lyrics?.trim()
      : item.block.scriptureText?.trim();

  if (!content) {
    return null;
  }

  const isSong = item.kind === 'song';
  const title = isSong
    ? item.song.title
    : item.block.scriptureReference?.trim() || item.stepLabel;
  const songReference = isSong ? formatSongReference(item.song) : null;
  const readerName = !isSong ? item.block.person?.trim() : null;
  const bibleVersion = !isSong ? item.bibleVersion : null;

  const metaItems = isSong
    ? [
        songReference,
        item.effectiveKey ? `${t('keyPrefix')} ${item.effectiveKey}` : null,
      ].filter(Boolean)
    : [
        bibleVersion,
        readerName ? `${t('readerLabel')} : ${readerName}` : null,
      ].filter(Boolean);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-view-title"
      className="fixed inset-0 z-50 flex flex-col bg-white"
    >
      <header
        className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs"
        style={{ borderTop: `3px solid ${accentColor}` }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            style={{ color: accentColor }}
            className="inline-flex items-center gap-1.5 rounded-lg py-1 pr-2 text-sm font-semibold transition hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40"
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
        <article className="mx-auto max-w-2xl px-5 py-7 sm:px-8 sm:py-10">
          {!isSong && (
            <p
              className="text-xs font-semibold tracking-wider uppercase"
              style={{ color: accentColor }}
            >
              {item.stepLabel}
            </p>
          )}

          <h1
            id="reading-view-title"
            className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            {title}
          </h1>

          {metaItems.length > 0 && (
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-slate-500">
              {metaItems.map((meta, idx) => (
                <span
                  key={`${meta}-${idx}`}
                  className="inline-flex items-center gap-2"
                >
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-slate-300">
                      •
                    </span>
                  )}
                  <span>{meta}</span>
                </span>
              ))}
            </p>
          )}

          <hr className="my-6 border-slate-100" />

          <div
            className={`break-words whitespace-pre-line text-slate-800 ${FONT_SIZES[fontSizeIndex]}`}
          >
            {content}
          </div>
        </article>
      </div>
    </div>
  );
}

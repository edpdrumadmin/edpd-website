'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BookOpen, Minus, Music, Plus, User, X } from 'lucide-react';
import type { LiturgyBlock, Song } from '@/sanity/lib/types';
import { formatSongReference } from './formatters';

export type ReadingDrawerItem =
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

interface ReadingDrawerProps {
  item: ReadingDrawerItem | null;
  onClose: () => void;
}

const FONT_SIZES = [
  'text-base leading-relaxed',
  'text-lg leading-relaxed',
  'text-xl leading-loose',
  'text-2xl leading-loose',
] as const;

export function ReadingDrawer({ item, onClose }: ReadingDrawerProps) {
  const t = useTranslations('worship');
  const [fontSizeIndex, setFontSizeIndex] = useState(1);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onClose]);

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
  const eyebrow = isSong ? t('lyricsDrawerTitle') : item.stepLabel;
  const title = isSong
    ? item.song.title
    : item.block.scriptureReference?.trim() || item.stepLabel;
  const songReference = isSong ? formatSongReference(item.song) : null;
  const readerName = !isSong ? item.block.person?.trim() : null;
  const bibleVersion = !isSong ? item.bibleVersion : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wider text-amber-700 uppercase">
              {eyebrow}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h2
                id="reading-drawer-title"
                className="break-words text-lg font-bold text-slate-900 sm:text-xl"
              >
                {title}
              </h2>
              {bibleVersion && (
                <span className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-100 px-2 py-0.5 text-xs font-bold tracking-wide text-slate-700">
                  <BookOpen className="h-3 w-3 text-amber-700" aria-hidden="true" />
                  {bibleVersion}
                </span>
              )}
            </div>

            {readerName && (
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-600">
                <User className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span>
                  {t('readerLabel')} : {readerName}
                </span>
              </p>
            )}

            {isSong && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {songReference ? (
                  <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {songReference}
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {t('freeSong')} • {item.song.language}
                  </span>
                )}
                {item.effectiveKey && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-200/80">
                    <Music className="h-3 w-3" aria-hidden="true" />
                    {t('keyPrefix')} {item.effectiveKey}
                  </span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('lyricsClose')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-200 text-slate-500 transition hover:bg-stone-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-1.5 border-b border-stone-100 bg-stone-50/70 px-5 py-2">
          <button
            type="button"
            onClick={() => setFontSizeIndex((idx) => Math.max(0, idx - 1))}
            disabled={fontSizeIndex === 0}
            aria-label={t('lyricsDecreaseFont')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-slate-700 transition hover:bg-stone-100 disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="px-1.5 text-xs font-semibold text-slate-600">Aa</span>
          <button
            type="button"
            onClick={() =>
              setFontSizeIndex((idx) => Math.min(FONT_SIZES.length - 1, idx + 1))
            }
            disabled={fontSizeIndex === FONT_SIZES.length - 1}
            aria-label={t('lyricsIncreaseFont')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-slate-700 transition hover:bg-stone-100 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-6 sm:px-6">
          <p
            className={`break-words whitespace-pre-line text-slate-800 ${FONT_SIZES[fontSizeIndex]}`}
          >
            {content}
          </p>
        </div>

        <div className="border-t border-stone-200 bg-stone-50/70 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-[#0f2544] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16345e]"
          >
            {t('lyricsClose')}
          </button>
        </div>
      </div>
    </div>
  );
}

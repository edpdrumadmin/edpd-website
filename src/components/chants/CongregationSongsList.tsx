'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Music } from 'lucide-react';
import {
  formatSongReference,
  parseMomentLabel,
} from '@/components/worship/formatters';
import {
  ReadingView,
  type ReadableSongItem,
  type ReadingViewItem,
} from '@/components/worship/ReadingView';
import type { PublicSong, PublicSongBlock } from '@/sanity/lib/types';

interface CongregationSongsListProps {
  songBlocks: PublicSongBlock[];
}

const ACCENT_COLOR = '#1E1B4B';

export function CongregationSongsList({
  songBlocks,
}: CongregationSongsListProps) {
  const t = useTranslations('chants');
  const [activeReading, setActiveReading] = useState<ReadingViewItem | null>(
    null,
  );
  const pushedHistoryRef = useRef(false);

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

  return (
    <>
      <ol className="space-y-12">
        {songBlocks.map((block, blockIndex) => {
          const { number, title: sectionTitle } = parseMomentLabel(
            block.momentLabel,
          );
          const displayNumber =
            number || String(blockIndex + 1).padStart(2, '0');
          const entries = (block.songs ?? []).filter(
            (entry): entry is typeof entry & { song: PublicSong } =>
              Boolean(entry?.song),
          );

          if (entries.length === 0) {
            return null;
          }

          const readableSongs: ReadableSongItem[] = [];
          const readableIndexByEntryIndex = new Map<number, number>();
          entries.forEach((entry, idx) => {
            if (entry.song.lyrics?.trim()) {
              readableIndexByEntryIndex.set(idx, readableSongs.length);
              readableSongs.push({
                song: {
                  ...entry.song,
                  defaultKey: null,
                },
                effectiveKey: null,
              });
            }
          });

          return (
            <li key={block._key}>
              {/* Classic Hymnal Table-of-Contents Section Heading */}
              <div className="flex items-baseline justify-between gap-4 border-b-2 border-[#1E1B4B]/25 pb-3">
                <h2 className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.18em] uppercase md:text-sm">
                  <span className="text-amber-700">{displayNumber}</span>
                  <span aria-hidden="true" className="text-stone-300">
                    ·
                  </span>
                  <span className="text-slate-950">{sectionTitle}</span>
                </h2>
                <span className="shrink-0 text-[11px] font-medium tracking-[0.16em] text-slate-400 uppercase">
                  {t('songCount', { count: entries.length })}
                </span>
              </div>

              {/* Pure Typographic Hymnal Song List */}
              <ul className="divide-y divide-stone-200/80">
                {entries.map((entry, idx) => {
                  const { song } = entry;
                  const reference = formatSongReference(song);
                  const readableIndex = readableIndexByEntryIndex.get(idx);

                  return (
                    <li
                      key={entry._key || `${song._id}-${idx}`}
                      className="py-4"
                    >
                      {readableIndex !== undefined ? (
                        <button
                          type="button"
                          onClick={() =>
                            openLyrics(
                              sectionTitle,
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
                            {reference && (
                              <span className="block text-[11px] font-medium tracking-[0.18em] text-amber-700 uppercase">
                                {reference}
                              </span>
                            )}
                            <span className="mt-0.5 flex items-center gap-2 font-serif text-base leading-snug font-medium tracking-tight break-words text-slate-900 transition-colors group-hover:text-[#1E1B4B] md:text-[17px]">
                              <Music
                                className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-[#1E1B4B]"
                                aria-hidden="true"
                              />
                              <span className="break-words">{song.title}</span>
                            </span>
                          </div>

                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-stone-400 transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#1E1B4B]"
                            aria-hidden="true"
                          />
                        </button>
                      ) : (
                        <div className="min-w-0">
                          {reference && (
                            <span className="block text-[11px] font-medium tracking-[0.18em] text-amber-700 uppercase">
                              {reference}
                            </span>
                          )}
                          <p className="mt-0.5 flex items-center gap-2 font-serif text-base leading-snug font-medium tracking-tight break-words text-slate-900 md:text-[17px]">
                            <Music
                              className="h-4 w-4 shrink-0 text-slate-400"
                              aria-hidden="true"
                            />
                            <span className="break-words">{song.title}</span>
                          </p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>

      <ReadingView
        item={activeReading}
        accentColor={ACCENT_COLOR}
        onBack={closeLyrics}
        onSelectSongIndex={handleSelectSongIndex}
      />
    </>
  );
}

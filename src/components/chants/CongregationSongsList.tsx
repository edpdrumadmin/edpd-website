'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronRight } from 'lucide-react';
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

const ACCENT_COLOR = '#312E81';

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
      <ol className="space-y-4">
        {songBlocks.map((block) => {
          const { title: sectionTitle } = parseMomentLabel(block.momentLabel);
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
            <li
              key={block._key}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
            >
              {/* Clean Editorial Section Header (no musical keys) */}
              <div className="flex items-center justify-between gap-3 border-b border-indigo-100/80 bg-gradient-to-r from-[#1E1B4B] to-[#312E81] px-4 py-2.5 text-white sm:px-5">
                <h2 className="min-w-0 text-xs font-bold tracking-[0.14em] break-words uppercase">
                  {sectionTitle}
                </h2>
                <span className="shrink-0 text-[11px] font-semibold whitespace-nowrap text-indigo-200">
                  {t('songCount', { count: entries.length })}
                </span>
              </div>

              {/* Clean Song List (Title + Hymn Book Reference only) */}
              <ul className="divide-y divide-slate-100">
                {entries.map((entry, idx) => {
                  const { song } = entry;
                  const reference = formatSongReference(song);
                  const readableIndex = readableIndexByEntryIndex.get(idx);

                  return (
                    <li
                      key={entry._key || `${song._id}-${idx}`}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                    >
                      <div className="min-w-0 flex-1">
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
                            className="group inline-flex max-w-full cursor-pointer items-center gap-1.5 text-left text-[15px] leading-snug font-semibold text-slate-900 no-underline transition-colors hover:text-[#312E81] focus:outline-none focus-visible:text-[#312E81]"
                          >
                            <span className="break-words">{song.title}</span>
                            <ChevronRight
                              className="h-4 w-4 shrink-0 text-[#312E81] transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </button>
                        ) : (
                          <p className="text-[15px] leading-snug font-semibold break-words text-slate-900">
                            {song.title}
                          </p>
                        )}
                      </div>

                      {reference && (
                        <span className="shrink-0 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-slate-600">
                          {reference}
                        </span>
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

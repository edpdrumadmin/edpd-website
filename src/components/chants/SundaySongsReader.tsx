'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Music } from 'lucide-react';
import { formatSongReference } from '@/components/worship/formatters';
import {
  ReadingView,
  type ReadableSongItem,
  type ReadingViewItem,
} from '@/components/worship/ReadingView';
import type { PublicSongBlock } from '@/sanity/lib/types';

interface SundaySongsReaderProps {
  songBlocks: PublicSongBlock[];
}

interface FlatSundaySong {
  key: string;
  sectionTitle: string;
  readable: ReadableSongItem;
}

const ACCENT_COLOR = '#1E1B4B';

export function SundaySongsReader({ songBlocks }: SundaySongsReaderProps) {
  const t = useTranslations('chants');

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const pushedHistoryRef = useRef(false);

  // Build ordered flat list of all readable Sunday songs (strictly without musical keys or internal info)
  const { flatReadableSongs, readableIndexByEntryKey } = useMemo(() => {
    const list: FlatSundaySong[] = [];
    const indexMap = new Map<string, number>();

    songBlocks.forEach((block, blockIdx) => {
      const sectionTitle = block.momentLabel?.trim() || t('sundayTitle');
      (block.songs ?? []).forEach((entry, entryIdx) => {
        const song = entry?.song;
        if (!song || !song.lyrics?.trim()) return;

        const entryKey = `${block._key || blockIdx}-${entry._key || entryIdx}-${song._id}`;
        indexMap.set(entryKey, list.length);
        list.push({
          key: entryKey,
          sectionTitle,
          readable: {
            song: {
              _id: song._id,
              title: song.title,
              language: song.language,
              hymnBook: song.hymnBook ?? null,
              hymnNumber: song.hymnNumber ?? null,
              lyrics: song.lyrics,
              defaultKey: null,
            },
            effectiveKey: null,
          },
        });
      });
    });

    return {
      flatReadableSongs: list,
      readableIndexByEntryKey: indexMap,
    };
  }, [songBlocks, t]);

  const readablePayload = useMemo(
    () => flatReadableSongs.map((item) => item.readable),
    [flatReadableSongs],
  );

  const openSongAtIndex = useCallback((index: number) => {
    setActiveIndex(index);

    if (!pushedHistoryRef.current && typeof window !== 'undefined') {
      window.history.pushState({ sundayChantsReadingView: true }, '');
      pushedHistoryRef.current = true;
    }
  }, []);

  const closeReadingView = useCallback(() => {
    if (pushedHistoryRef.current && typeof window !== 'undefined') {
      window.history.back();
      return;
    }
    setActiveIndex(null);
  }, []);

  const handleSelectSongIndex = useCallback(
    (nextIndex: number) => {
      setActiveIndex((current) => {
        if (current === null) return null;
        return Math.max(0, Math.min(nextIndex, flatReadableSongs.length - 1));
      });
    },
    [flatReadableSongs.length],
  );

  useEffect(() => {
    function handlePopState() {
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        setActiveIndex(null);
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const activeReadingItem: ReadingViewItem | null = useMemo(() => {
    if (activeIndex === null) return null;
    const current = flatReadableSongs[activeIndex];
    if (!current) return null;

    return {
      kind: 'song',
      sectionTitle: current.sectionTitle,
      songs: readablePayload,
      currentIndex: activeIndex,
    };
  }, [activeIndex, flatReadableSongs, readablePayload]);

  return (
    <>
      <div className="space-y-10">
        {songBlocks.map((block, blockIdx) => {
          const validEntries = (block.songs ?? []).filter((entry) =>
            Boolean(entry?.song),
          );
          if (validEntries.length === 0) return null;

          const sectionTitle = block.momentLabel?.trim() || t('sundayTitle');

          return (
            <section key={block._key || `block-${blockIdx}`}>
              <div className="flex items-baseline justify-between gap-4 border-b-2 border-[#1E1B4B]/25 pb-3">
                <h2 className="font-serif text-lg font-semibold tracking-tight text-slate-950 sm:text-xl">
                  {sectionTitle}
                </h2>
                <span className="shrink-0 text-[11px] font-medium tracking-[0.16em] text-slate-500 uppercase">
                  {t('songCount', { count: validEntries.length })}
                </span>
              </div>

              <ul className="divide-y divide-stone-200/80">
                {validEntries.map((entry, entryIdx) => {
                  const song = entry.song;
                  if (!song) return null;

                  const entryKey = `${block._key || blockIdx}-${entry._key || entryIdx}-${song._id}`;
                  const readableIndex = readableIndexByEntryKey.get(entryKey);
                  const reference = formatSongReference(song);

                  return (
                    <li key={entryKey} className="py-4">
                      {readableIndex !== undefined ? (
                        <button
                          type="button"
                          onClick={() => openSongAtIndex(readableIndex)}
                          aria-label={t('readLyricsAria', {
                            title: song.title,
                          })}
                          className="group flex w-full cursor-pointer items-center justify-between gap-4 text-left focus:outline-none"
                        >
                          <div className="min-w-0 flex-1">
                            {reference && (
                              <span className="block text-[11px] font-medium tracking-[0.16em] text-amber-700 uppercase">
                                {reference}
                              </span>
                            )}
                            <span className="mt-0.5 flex items-center gap-2 font-serif text-base leading-snug font-medium tracking-tight break-words text-slate-900 transition-colors group-hover:text-[#1E1B4B] sm:text-[18px]">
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
                            <span className="block text-[11px] font-medium tracking-[0.16em] text-amber-700 uppercase">
                              {reference}
                            </span>
                          )}
                          <p className="mt-0.5 flex items-center gap-2 font-serif text-base leading-snug font-medium tracking-tight break-words text-slate-900 sm:text-[18px]">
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
            </section>
          );
        })}
      </div>

      <ReadingView
        item={activeReadingItem}
        accentColor={ACCENT_COLOR}
        onBack={closeReadingView}
        onSelectSongIndex={handleSelectSongIndex}
      />
    </>
  );
}

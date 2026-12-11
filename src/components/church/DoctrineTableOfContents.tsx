'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface TocChapter {
  id: string;
  number: string;
  title: string;
}

interface DoctrineTableOfContentsProps {
  title: string;
  shortButtonLabel: string;
  chapters: TocChapter[];
  mode: 'mobile' | 'desktop';
}

function useActiveChapterId(chapters: TocChapter[]) {
  const [activeId, setActiveId] = useState<string>(chapters[0]?.id ?? '');

  useEffect(() => {
    if (chapters.length === 0) {
      return;
    }

    const elements = chapters
      .map((chapter) => document.getElementById(chapter.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const visibleMap = new Map<string, IntersectionObserverEntry>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleMap.set(entry.target.id, entry);
          } else {
            visibleMap.delete(entry.target.id);
          }
        });

        if (visibleMap.size > 0) {
          const topVisible = Array.from(visibleMap.values()).sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
          if (topVisible?.target.id) {
            setActiveId(topVisible.target.id);
          }
        }
      },
      {
        rootMargin: '-120px 0px -60% 0px',
        threshold: 0,
      },
    );

    elements.forEach((el) => observer.observe(el));

    function handleScroll() {
      const offset = 150;
      let current = elements[0]?.id ?? '';
      for (const el of elements) {
        if (el.getBoundingClientRect().top <= offset) {
          current = el.id;
        }
      }
      if (current) {
        setActiveId(current);
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
    };
  }, [chapters]);

  return [activeId, setActiveId] as const;
}

export function DoctrineTableOfContents({
  title,
  shortButtonLabel,
  chapters,
  mode,
}: DoctrineTableOfContentsProps) {
  const [activeId, setActiveId] = useActiveChapterId(chapters);
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleJump(id: string) {
    setActiveId(id);
    setMobileOpen(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const activeChapter =
    chapters.find((chapter) => chapter.id === activeId) ?? chapters[0];

  if (mode === 'mobile') {
    return (
      <div className="sticky top-[57px] z-30 border-b border-stone-200 bg-[#FDFBF7]/95 backdrop-blur-md sm:top-[61px] lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="min-w-0 flex-1">
            {activeChapter && (
              <p className="truncate text-xs font-semibold text-slate-950">
                <span className="mr-1.5 font-mono text-amber-700">
                  {activeChapter.number}
                </span>
                <span>{activeChapter.title}</span>
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-slate-800 uppercase transition hover:border-stone-500 hover:text-slate-950"
          >
            <span>{shortButtonLabel}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-amber-700 transition-transform duration-200 ${
                mobileOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {mobileOpen && (
          <nav
            aria-label={title}
            className="max-h-[60vh] overflow-y-auto divide-y divide-stone-100 border-t border-stone-200 bg-white px-4 py-1.5 shadow-lg sm:px-6"
          >
            {chapters.map((chapter) => {
              const isActive = activeId === chapter.id;
              return (
                <a
                  key={chapter.id}
                  href={`#${chapter.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    handleJump(chapter.id);
                  }}
                  aria-current={isActive ? 'location' : undefined}
                  className={`flex items-baseline gap-2.5 py-2.5 pl-3 text-sm transition-colors ${
                    isActive
                      ? 'border-l-2 border-amber-700 bg-[#FAF8F5] font-semibold text-slate-950'
                      : 'border-l border-stone-200 font-normal text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <span className="shrink-0 font-mono text-[11px] font-semibold text-amber-700">
                    {chapter.number}
                  </span>
                  <span>{chapter.title}</span>
                </a>
              );
            })}
          </nav>
        )}
      </div>
    );
  }

  return (
    <aside className="rounded-sm border border-stone-200 bg-white p-5">
      <div className="flex items-center gap-2.5 border-b border-stone-200 pb-3">
        <span className="h-px w-5 bg-amber-700/70" aria-hidden="true" />
        <p className="text-[11px] font-semibold tracking-[0.2em] text-amber-700 uppercase">
          {title}
        </p>
      </div>

      <nav aria-label={title} className="mt-3 space-y-1">
        {chapters.map((chapter) => {
          const isActive = activeId === chapter.id;
          return (
            <a
              key={chapter.id}
              href={`#${chapter.id}`}
              onClick={(event) => {
                event.preventDefault();
                handleJump(chapter.id);
              }}
              aria-current={isActive ? 'location' : undefined}
              className={`flex items-baseline gap-2.5 py-2 pl-3 text-xs leading-snug transition-colors ${
                isActive
                  ? 'border-l-2 border-amber-700 bg-[#FAF8F5] font-semibold text-slate-950'
                  : 'border-l border-stone-200 font-normal text-slate-500 hover:text-slate-900'
              }`}
            >
              <span
                className={`shrink-0 font-mono text-[10px] ${
                  isActive
                    ? 'font-semibold text-amber-700'
                    : 'font-medium text-amber-700/80'
                }`}
              >
                {chapter.number}
              </span>
              <span>{chapter.title}</span>
            </a>
          );
        })}
      </nav>
    </aside>
  );
}

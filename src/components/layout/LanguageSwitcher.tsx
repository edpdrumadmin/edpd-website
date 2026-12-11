'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronDown } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

const LOCALE_OPTIONS: Array<{
  code: AppLocale;
  shortLabel: string;
  fullLabel: string;
}> = [
  { code: 'fr', shortLabel: 'FR', fullLabel: 'Français' },
  { code: 'en', shortLabel: 'EN', fullLabel: 'English' },
];

function LanguageSwitcherMenu({ preserveRoute }: { preserveRoute: boolean }) {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('nav');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const queryString = preserveRoute ? searchParams.toString() : '';
  const targetPath = preserveRoute ? pathname : '/';
  const href = queryString ? `${targetPath}?${queryString}` : targetPath;
  const activeCode = locale === 'en' ? 'EN' : 'FR';

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t('switchLanguageAria')}
        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-stone-300 bg-[#FAF8F5] px-2.5 text-xs font-semibold tracking-wider text-slate-800 uppercase transition-colors hover:border-stone-500 hover:text-slate-950 sm:min-h-[40px] sm:px-3"
      >
        <span>{activeCode}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 min-w-[144px] origin-top-right divide-y divide-stone-100 rounded-sm border border-stone-200 bg-white p-1 shadow-lg shadow-slate-950/8"
        >
          {LOCALE_OPTIONS.map((opt) => {
            const isSelected = locale === opt.code;
            return (
              <Link
                key={opt.code}
                href={href}
                locale={opt.code}
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between gap-3 rounded-sm px-3 py-2 text-sm transition-colors ${
                  isSelected
                    ? 'bg-[#FAF8F5] font-semibold text-[#1E1B4B]'
                    : 'font-normal text-slate-700 hover:bg-[#FAF8F5] hover:text-slate-950'
                }`}
              >
                <span>{opt.fullLabel}</span>
                {isSelected && (
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StaticLanguageSwitcherFallback() {
  const locale = useLocale() as AppLocale;
  const activeCode = locale === 'en' ? 'EN' : 'FR';

  return (
    <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-sm border border-stone-300 bg-[#FAF8F5] px-2.5 text-xs font-semibold tracking-wider text-slate-800 uppercase sm:min-h-[40px] sm:px-3">
      <span>{activeCode}</span>
      <ChevronDown
        className="h-3.5 w-3.5 shrink-0 text-slate-500"
        aria-hidden="true"
      />
    </span>
  );
}

export function LanguageSwitcher({
  preserveRoute = true,
}: {
  preserveRoute?: boolean;
}) {
  return (
    <Suspense fallback={<StaticLanguageSwitcherFallback />}>
      <LanguageSwitcherMenu preserveRoute={preserveRoute} />
    </Suspense>
  );
}

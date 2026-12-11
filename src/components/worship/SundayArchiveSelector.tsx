'use client';

import { useTranslations } from 'next-intl';
import { CalendarDays, ChevronDown, RotateCcw } from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import type { WorshipPlanArchiveItem } from '@/sanity/lib/types';
import { formatWorshipDate } from './formatters';

interface SundayArchiveSelectorProps {
  archives: WorshipPlanArchiveItem[];
  currentDate?: string;
  isViewingArchive: boolean;
  locale: AppLocale;
}

export function SundayArchiveSelector({
  archives,
  currentDate,
  isViewingArchive,
  locale,
}: SundayArchiveSelectorProps) {
  const router = useRouter();
  const t = useTranslations('worship.archives');

  if (archives.length === 0) {
    return null;
  }

  const latestDate = archives[0]?.date;

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const selectedDate = event.target.value;
    if (!selectedDate || selectedDate === latestDate) {
      router.push('/plan-adoration');
      return;
    }
    router.push(`/plan-adoration?date=${encodeURIComponent(selectedDate)}`);
  }

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative min-w-0 flex-1 sm:max-w-xs">
        <label htmlFor="sunday-archive-select" className="sr-only">
          {t('label')}
        </label>
        <CalendarDays
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-amber-700"
          aria-hidden="true"
        />
        <select
          id="sunday-archive-select"
          value={currentDate || latestDate || ''}
          onChange={handleChange}
          className="w-full appearance-none truncate rounded-sm border border-stone-300 bg-white py-2 pr-9 pl-9 text-xs font-medium text-slate-800 transition hover:border-stone-400 focus:border-[#312E81] focus:outline-none sm:text-sm"
        >
          {archives.map((item, index) => {
            const label = formatWorshipDate(item.date, locale, 'short');
            const suffix = index === 0 ? ` (${t('latestOption')})` : '';
            const leaderPart = item.leader ? ` — ${item.leader}` : '';
            return (
              <option key={item._id} value={item.date}>
                {label}
                {suffix}
                {leaderPart}
              </option>
            );
          })}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        />
      </div>

      {isViewingArchive && (
        <Link
          href="/plan-adoration"
          className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] text-[#312E81] uppercase transition hover:underline"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('viewLatest')}</span>
        </Link>
      )}
    </div>
  );
}

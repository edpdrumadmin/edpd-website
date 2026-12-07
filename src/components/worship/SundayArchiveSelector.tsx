'use client';

import { useTranslations } from 'next-intl';
import { CalendarDays, ChevronDown, RotateCcw } from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import type { WorshipPlanArchiveItem } from '@/sanity/lib/types';
import { formatWorshipDate } from './formatters';

interface SundayArchiveSelectorProps {
  archives: WorshipPlanArchiveItem[];
  currentDate?: string;
  isViewingArchive: boolean;
  locale: 'fr' | 'en';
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
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative min-w-0 flex-1 sm:min-w-[230px]">
        <label htmlFor="sunday-archive-select" className="sr-only">
          {t('label')}
        </label>
        <CalendarDays
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <select
          id="sunday-archive-select"
          value={currentDate || latestDate || ''}
          onChange={handleChange}
          className="w-full appearance-none truncate rounded-xl border border-stone-200 bg-white py-2.5 pr-9 pl-9 text-sm font-medium text-slate-800 shadow-xs transition focus:border-[#0f2544] focus:outline-none"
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
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
      </div>

      {isViewingArchive && (
        <Link
          href="/plan-adoration"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('viewLatest')}</span>
        </Link>
      )}
    </div>
  );
}

'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CalendarDays } from 'lucide-react';
import { useRouter } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import type { SundayProgramSummary } from '@/sanity/lib/types';
import { formatProgramDateShort } from './programDates';

interface ProgramArchiveSelectorProps {
  programs: SundayProgramSummary[];
  currentDate: string;
  latestDate: string;
}

export function ProgramArchiveSelector({
  programs,
  currentDate,
  latestDate,
}: ProgramArchiveSelectorProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('program');
  const router = useRouter();

  if (programs.length <= 1) {
    return null;
  }

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const selectedDate = event.target.value;
    if (!selectedDate || selectedDate === latestDate) {
      router.push('/programme');
      return;
    }
    router.push(`/programme?date=${encodeURIComponent(selectedDate)}`);
  }

  return (
    <div className="flex items-center gap-2 print:hidden">
      <label
        htmlFor="program-archive-select"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500"
      >
        <CalendarDays className="h-3.5 w-3.5 text-[#312E81]" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">{t('recentArchives')}</span>
      </label>

      <select
        id="program-archive-select"
        value={currentDate}
        onChange={handleChange}
        className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-indigo-200 focus:border-[#312E81] focus:outline-none sm:text-sm"
      >
        {programs.map((item) => {
          const isLatest = item.serviceDate === latestDate;
          const dateLabel = formatProgramDateShort(item.serviceDate, locale);
          return (
            <option key={item._id} value={item.serviceDate}>
              {isLatest ? `${dateLabel} (${t('latestLabel')})` : dateLabel}
            </option>
          );
        })}
      </select>
    </div>
  );
}

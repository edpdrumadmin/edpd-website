'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { formatWorshipDate } from '@/components/worship/formatters';
import { useRouter } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import type { PublicChantsArchiveItem } from '@/sanity/lib/types';

interface ChantsArchiveSelectorProps {
  plans: PublicChantsArchiveItem[];
  currentDate: string;
  latestDate: string;
}

export function ChantsArchiveSelector({
  plans,
  currentDate,
  latestDate,
}: ChantsArchiveSelectorProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('chants');
  const router = useRouter();

  if (plans.length <= 1) {
    return null;
  }

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const selectedDate = event.target.value;
    if (!selectedDate || selectedDate === latestDate) {
      router.push('/chants');
      return;
    }
    router.push(`/chants?date=${encodeURIComponent(selectedDate)}`);
  }

  return (
    <div className="relative inline-flex items-center">
      <label htmlFor="chants-archive-select" className="sr-only">
        {t('recentSundays')}
      </label>
      <CalendarDays
        className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-amber-700"
        aria-hidden="true"
      />
      <select
        id="chants-archive-select"
        value={currentDate}
        onChange={handleChange}
        className="appearance-none rounded-sm border border-stone-300 bg-white py-1.5 pr-8 pl-8 text-xs font-medium text-slate-800 transition hover:border-slate-900 focus:border-[#1E1B4B] focus:outline-none"
      >
        {plans.map((item) => {
          const isLatest = item.date === latestDate;
          const dateLabel = formatWorshipDate(item.date, locale, 'short');
          return (
            <option key={item._id} value={item.date}>
              {isLatest ? `${dateLabel} (${t('latestLabel')})` : dateLabel}
            </option>
          );
        })}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      />
    </div>
  );
}

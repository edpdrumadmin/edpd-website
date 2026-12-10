'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CalendarDays } from 'lucide-react';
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
    <div className="flex items-center gap-2">
      <label
        htmlFor="chants-archive-select"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500"
      >
        <CalendarDays
          className="h-3.5 w-3.5 text-[#312E81]"
          aria-hidden="true"
        />
        <span className="sr-only sm:not-sr-only">{t('recentSundays')}</span>
      </label>

      <select
        id="chants-archive-select"
        value={currentDate}
        onChange={handleChange}
        className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-indigo-200 focus:border-[#312E81] focus:outline-none sm:text-sm"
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
    </div>
  );
}

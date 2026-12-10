import { Suspense } from 'react';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft, BookOpen, Calendar } from 'lucide-react';
import { ChantsArchiveSelector } from '@/components/chants/ChantsArchiveSelector';
import { CongregationSongsList } from '@/components/chants/CongregationSongsList';
import { formatWorshipDate } from '@/components/worship/formatters';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import {
  getLatestPublicChantsPlan,
  getPublicChantsPlanByDate,
  getRecentPublicChantsArchive,
} from '@/sanity/lib/chantsQueries';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  const metaT = await getTranslations({
    locale: validLocale,
    namespace: 'metadata',
  });

  return {
    title: metaT('chantsTitle'),
    description: metaT('chantsDescription'),
    robots: {
      index: false,
      follow: false,
    },
  };
}

async function ChantsContent({
  locale,
  searchParamsPromise,
}: {
  locale: AppLocale;
  searchParamsPromise: Promise<{ date?: string | string[] }>;
}) {
  const [t, searchParams, recentPlans, latestPlan] = await Promise.all([
    getTranslations({ locale, namespace: 'chants' }),
    searchParamsPromise,
    getRecentPublicChantsArchive(6),
    getLatestPublicChantsPlan(),
  ]);

  const rawDate = Array.isArray(searchParams.date)
    ? searchParams.date[0]
    : searchParams.date;
  const requestedDate =
    rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null;

  const activePlan =
    requestedDate && requestedDate !== latestPlan?.date
      ? (await getPublicChantsPlanByDate(requestedDate)) || latestPlan
      : latestPlan;

  const songBlocks = (activePlan?.songBlocks ?? []).filter(
    (block) =>
      Array.isArray(block.songs) &&
      block.songs.some((entry) => Boolean(entry?.song)),
  );

  if (!activePlan || songBlocks.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#312E81]">
          <BookOpen className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
          {t('emptyTitle')}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
          {t('emptyDescription')}
        </p>
      </div>
    );
  }

  const latestDate = latestPlan?.date || activePlan.date;
  const isArchiveView = activePlan.date !== latestDate;
  const formattedDate = formatWorshipDate(activePlan.date, locale, 'long');

  return (
    <div className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-10">
      {/* Compact Serene Congregation Header */}
      <header className="mb-6 border-b border-slate-200/80 pb-5">
        <p className="text-[11px] font-bold tracking-[0.2em] text-[#312E81] uppercase">
          {t('eyebrow')}
        </p>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              {t('title')}
            </h1>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600">
              <Calendar
                className="h-4 w-4 shrink-0 text-[#312E81]"
                aria-hidden="true"
              />
              <span>{formattedDate}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isArchiveView && (
              <Link
                href="/chants"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#312E81] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('viewLatest')}</span>
              </Link>
            )}

            <ChantsArchiveSelector
              plans={recentPlans}
              currentDate={activePlan.date}
              latestDate={latestDate}
            />
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-500 sm:text-sm">
          {t('subtitle')}
        </p>
      </header>

      {/* Public Song Blocks Only */}
      <CongregationSongsList songBlocks={songBlocks} />
    </div>
  );
}

function ChantsLoadingFallback() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="h-8 w-56 animate-pulse rounded-full bg-slate-200/80" />
      <div className="mt-6 space-y-4">
        <div className="h-44 w-full animate-pulse rounded-2xl bg-slate-200/60" />
        <div className="h-44 w-full animate-pulse rounded-2xl bg-slate-200/60" />
      </div>
    </div>
  );
}

export default async function SundayChantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      <Suspense fallback={<ChantsLoadingFallback />}>
        <ChantsContent
          locale={validLocale}
          searchParamsPromise={searchParams}
        />
      </Suspense>
    </div>
  );
}

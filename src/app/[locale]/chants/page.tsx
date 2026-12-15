import { Suspense } from 'react';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { ChantsArchiveSelector } from '@/components/chants/ChantsArchiveSelector';
import { CongregationSongsList } from '@/components/chants/CongregationSongsList';
import { formatWorshipDate } from '@/components/worship/formatters';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import {
  computeLeadersHistory,
  computeSongUsageHistory,
} from '@/lib/songHistory';
import {
  getLatestPublicChantsPlan,
  getPublicChantsPlanByDate,
  getPublicRepertoireSongs,
  getPublicSongHistoryPlans,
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
  const [t, searchParams, recentPlans, latestPlan, repertoireSongs, historyPlans] =
    await Promise.all([
      getTranslations({ locale, namespace: 'chants' }),
      searchParamsPromise,
      getRecentPublicChantsArchive(6),
      getLatestPublicChantsPlan(),
      getPublicRepertoireSongs(),
      getPublicSongHistoryPlans(),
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

  const rawSongBlocks = (activePlan?.songBlocks ?? []).filter(
    (block) =>
      Array.isArray(block.songs) &&
      block.songs.some((entry) => Boolean(entry?.song)),
  );

  const allSongsForHistory = [
    ...repertoireSongs,
    ...rawSongBlocks.flatMap((block) =>
      (block.songs ?? [])
        .map((entry) => entry?.song)
        .filter((song): song is NonNullable<typeof song> => Boolean(song)),
    ),
  ];

  const songHistoryById = computeSongUsageHistory(
    allSongsForHistory,
    historyPlans,
  );
  const leadersHistory = computeLeadersHistory(historyPlans);

  const enrichedRepertoireSongs = repertoireSongs.map((song) => {
    const usage = songHistoryById[song._id];
    return {
      ...song,
      lastSungDate: usage?.lastSungDate ?? null,
      lastSungLeader: usage?.lastSungLeader ?? null,
      lastSungKey: usage?.lastSungKey ?? null,
      lastSungMoment: usage?.lastSungMoment ?? null,
      timesSung: usage?.timesSung ?? 0,
    };
  });

  const songBlocks = rawSongBlocks.map((block) => ({
    ...block,
    songs: (block.songs ?? []).map((entry) => {
      if (!entry?.song) return entry;
      const usage = songHistoryById[entry.song._id];
      return {
        ...entry,
        song: {
          ...entry.song,
          lastSungDate: usage?.lastSungDate ?? null,
          lastSungLeader: usage?.lastSungLeader ?? null,
          lastSungKey: usage?.lastSungKey ?? null,
          lastSungMoment: usage?.lastSungMoment ?? null,
          timesSung: usage?.timesSung ?? 0,
        },
      };
    }),
  }));

  if (
    (!activePlan || songBlocks.length === 0) &&
    enrichedRepertoireSongs.length === 0 &&
    leadersHistory.length === 0
  ) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <BookOpen
          className="mx-auto h-8 w-8 text-amber-700/80 stroke-[1.5]"
          aria-hidden="true"
        />
        <h1 className="mt-5 font-serif text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          {t('emptyTitle')}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
          {t('emptyDescription')}
        </p>
      </div>
    );
  }

  const latestDate = latestPlan?.date || activePlan?.date || '';
  const isArchiveView = Boolean(
    activePlan && latestDate && activePlan.date !== latestDate,
  );
  const formattedDate = activePlan?.date
    ? formatWorshipDate(activePlan.date, locale, 'long')
    : t('eyebrow');

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8 sm:py-14">
      {/* Sober Classic Hymnal Header */}
      <header className="mb-10 border-b border-stone-300 pb-7">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
          <p className="text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
            {formattedDate}
          </p>
        </div>

        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-4xl">
              {t('title')}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
              {t('subtitle')}
            </p>
          </div>

          {activePlan && (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isArchiveView && (
                <Link
                  href="/chants"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E1B4B] underline-offset-4 hover:underline"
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
          )}
        </div>
      </header>

      {/* Classic Hymnal Table of Contents, Repertoire Directory & Leaders History */}
      <CongregationSongsList
        songBlocks={songBlocks}
        repertoireSongs={enrichedRepertoireSongs}
        leadersHistory={leadersHistory}
      />
    </div>
  );
}

function ChantsLoadingFallback() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
      <div className="h-6 w-48 animate-pulse rounded-sm bg-stone-200/80" />
      <div className="mt-8 space-y-6">
        <div className="h-32 w-full animate-pulse rounded-sm bg-stone-200/50" />
        <div className="h-32 w-full animate-pulse rounded-sm bg-stone-200/50" />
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
    <div className="min-h-full bg-[#FDFBF7]">
      <Suspense fallback={<ChantsLoadingFallback />}>
        <ChantsContent
          locale={validLocale}
          searchParamsPromise={searchParams}
        />
      </Suspense>
    </div>
  );
}

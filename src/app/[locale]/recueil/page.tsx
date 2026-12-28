import { Suspense } from 'react';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BookOpen } from 'lucide-react';
import { CongregationSongsList } from '@/components/chants/CongregationSongsList';
import { redirect } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { hasValidMemberOrAdminSession } from '@/lib/memberAccessServer';
import {
  computeLeadersHistory,
  computeSongUsageHistory,
} from '@/lib/songHistory';
import {
  getLatestPublicChantsPlan,
  getPublicRepertoireSongs,
  getPublicSongHistoryPlans,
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
    title: metaT('hymnalTitle'),
    description: metaT('hymnalDescription'),
    robots: {
      index: false,
      follow: false,
    },
  };
}

async function HymnalContent({ locale }: { locale: AppLocale }) {
  const hasAccess = await hasValidMemberOrAdminSession();
  if (!hasAccess) {
    const canonicalTarget = `${locale === 'en' ? '/en' : ''}/recueil`;
    redirect({
      href: `/acces-membre?redirect=${encodeURIComponent(canonicalTarget)}`,
      locale,
    });
  }

  const [t, latestPlan, repertoireSongs, historyPlans] = await Promise.all([
    getTranslations({ locale, namespace: 'chants' }),
    getLatestPublicChantsPlan(),
    getPublicRepertoireSongs(),
    getPublicSongHistoryPlans(),
  ]);

  const rawSongBlocks = (latestPlan?.songBlocks ?? []).filter(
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
    songBlocks.length === 0 &&
    enrichedRepertoireSongs.length === 0 &&
    leadersHistory.length === 0
  ) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <BookOpen
          className="mx-auto h-8 w-8 stroke-[1.5] text-amber-700/80"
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

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="mb-10 border-b border-stone-300 pb-7">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
          <p className="text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
            {t('eyebrow')}
          </p>
        </div>

        <h1 className="mt-3 font-serif text-3xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-4xl">
          {t('title')}
        </h1>

        <p className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
          {t('hymnalSubtitle')}
        </p>
      </header>

      <CongregationSongsList
        songBlocks={songBlocks}
        repertoireSongs={enrichedRepertoireSongs}
        leadersHistory={leadersHistory}
      />
    </div>
  );
}

function HymnalLoadingFallback() {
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

export default async function TeamHymnalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);

  return (
    <div className="min-h-full bg-[#FDFBF7]">
      <Suspense fallback={<HymnalLoadingFallback />}>
        <HymnalContent locale={validLocale} />
      </Suspense>
    </div>
  );
}

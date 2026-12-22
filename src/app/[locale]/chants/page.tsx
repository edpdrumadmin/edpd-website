import { Suspense } from 'react';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BookOpen } from 'lucide-react';
import { SundaySongsReader } from '@/components/chants/SundaySongsReader';
import { formatWorshipDate } from '@/components/worship/formatters';
import { routing, type AppLocale } from '@/i18n/routing';
import { getLatestPublicChantsPlan } from '@/sanity/lib/chantsQueries';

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

async function SundayChantsContent({ locale }: { locale: AppLocale }) {
  const [t, latestPlan] = await Promise.all([
    getTranslations({ locale, namespace: 'chants' }),
    getLatestPublicChantsPlan(),
  ]);

  const songBlocks = (latestPlan?.songBlocks ?? []).filter(
    (block) =>
      Array.isArray(block.songs) &&
      block.songs.some((entry) => Boolean(entry?.song)),
  );

  if (!latestPlan || songBlocks.length === 0) {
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

  const formattedDate = latestPlan.date
    ? formatWorshipDate(latestPlan.date, locale, 'long')
    : t('eyebrow');
  const planTitle = latestPlan.title?.trim() || null;

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8 sm:py-14">
      {/* Sober Public Congregation Header — Strictly Date, Plan Title & Sunday Songs */}
      <header className="mb-10 border-b border-stone-300 pb-7">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
          <p className="text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
            {formattedDate}
          </p>
        </div>

        <h1 className="mt-3 font-serif text-3xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-4xl">
          {t('sundayTitle')}
        </h1>

        {planTitle && (
          <p className="mt-1.5 font-serif text-lg leading-snug text-slate-700">
            {planTitle}
          </p>
        )}

        <p className="mt-2.5 text-xs leading-relaxed text-slate-500 sm:text-sm">
          {t('subtitle')}
        </p>
      </header>

      <SundaySongsReader songBlocks={songBlocks} />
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
      <Suspense fallback={<ChantsLoadingFallback />}>
        <SundayChantsContent locale={validLocale} />
      </Suspense>
    </div>
  );
}

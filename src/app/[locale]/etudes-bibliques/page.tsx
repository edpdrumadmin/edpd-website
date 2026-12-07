import type { Metadata } from 'next';
import NextLink from 'next/link';
import { Suspense } from 'react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BookOpen } from 'lucide-react';
import { BibleStudyExplorer } from '@/components/bible-study/BibleStudyExplorer';
import { routing, type AppLocale } from '@/i18n/routing';
import { isSanityConfigured } from '@/sanity/env';
import {
  getBibleStudyLessons,
  getBibleStudySeries,
} from '@/sanity/lib/bibleStudyQueries';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({
    locale: validLocale,
    namespace: 'metadata',
  });

  return {
    title: t('bibleStudiesTitle'),
    description: t('bibleStudiesDescription'),
    alternates: {
      languages: {
        'fr-CA': '/etudes-bibliques',
        'en-CA': '/en/etudes-bibliques',
      },
    },
  };
}

function BibleStudiesSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-live="polite">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-32 animate-pulse rounded-2xl bg-stone-200/70" />
        <div className="h-32 animate-pulse rounded-2xl bg-stone-200/70" />
        <div className="h-32 animate-pulse rounded-2xl bg-stone-200/70" />
      </div>
      <div className="h-12 animate-pulse rounded-2xl bg-stone-200/70" />
      <div className="h-44 animate-pulse rounded-3xl bg-stone-200/60" />
      <div className="h-44 animate-pulse rounded-3xl bg-stone-200/60" />
    </div>
  );
}

async function BibleStudiesContent({
  locale,
  searchParams,
}: {
  locale: AppLocale;
  searchParams: Promise<{ serie?: string | string[] }>;
}) {
  const t = await getTranslations({ locale, namespace: 'bibleStudies' });
  const resolvedSearchParams = await searchParams;
  const initialSeriesSlug = Array.isArray(resolvedSearchParams.serie)
    ? resolvedSearchParams.serie[0]
    : resolvedSearchParams.serie;

  const [series, lessons] = await Promise.all([
    getBibleStudySeries(locale),
    getBibleStudyLessons(locale),
  ]);

  if (lessons.length === 0 && series.length === 0) {
    return (
      <section className="rounded-3xl border border-stone-200/90 bg-white px-6 py-12 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/80">
          <BookOpen className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900">
          {t('empty.title')}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          {!isSanityConfigured ? t('empty.notConfigured') : t('empty.description')}
        </p>
        <div className="mt-6">
          <NextLink
            href="/studio"
            className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-stone-100"
          >
            {t('empty.openStudio')}
          </NextLink>
        </div>
      </section>
    );
  }

  return (
    <BibleStudyExplorer
      series={series}
      lessons={lessons}
      locale={locale}
      initialSeriesSlug={initialSeriesSlug}
    />
  );
}

export default async function BibleStudiesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ serie?: string | string[] }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);
  const t = await getTranslations({
    locale: validLocale,
    namespace: 'bibleStudies',
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f2544] via-[#153159] to-[#1b3d6d] px-5 py-7 text-white shadow-sm sm:px-8 sm:py-9">
        <p className="text-xs font-semibold tracking-widest text-amber-300/90 uppercase">
          {t('eyebrow')}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {t('title')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
          {t('subtitle')}
        </p>
      </section>

      <Suspense fallback={<BibleStudiesSkeleton />}>
        <BibleStudiesContent locale={validLocale} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

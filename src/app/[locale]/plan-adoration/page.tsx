import type { Metadata } from 'next';
import NextLink from 'next/link';
import { Suspense } from 'react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CalendarX2, Music2, RotateCcw } from 'lucide-react';
import { formatWorshipDate } from '@/components/worship/formatters';
import { SundayArchiveSelector } from '@/components/worship/SundayArchiveSelector';
import { WorshipPlanHeader } from '@/components/worship/WorshipPlanHeader';
import { WorshipTimeline } from '@/components/worship/WorshipTimeline';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import {
  formatDressCodeSummary,
  resolvePlanThemeColors,
} from '@/lib/outfitColors';
import { isSanityConfigured } from '@/sanity/env';
import {
  getWorshipPlan,
  getWorshipPlanArchives,
  isValidWorshipDate,
} from '@/sanity/lib/queries';

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ date?: string | string[] }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const resolvedSearchParams = await searchParams;
  const rawDate = Array.isArray(resolvedSearchParams.date)
    ? resolvedSearchParams.date[0]
    : resolvedSearchParams.date;
  const requestedDate = isValidWorshipDate(rawDate) ? rawDate : undefined;

  const [metaT, worshipT, plan] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'metadata' }),
    getTranslations({ locale: validLocale, namespace: 'worship' }),
    getWorshipPlan(requestedDate),
  ]);

  const defaultTitle = metaT('worshipPlanTitle');
  const defaultDescription = metaT('worshipPlanDescription');

  if (!plan) {
    return {
      title: defaultTitle,
      description: defaultDescription,
      alternates: {
        languages: {
          'fr-CA': '/plan-adoration',
          'en-CA': '/en/plan-adoration',
        },
      },
      openGraph: {
        type: 'website',
        locale: validLocale === 'en' ? 'en_CA' : 'fr_CA',
        siteName: 'EDPD',
        title: defaultTitle,
        description: defaultDescription,
      },
      twitter: {
        card: 'summary',
        title: defaultTitle,
        description: defaultDescription,
      },
    };
  }

  const formattedDate = formatWorshipDate(plan.date, validLocale, 'long');
  const basePlanTitle =
    plan.title?.trim() || `${worshipT('defaultTitle')} — ${formattedDate}`;
  const fullTitle = `${basePlanTitle} | EDPD`;

  const keysSummary = [
    plan.adorationKey ? `${worshipT('adorationKey')} ${plan.adorationKey}` : null,
    plan.kompaKey ? `${worshipT('kompaKey')} ${plan.kompaKey}` : null,
  ]
    .filter(Boolean)
    .join(' / ');

  const dressCodeSummary = plan.dressCode?.isFreeChoice
    ? worshipT('dressCodeFreeChoice')
    : formatDressCodeSummary(plan.dressCode?.colors, validLocale);

  const descriptionParts = [
    `${worshipT('leader')} : ${plan.leader}`,
    keysSummary ? `${worshipT('keysSection')} : ${keysSummary}` : null,
    dressCodeSummary ? `${worshipT('dressCode')} : ${dressCodeSummary}` : null,
  ].filter(Boolean);

  const description =
    descriptionParts.length > 0
      ? descriptionParts.join(' • ')
      : defaultDescription;

  const dateQuery = requestedDate
    ? `?date=${encodeURIComponent(requestedDate)}`
    : '';

  return {
    title: fullTitle,
    description,
    alternates: {
      languages: {
        'fr-CA': `/plan-adoration${dateQuery}`,
        'en-CA': `/en/plan-adoration${dateQuery}`,
      },
    },
    openGraph: {
      type: 'article',
      locale: validLocale === 'en' ? 'en_CA' : 'fr_CA',
      siteName: 'EDPD',
      title: fullTitle,
      description,
    },
    twitter: {
      card: 'summary',
      title: fullTitle,
      description,
    },
  };
}

function WorshipPlanSkeleton({ label }: { label: string }) {
  return (
    <div
      className="space-y-4"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="h-10 w-60 animate-pulse rounded-xl bg-slate-200/70" />
      <div className="h-52 animate-pulse rounded-2xl bg-slate-200/70" />
      <div className="space-y-3">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200/60" />
        <div className="h-20 animate-pulse rounded-2xl bg-slate-200/60" />
        <div className="h-36 animate-pulse rounded-2xl bg-slate-200/60" />
      </div>
    </div>
  );
}

async function WorshipPlanContent({
  locale,
  searchParams,
}: {
  locale: AppLocale;
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const t = await getTranslations({ locale, namespace: 'worship' });
  const resolvedSearchParams = await searchParams;
  const rawDate = Array.isArray(resolvedSearchParams.date)
    ? resolvedSearchParams.date[0]
    : resolvedSearchParams.date;
  const requestedDate = isValidWorshipDate(rawDate) ? rawDate : undefined;

  const [plan, archives] = await Promise.all([
    getWorshipPlan(requestedDate),
    getWorshipPlanArchives(),
  ]);

  if (!plan) {
    const isSpecificDateMissing = Boolean(requestedDate && archives.length > 0);

    return (
      <div className="space-y-4">
        {archives.length > 0 && (
          <SundayArchiveSelector
            archives={archives}
            currentDate={requestedDate}
            isViewingArchive={Boolean(requestedDate)}
            locale={locale}
          />
        )}

        <section className="rounded-2xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            {isSpecificDateMissing ? (
              <CalendarX2 className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Music2 className="h-6 w-6" aria-hidden="true" />
            )}
          </div>

          <h1 className="mt-4 text-lg font-bold text-slate-900">
            {isSpecificDateMissing ? t('empty.notFoundTitle') : t('empty.title')}
          </h1>

          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            {isSpecificDateMissing && requestedDate
              ? t('empty.notFoundDescription', {
                  date: formatWorshipDate(requestedDate, locale, 'long'),
                })
              : !isSanityConfigured
                ? t('empty.notConfigured')
                : t('empty.description')}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {isSpecificDateMissing && (
              <Link
                href="/plan-adoration"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-900"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t('archives.viewLatest')}</span>
              </Link>
            )}

            <NextLink
              href="/studio"
              className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {t('empty.openStudio')}
            </NextLink>
          </div>
        </section>
      </div>
    );
  }

  const formattedDate = formatWorshipDate(plan.date, locale, 'long');
  const latestDate = archives[0]?.date;
  const isLatest = !latestDate || plan.date === latestDate;
  const orderOfService = plan.orderOfService ?? [];
  const theme = resolvePlanThemeColors(plan.dressCode, plan.date);

  return (
    <div className="space-y-5">
      {archives.length > 1 && (
        <SundayArchiveSelector
          archives={archives}
          currentDate={plan.date}
          isViewingArchive={!isLatest}
          locale={locale}
        />
      )}

      <WorshipPlanHeader
        plan={plan}
        formattedDate={formattedDate}
        isLatest={isLatest}
        locale={locale}
        theme={theme}
      />

      <WorshipTimeline items={orderOfService} theme={theme} />
    </div>
  );
}

export default async function WorshipPlanPage({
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
  const t = await getTranslations({ locale: validLocale, namespace: 'worship' });

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-2xl px-4 py-5 sm:px-6 sm:py-8">
        <Suspense fallback={<WorshipPlanSkeleton label={t('loading')} />}>
          <WorshipPlanContent locale={validLocale} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

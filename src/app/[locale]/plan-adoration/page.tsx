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
import { Link, redirect } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { hasValidMemberOrAdminSession } from '@/lib/memberAccessServer';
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

  const [metaT, worshipT, hasAccess] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'metadata' }),
    getTranslations({ locale: validLocale, namespace: 'worship' }),
    hasValidMemberOrAdminSession(),
  ]);

  const plan = hasAccess ? await getWorshipPlan(requestedDate) : null;

  const defaultTitle = metaT('worshipPlanTitle');
  const defaultDescription = metaT('worshipPlanDescription');

  if (!plan) {
    return {
      title: defaultTitle,
      description: defaultDescription,
      robots: {
        index: false,
        follow: false,
      },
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
    : formatDressCodeSummary(
        plan.dressCode?.colors,
        validLocale === 'en' ? 'en' : 'fr',
      );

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
    robots: {
      index: false,
      follow: false,
    },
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
      className="space-y-6"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="h-10 w-60 animate-pulse rounded-sm bg-stone-200/70" />
      <div className="h-52 animate-pulse rounded-sm bg-stone-200/70" />
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-sm bg-stone-200/60" />
        <div className="h-20 animate-pulse rounded-sm bg-stone-200/60" />
        <div className="h-32 animate-pulse rounded-sm bg-stone-200/60" />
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
  const [t, resolvedSearchParams, hasAccess] = await Promise.all([
    getTranslations({ locale, namespace: 'worship' }),
    searchParams,
    hasValidMemberOrAdminSession(),
  ]);
  const rawDate = Array.isArray(resolvedSearchParams.date)
    ? resolvedSearchParams.date[0]
    : resolvedSearchParams.date;
  const requestedDate = isValidWorshipDate(rawDate) ? rawDate : undefined;

  if (!hasAccess) {
    const canonicalTarget = `${locale === 'en' ? '/en' : ''}/plan-adoration${
      requestedDate ? `?date=${encodeURIComponent(requestedDate)}` : ''
    }`;
    redirect({
      href: `/acces-membre?redirect=${encodeURIComponent(canonicalTarget)}`,
      locale,
    });
  }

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

        <section className="rounded-sm border border-stone-200 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-sm border border-stone-200 bg-[#FAF8F5] text-amber-700">
            {isSpecificDateMissing ? (
              <CalendarX2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Music2 className="h-5 w-5" aria-hidden="true" />
            )}
          </div>

          <h1 className="mt-5 font-serif text-2xl font-medium tracking-tight text-slate-950">
            {isSpecificDateMissing ? t('empty.notFoundTitle') : t('empty.title')}
          </h1>

          <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-600">
            {isSpecificDateMissing && requestedDate
              ? t('empty.notFoundDescription', {
                  date: formatWorshipDate(requestedDate, locale, 'long'),
                })
              : !isSanityConfigured
                ? t('empty.notConfigured')
                : t('empty.description')}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {isSpecificDateMissing && (
              <Link
                href="/plan-adoration"
                className="btn-brand-primary px-5 py-2.5 text-sm"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t('archives.viewLatest')}</span>
              </Link>
            )}

            <NextLink
              href="/studio"
              className="btn-brand-secondary px-5 py-2.5 text-sm"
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
    <div className="space-y-8">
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

      <WorshipTimeline
        items={orderOfService}
        holyCommunion={plan.holyCommunion}
        theme={theme}
      />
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
    <div className="min-h-full bg-[#FDFBF7]">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<WorshipPlanSkeleton label={t('loading')} />}>
          <WorshipPlanContent locale={validLocale} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

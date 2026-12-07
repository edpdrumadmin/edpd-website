import type { Metadata } from 'next';
import NextLink from 'next/link';
import { Suspense } from 'react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CalendarX2, Music2, RotateCcw } from 'lucide-react';
import { formatWorshipDate } from '@/components/worship/formatters';
import { ShareWorshipPlan } from '@/components/worship/ShareWorshipPlan';
import { SundayArchiveSelector } from '@/components/worship/SundayArchiveSelector';
import { WorshipPlanHeader } from '@/components/worship/WorshipPlanHeader';
import { WorshipTimeline } from '@/components/worship/WorshipTimeline';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { formatDressCodeSummary } from '@/lib/outfitColors';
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
      className="space-y-5"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="h-64 animate-pulse rounded-3xl bg-stone-200/80" />
      <div className="h-14 animate-pulse rounded-2xl bg-stone-200/70" />
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-2xl bg-stone-200/60" />
        <div className="h-24 animate-pulse rounded-2xl bg-stone-200/60" />
        <div className="h-40 animate-pulse rounded-2xl bg-stone-200/60" />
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
      <div className="space-y-5">
        {archives.length > 0 && (
          <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs">
            <SundayArchiveSelector
              archives={archives}
              currentDate={requestedDate}
              isViewingArchive={Boolean(requestedDate)}
              locale={locale}
            />
          </div>
        )}

        <section className="rounded-3xl border border-stone-200/90 bg-white px-6 py-12 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/80">
            {isSpecificDateMissing ? (
              <CalendarX2 className="h-7 w-7" aria-hidden="true" />
            ) : (
              <Music2 className="h-7 w-7" aria-hidden="true" />
            )}
          </div>

          <h1 className="mt-4 text-xl font-bold text-slate-900">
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
                className="inline-flex items-center gap-2 rounded-xl bg-[#0f2544] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16345e]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t('archives.viewLatest')}</span>
              </Link>
            )}

            <NextLink
              href="/studio"
              className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-stone-100"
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
  const displayTitle =
    plan.title?.trim() || `${t('defaultTitle')} — ${formattedDate}`;
  const orderOfService = plan.orderOfService ?? [];
  const dressCodePrimary = plan.dressCode?.isFreeChoice
    ? t('dressCodeFreeChoice')
    : formatDressCodeSummary(plan.dressCode?.colors, locale);
  const dressCodeSummary = dressCodePrimary
    ? [dressCodePrimary, plan.dressCode?.variantNote?.trim()]
        .filter(Boolean)
        .join(' — ')
    : '';

  return (
    <div className="space-y-6">
      <WorshipPlanHeader
        plan={plan}
        formattedDate={formattedDate}
        isLatest={isLatest}
        locale={locale}
      />

      <section
        aria-label={t('share.title')}
        className="flex flex-col gap-3 rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-4"
      >
        <SundayArchiveSelector
          archives={archives}
          currentDate={plan.date}
          isViewingArchive={!isLatest}
          locale={locale}
        />

        <ShareWorshipPlan
          planTitle={displayTitle}
          formattedDate={formattedDate}
          leader={plan.leader}
          adorationKey={plan.adorationKey}
          kompaKey={plan.kompaKey}
          dressCodeSummary={dressCodeSummary || null}
          dateSlug={plan.slug || plan.date}
          locale={locale}
        />
      </section>

      <WorshipTimeline items={orderOfService} />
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
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<WorshipPlanSkeleton label={t('loading')} />}>
        <WorshipPlanContent locale={validLocale} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

import NextLink from 'next/link';
import { Suspense } from 'react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, Calendar, Globe, Music2, Sparkles } from 'lucide-react';
import { formatWorshipDate } from '@/components/worship/formatters';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { getLatestWorshipPlan } from '@/sanity/lib/queries';

async function LatestWorshipPreview({ locale }: { locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: 'home' });
  const latestPlan = await getLatestWorshipPlan();

  if (!latestPlan) {
    return null;
  }

  const formattedDate = formatWorshipDate(latestPlan.date, locale, 'long');

  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3.5">
      <div className="space-y-0.5">
        <p className="text-[11px] font-bold tracking-wider text-amber-800 uppercase">
          {t('worshipCardLatest')}
        </p>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          <Calendar className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
          <span>{latestPlan.title || formattedDate}</span>
        </p>
      </div>
      <Link
        href="/plan-adoration"
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2544] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#16345e]"
      >
        <span>{t('worshipCardOpen')}</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);
  const t = await getTranslations({ locale: validLocale, namespace: 'home' });

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f2544] via-[#153159] to-[#1e4376] px-6 py-9 text-white shadow-sm sm:px-9 sm:py-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-amber-200">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('badge')}</span>
        </span>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {t('title')}
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-200">
          {t('subtitle')}
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/plan-adoration"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-300 px-5 py-3 text-sm font-bold text-[#0f2544] shadow-xs transition hover:bg-amber-200"
          >
            <Music2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('primaryCta')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <NextLink
            href="/studio"
            className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/18"
          >
            {t('secondaryCta')}
          </NextLink>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <article className="flex flex-col justify-between rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs sm:col-span-2">
          <div>
            <p className="text-xs font-bold tracking-wider text-amber-700 uppercase">
              {t('worshipCardLabel')}
            </p>
            <h2 className="mt-1.5 text-xl font-bold text-slate-900">
              {t('worshipCardTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {t('worshipCardDescription')}
            </p>
          </div>

          <Suspense fallback={null}>
            <LatestWorshipPreview locale={validLocale} />
          </Suspense>
        </article>

        <article className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs sm:col-span-2">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/80">
              <Globe className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {t('bilingualTitle')}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {t('bilingualDescription')}
              </p>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}

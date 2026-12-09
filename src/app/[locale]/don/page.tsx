import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  HeartHandshake,
  Landmark,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { routing, type AppLocale } from '@/i18n/routing';
import { getDonationPage } from '@/sanity/lib/donationPageQueries';

const DEFAULT_INTERAC_EMAIL = 'edpd.direction@gmail.com';
const DEFAULT_BUILDING_MEMO = 'Projet Local';

const PROVIDER_LABELS: Record<string, string> = {
  zeffy: 'Zeffy',
  stripe: 'Stripe',
  tithely: 'Tithe.ly',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  const [metaT, pageData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'metadata' }),
    getDonationPage(validLocale),
  ]);

  const title = pageData?.title?.trim()
    ? `${pageData.title.trim()} | EDPD`
    : metaT('donationTitle');
  const description =
    pageData?.subtitle?.trim() || metaT('donationDescription');

  return {
    title,
    description,
    alternates: {
      languages: {
        'fr-CA': '/don',
        'en-CA': '/en/don',
      },
    },
    openGraph: {
      type: 'website',
      locale: validLocale === 'en' ? 'en_CA' : 'fr_CA',
      siteName: 'EDPD',
      title,
      description,
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
}

function formatCad(amount: number, locale: AppLocale): string {
  return new Intl.NumberFormat(locale === 'en' ? 'en-CA' : 'fr-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function DonationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);

  const [t, pageData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'donation' }),
    getDonationPage(validLocale),
  ]);

  const title = pageData?.title?.trim() || t('defaultTitle');
  const subtitle = pageData?.subtitle?.trim() || t('defaultSubtitle');
  const bibleVerse = pageData?.bibleVerse?.trim() || t('defaultBibleVerse');

  const interacEnabled = pageData?.interacEnabled ?? true;
  const interacEmail =
    pageData?.interacEmail?.trim() || DEFAULT_INTERAC_EMAIL;
  const interacInstructions =
    pageData?.interacInstructions?.trim() || t('defaultInteracInstructions');

  const buildingProjectEnabled = pageData?.buildingProjectEnabled ?? true;
  const buildingTitle =
    pageData?.buildingProjectTitle?.trim() || t('defaultBuildingTitle');
  const buildingDescription =
    pageData?.buildingProjectDescription?.trim() ||
    t('defaultBuildingDescription');
  const buildingMemo =
    pageData?.buildingInteracMemo?.trim() || DEFAULT_BUILDING_MEMO;

  const goalAmount =
    typeof pageData?.buildingGoalAmount === 'number' &&
    pageData.buildingGoalAmount > 0
      ? pageData.buildingGoalAmount
      : null;
  const raisedAmount =
    typeof pageData?.buildingRaisedAmount === 'number' &&
    pageData.buildingRaisedAmount >= 0
      ? pageData.buildingRaisedAmount
      : 0;
  const showBuildingProgress = Boolean(
    pageData?.showBuildingProgress && goalAmount !== null,
  );
  const progressPercent =
    goalAmount !== null
      ? Math.min(100, Math.round((raisedAmount / goalAmount) * 100))
      : 0;

  const cardUrl = pageData?.cardDonationUrl?.trim() || null;
  const cardDonationActive = Boolean(pageData?.cardDonationEnabled && cardUrl);
  const cardProviderLabel = pageData?.cardDonationProvider
    ? PROVIDER_LABELS[pageData.cardDonationProvider] ?? null
    : null;

  const taxReceiptNote =
    pageData?.taxReceiptNote?.trim() || t('defaultTaxReceiptNote');

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      {/* Sober Editorial Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#3730A3] py-16 text-white lg:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#DC2626]/12 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-xs font-bold tracking-[0.24em] text-amber-300 uppercase">
              {t('eyebrow')}
            </p>

            <h1 className="mt-4 text-4xl leading-[1.05] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {title}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-indigo-100/90 sm:text-lg">
              {subtitle}
            </p>

            {bibleVerse && (
              <blockquote className="mt-8 border-l-2 border-amber-300/70 pl-4 text-sm leading-relaxed text-amber-100/95 italic sm:text-base">
                {bibleVerse}
              </blockquote>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-14 sm:px-6 lg:space-y-20 lg:py-20">
        {/* Highlighted Section: Church Building Project (#projet-local) */}
        {buildingProjectEnabled && (
          <section
            id="projet-local"
            aria-labelledby="building-project-heading"
            className="scroll-mt-24 overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/75 via-white to-indigo-50/40 p-6 shadow-xs sm:p-8 lg:p-10"
          >
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Left: Vision & Optional Campaign Progress */}
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-100/70 px-3 py-1 text-[11px] font-bold tracking-[0.16em] text-amber-950 uppercase">
                  <Building2 className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  <span>{t('buildingEyebrow')}</span>
                </span>

                <h2
                  id="building-project-heading"
                  className="mt-4 text-2xl leading-tight font-extrabold tracking-tight text-slate-950 sm:text-3xl lg:text-4xl"
                >
                  {buildingTitle}
                </h2>

                <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-slate-700 sm:text-base">
                  {buildingDescription}
                </p>

                {showBuildingProgress && goalAmount !== null && (
                  <div className="mt-6 rounded-2xl border border-amber-200/80 bg-white/90 p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-xs font-bold tracking-[0.16em] text-slate-500 uppercase">
                        {t('buildingProgressLabel')}
                      </p>
                      <span className="text-sm font-extrabold text-[#312E81]">
                        {progressPercent}%
                      </span>
                    </div>

                    <div
                      className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-200/80"
                      role="progressbar"
                      aria-valuenow={progressPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#312E81] via-[#4338CA] to-[#D97706] transition-all duration-500"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>

                    <p className="mt-2.5 text-sm font-semibold text-slate-700">
                      {t('buildingRaisedOf', {
                        raised: formatCad(raisedAmount, validLocale),
                        goal: formatCad(goalAmount, validLocale),
                      })}
                    </p>
                  </div>
                )}
              </div>

              {/* Right: Quick Interac Contribution Box for Projet Local */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#312E81]">
                    <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-extrabold tracking-tight text-slate-950">
                    {t('buildingHowToTitle')}
                  </h3>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {t('buildingHowToSubtitle')}
                </p>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                        {t('buildingEmailLabel')}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-sm font-bold text-slate-950">
                        {interacEmail}
                      </p>
                    </div>
                    <CopyValueButton value={interacEmail} variant="light" />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/60 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-[0.16em] text-amber-800 uppercase">
                        {t('buildingMemoLabel')}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-sm font-extrabold text-amber-950">
                        {buildingMemo}
                      </p>
                    </div>
                    <CopyValueButton value={buildingMemo} variant="light" />
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 2-Column Giving Methods Grid */}
        <section aria-labelledby="giving-methods-heading">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-bold tracking-[0.22em] text-[#312E81] uppercase">
              {t('methodsEyebrow')}
            </p>
            <h2
              id="giving-methods-heading"
              className="mt-2.5 text-3xl leading-tight font-extrabold tracking-tight text-slate-950 sm:text-4xl"
            >
              {t('methodsTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Card 1: Interac e-Transfer (Active) */}
            {interacEnabled && (
              <article className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-xs font-bold text-[#312E81]">
                      <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('interacBadge')}</span>
                    </span>

                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      <span>{t('interacActiveBadge')}</span>
                    </span>
                  </div>

                  <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-950">
                    {t('interacTitle')}
                  </h3>

                  {/* Copyable Interac Email */}
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 px-4 py-3.5">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-[0.16em] text-[#312E81] uppercase">
                        {t('interacEmailLabel')}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-base font-extrabold text-slate-950">
                        {interacEmail}
                      </p>
                    </div>
                    <CopyValueButton value={interacEmail} variant="light" />
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-600">
                    {interacInstructions}
                  </p>

                  {/* 3 Simple Steps */}
                  <div className="mt-6 border-t border-slate-200/80 pt-5">
                    <p className="text-xs font-bold tracking-[0.14em] text-slate-500 uppercase">
                      {t('interacStepsTitle')}
                    </p>
                    <ol className="mt-3.5 space-y-3 text-sm leading-relaxed text-slate-700">
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#312E81] text-xs font-bold text-white">
                          1
                        </span>
                        <span>{t('interacStep1')}</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#312E81] text-xs font-bold text-white">
                          2
                        </span>
                        <span>{t('interacStep2', { email: interacEmail })}</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#312E81] text-xs font-bold text-white">
                          3
                        </span>
                        <span>{t('interacStep3')}</span>
                      </li>
                    </ol>
                  </div>
                </div>
              </article>
            )}

            {/* Card 2: Credit Card / Online Giving (Future-ready via Sanity) */}
            <article
              className={`flex flex-col justify-between rounded-3xl border p-6 sm:p-8 ${
                cardDonationActive
                  ? 'border-slate-200/80 bg-white shadow-xs'
                  : 'border-dashed border-slate-300/90 bg-slate-50/70'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                      cardDonationActive
                        ? 'border border-indigo-200/80 bg-indigo-50 text-[#312E81]'
                        : 'border border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {cardDonationActive
                        ? t('cardAvailableBadge')
                        : t('cardComingSoonBadge')}
                    </span>
                  </span>

                  {!cardDonationActive && (
                    <Sparkles
                      className="h-4 w-4 text-amber-500"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-950">
                  {t('cardTitle')}
                </h3>

                {cardDonationActive && cardUrl ? (
                  <>
                    <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                      {t('cardActiveDescription')}
                    </p>

                    <div className="mt-7">
                      <a
                        href={cardUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-brand-primary group w-full sm:w-auto"
                      >
                        <CreditCard
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{t('cardCta')}</span>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </a>
                    </div>

                    {cardProviderLabel && (
                      <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <ShieldCheck
                          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                        <span>
                          {t('cardProviderNote', {
                            provider: cardProviderLabel,
                          })}
                        </span>
                      </p>
                    )}
                  </>
                ) : (
                  <div className="mt-4 space-y-3">
                    <p className="text-sm font-semibold text-slate-800 sm:text-base">
                      {t('cardComingSoonText')}
                    </p>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {t('cardComingSoonSubtext')}
                    </p>
                  </div>
                )}
              </div>
            </article>
          </div>
        </section>

        {/* Official Tax Receipts Block */}
        <section
          aria-labelledby="tax-receipt-heading"
          className="border-t border-slate-200/80 pt-10"
        >
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-start sm:gap-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#312E81]">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="max-w-3xl">
              <h2
                id="tax-receipt-heading"
                className="text-lg font-extrabold tracking-tight text-slate-950"
              >
                {t('taxReceiptTitle')}
              </h2>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-slate-600 sm:text-[15px]">
                {taxReceiptNote}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

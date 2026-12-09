import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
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

  const headingTitle = pageData?.title?.trim() || t('compactTitle');
  const bibleVerse = pageData?.bibleVerse?.trim() || t('defaultBibleVerse');

  const interacEnabled = pageData?.interacEnabled ?? true;
  const interacEmail =
    pageData?.interacEmail?.trim() || DEFAULT_INTERAC_EMAIL;
  const customInteracInstructions =
    pageData?.interacInstructions?.trim() || null;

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
    pageData?.taxReceiptNote?.trim() || t('taxReceiptCompactNote');

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:pb-24">
        {/* Compact Above-the-Fold Header */}
        <header className="pt-6 pb-4 sm:pt-10 sm:pb-6">
          <p className="text-[11px] font-bold tracking-[0.22em] text-[#312E81] uppercase">
            {t('eyebrow')}
          </p>
          <h1 className="mt-1.5 text-2xl leading-tight font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            {headingTitle}
          </h1>
          {bibleVerse && (
            <p className="mt-2 border-l-2 border-[#D97706]/70 pl-3 text-xs leading-relaxed text-slate-600 italic sm:text-sm">
              {bibleVerse}
            </p>
          )}
        </header>

        <div className="space-y-6 sm:space-y-8">
          {/* 1. Primary Priority Card (Above the Fold): Interac e-Transfer + Tax Receipt */}
          {interacEnabled && (
            <section
              aria-labelledby="interac-giving-heading"
              className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7"
            >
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

              <h2
                id="interac-giving-heading"
                className="sr-only"
              >
                {t('interacTitle')}
              </h2>

              {/* Highlighted Copyable Interac Email Box */}
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold tracking-[0.16em] text-[#312E81] uppercase">
                    {t('interacEmailLabel')}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-base font-extrabold text-slate-950 sm:text-lg">
                    {interacEmail}
                  </p>
                </div>
                <CopyValueButton
                  value={interacEmail}
                  variant="light"
                  showCopiedLabel
                />
              </div>

              {/* Integrated Official Tax Receipt Note */}
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/50 px-3.5 py-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
                <FileCheck2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <p className="whitespace-pre-line">{taxReceiptNote}</p>
              </div>

              {/* Compact Collapsible 3-Step Accordion (closed by default to save mobile height) */}
              <details className="group mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/70">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-bold text-slate-800 select-none sm:text-sm [&::-webkit-details-marker]:hidden">
                  <span>{t('showStepsToggle')}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>

                <div className="space-y-3 border-t border-slate-200/80 px-4 py-3.5 text-sm leading-relaxed text-slate-700">
                  {customInteracInstructions && (
                    <p className="text-xs text-slate-600 sm:text-sm">
                      {customInteracInstructions}
                    </p>
                  )}

                  <ol className="space-y-2.5 text-xs leading-relaxed sm:text-sm">
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#312E81] text-[11px] font-bold text-white">
                        1
                      </span>
                      <span>{t('interacStep1')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#312E81] text-[11px] font-bold text-white">
                        2
                      </span>
                      <span>
                        {t('interacStep2', { email: interacEmail })}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#312E81] text-[11px] font-bold text-white">
                        3
                      </span>
                      <span>{t('interacStep3')}</span>
                    </li>
                  </ol>
                </div>
              </details>
            </section>
          )}

          {/* 2. Highlighted Section: Church Building Project (#projet-local) */}
          {buildingProjectEnabled && (
            <section
              id="projet-local"
              aria-labelledby="building-project-heading"
              className="scroll-mt-24 overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/75 via-white to-indigo-50/40 p-5 shadow-xs sm:p-7"
            >
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
                {/* Left: Vision & Optional Progress Bar */}
                <div className="lg:col-span-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-100/70 px-3 py-1 text-[11px] font-bold tracking-[0.16em] text-amber-950 uppercase">
                    <Building2
                      className="h-3.5 w-3.5 text-[#D97706]"
                      aria-hidden="true"
                    />
                    <span>{t('buildingEyebrow')}</span>
                  </span>

                  <h2
                    id="building-project-heading"
                    className="mt-3 text-xl leading-tight font-extrabold tracking-tight text-slate-950 sm:text-2xl"
                  >
                    {buildingTitle}
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-700">
                    {buildingDescription}
                  </p>

                  {showBuildingProgress && goalAmount !== null && (
                    <div className="mt-5 rounded-2xl border border-amber-200/80 bg-white/90 p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-[11px] font-bold tracking-[0.14em] text-slate-500 uppercase">
                          {t('buildingProgressLabel')}
                        </p>
                        <span className="text-sm font-extrabold text-[#312E81]">
                          {progressPercent}%
                        </span>
                      </div>

                      <div
                        className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80"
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

                      <p className="mt-2 text-xs font-semibold text-slate-700 sm:text-sm">
                        {t('buildingRaisedOf', {
                          raised: formatCad(raisedAmount, validLocale),
                          goal: formatCad(goalAmount, validLocale),
                        })}
                      </p>
                    </div>
                  )}
                </div>

                {/* Right: Quick Projet Local Interac Box */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5 lg:col-span-5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#312E81]">
                      <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="text-sm font-extrabold tracking-tight text-slate-950 sm:text-base">
                      {t('buildingHowToTitle')}
                    </h3>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {t('buildingHowToSubtitle')}
                  </p>

                  <div className="mt-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                          {t('buildingEmailLabel')}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-xs font-bold text-slate-950 sm:text-sm">
                          {interacEmail}
                        </p>
                      </div>
                      <CopyValueButton
                        value={interacEmail}
                        variant="light"
                        showCopiedLabel
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold tracking-[0.16em] text-amber-800 uppercase">
                          {t('buildingMemoLabel')}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-xs font-extrabold text-amber-950 sm:text-sm">
                          {buildingMemo}
                        </p>
                      </div>
                      <CopyValueButton
                        value={buildingMemo}
                        variant="light"
                        showCopiedLabel
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 3. Credit Card / Online Giving Card (Future-ready via Sanity) */}
          <section
            aria-labelledby="card-giving-heading"
            className={`rounded-3xl border p-5 sm:p-7 ${
              cardDonationActive
                ? 'border-slate-200/80 bg-white shadow-xs'
                : 'border-dashed border-slate-300/90 bg-slate-50/70'
            }`}
          >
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

            <h2
              id="card-giving-heading"
              className="mt-4 text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl"
            >
              {t('cardTitle')}
            </h2>

            {cardDonationActive && cardUrl ? (
              <>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {t('cardActiveDescription')}
                </p>

                <div className="mt-5">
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
                  <p className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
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
              <div className="mt-2.5 space-y-1.5">
                <p className="text-sm font-semibold text-slate-800">
                  {t('cardComingSoonText')}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {t('cardComingSoonSubtext')}
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

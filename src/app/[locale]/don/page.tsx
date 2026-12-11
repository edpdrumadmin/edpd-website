import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  CreditCard,
  FileCheck2,
  ShieldCheck,
} from 'lucide-react';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { routing, type AppLocale } from '@/i18n/routing';
import { getDonationPage } from '@/sanity/lib/donationPageQueries';

const DEFAULT_INTERAC_EMAIL = 'edpd.direction@gmail.com';
const DEFAULT_LOCAL_PROJECT_PAYPAL_URL =
  'https://www.paypal.com/donate?campaign_id=TTD8QFECAGJRN';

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

  const localProjectEnabled =
    pageData?.localProjectEnabled ?? pageData?.buildingProjectEnabled ?? true;
  const localProjectTitle =
    pageData?.localProjectTitle?.trim() ||
    pageData?.buildingProjectTitle?.trim() ||
    t('defaultBuildingTitle');
  const localProjectDescription =
    pageData?.localProjectDescription?.trim() ||
    pageData?.buildingProjectDescription?.trim() ||
    t('defaultBuildingDescription');
  const localProjectPaypalUrl =
    pageData?.localProjectPaypalUrl?.trim() || DEFAULT_LOCAL_PROJECT_PAYPAL_URL;
  const localProjectPaypalLabel =
    pageData?.localProjectPaypalLabel?.trim() ||
    t('defaultLocalProjectPaypalLabel');
  const localProjectInteracMemo =
    pageData?.localProjectInteracMemo?.trim() ||
    pageData?.buildingInteracMemo?.trim() ||
    t('defaultLocalProjectInteracMemo');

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
    <div className="min-h-full bg-[#FAF8F5]">
      <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:pb-24">
        {/* Compact Above-the-Fold Editorial Header */}
        <header className="pt-6 pb-4 sm:pt-10 sm:pb-6">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
            <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
              {t('eyebrow')}
            </p>
          </div>
          <h1 className="mt-2 font-serif text-3xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-4xl">
            {headingTitle}
          </h1>
          {bibleVerse && (
            <p className="mt-2 border-l border-amber-700/50 pl-3 text-xs leading-relaxed text-slate-600 italic sm:text-sm">
              {bibleVerse}
            </p>
          )}
        </header>

        <div className="space-y-8 sm:space-y-10">
          {/* 1. Primary Priority Section (Above the Fold): Regular Tithes & Offerings via Interac */}
          {interacEnabled && (
            <section
              aria-labelledby="interac-giving-heading"
              className="rounded-sm border border-stone-200 bg-white p-5 sm:p-8"
            >
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium tracking-[0.2em] uppercase">
                <span className="text-[#1E1B4B]">
                  {t('interacRegularEyebrow')}
                </span>
                <span className="text-stone-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-amber-700">{t('interacBadge')}</span>
              </div>

              <h2 id="interac-giving-heading" className="sr-only">
                {t('interacTitle')}
              </h2>

              {/* Highlighted Copyable Interac Email Box */}
              <div className="mt-4 flex items-center justify-between gap-3 rounded-sm border border-stone-300 bg-[#FAF8F5] px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-medium tracking-[0.18em] text-slate-500 uppercase">
                    {t('interacEmailLabel')}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-base font-bold text-slate-950 sm:text-lg">
                    {interacEmail}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t('interacSuggestedMemos')}
                  </p>
                </div>
                <CopyValueButton
                  value={interacEmail}
                  variant="light"
                  showCopiedLabel
                />
              </div>

              {/* Integrated Official Tax Receipt Note */}
              <div className="mt-4 flex items-start gap-2.5 border-l-2 border-amber-700/50 bg-[#FDFBF7] px-4 py-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
                <FileCheck2
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <p className="whitespace-pre-line">{taxReceiptNote}</p>
              </div>

              {/* Compact Collapsible 3-Step Accordion (closed by default on mobile) */}
              <details className="group mt-4 rounded-sm border border-stone-200 bg-[#FAF8F5]/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-medium tracking-wide text-slate-800 select-none sm:text-sm [&::-webkit-details-marker]:hidden">
                  <span>{t('showStepsToggle')}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>

                <div className="space-y-3 border-t border-stone-200 bg-white px-4 py-4 text-sm leading-relaxed text-slate-700">
                  {customInteracInstructions && (
                    <p className="text-xs text-slate-600 sm:text-sm">
                      {customInteracInstructions}
                    </p>
                  )}

                  <ol className="space-y-2.5 text-xs leading-relaxed sm:text-sm">
                    <li className="flex items-start gap-3">
                      <span className="font-serif text-sm font-semibold text-amber-700">
                        01.
                      </span>
                      <span>{t('interacStep1')}</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="font-serif text-sm font-semibold text-amber-700">
                        02.
                      </span>
                      <span>
                        {t('interacStep2', { email: interacEmail })}
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="font-serif text-sm font-semibold text-amber-700">
                        03.
                      </span>
                      <span>{t('interacStep3')}</span>
                    </li>
                  </ol>
                </div>
              </details>
            </section>
          )}

          {/* 2. Distinguished Dedicated Section: Future Church Building Project (#projet-local) */}
          {localProjectEnabled && (
            <section
              id="projet-local"
              aria-labelledby="building-project-heading"
              className="scroll-mt-24 rounded-sm border border-[#1E1B4B] bg-[#14122E] p-6 text-white sm:p-9"
            >
              {/* Vision Header */}
              <div className="max-w-2xl">
                <div className="flex items-center gap-3">
                  <span
                    className="h-px w-8 bg-amber-300/70"
                    aria-hidden="true"
                  />
                  <p className="text-[11px] font-medium tracking-[0.2em] text-amber-300 uppercase">
                    {t('buildingEyebrow')}
                  </p>
                </div>

                <h2
                  id="building-project-heading"
                  className="mt-3 font-serif text-2xl leading-tight font-semibold tracking-tight text-white sm:text-3xl"
                >
                  {localProjectTitle}
                </h2>

                <p className="mt-3.5 text-sm leading-relaxed font-light whitespace-pre-line text-slate-200/90 sm:text-[15px]">
                  {localProjectDescription}
                </p>
              </div>

              {/* Optional Financial Progress Bar */}
              {showBuildingProgress && goalAmount !== null && (
                <div className="mt-6 border-t border-white/15 pt-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[11px] font-medium tracking-[0.18em] text-slate-300 uppercase">
                      {t('buildingProgressLabel')}
                    </p>
                    <span className="font-serif text-base font-semibold text-amber-300">
                      {progressPercent}%
                    </span>
                  </div>

                  <div
                    className="mt-2.5 h-1.5 w-full overflow-hidden rounded-sm bg-white/15"
                    role="progressbar"
                    aria-valuenow={progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full bg-amber-300 transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <p className="mt-2.5 text-xs font-medium text-slate-200 sm:text-sm">
                    {t('buildingRaisedOf', {
                      raised: formatCad(raisedAmount, validLocale),
                      goal: formatCad(goalAmount, validLocale),
                    })}
                  </p>
                </div>
              )}

              {/* Two Ways to Contribute Side-by-Side (PayPal Online + Interac Fee-Free) */}
              <div className="mt-7 grid grid-cols-1 gap-5 border-t border-white/15 pt-7 md:grid-cols-2">
                {/* Option 1: Online via PayPal Campaign */}
                <div className="flex flex-col justify-between gap-5 rounded-sm border border-white/15 bg-white/[0.04] p-5">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.18em] text-amber-300 uppercase">
                      {t('localProjectOnlineEyebrow')}
                    </p>
                    <h3 className="mt-2 font-serif text-lg font-medium tracking-tight text-white">
                      {t('localProjectOnlineTitle')}
                    </h3>
                  </div>

                  <div className="space-y-3">
                    <a
                      href={localProjectPaypalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex w-full items-center justify-center gap-2 rounded-sm border border-white bg-white px-5 py-3 text-sm font-semibold text-[#14122E] transition-colors duration-200 hover:bg-stone-100"
                    >
                      <span>{localProjectPaypalLabel}</span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </a>

                    <p className="flex items-center gap-1.5 text-xs text-slate-300">
                      <ShieldCheck
                        className="h-3.5 w-3.5 shrink-0 text-amber-300"
                        aria-hidden="true"
                      />
                      <span>{t('localProjectOnlineSecurityNote')}</span>
                    </p>
                  </div>
                </div>

                {/* Option 2: Fee-Free Interac e-Transfer */}
                <div className="flex flex-col justify-between gap-4 rounded-sm border border-white/15 bg-white/[0.04] p-5">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.18em] text-amber-300 uppercase">
                      {t('localProjectInteracEyebrow')}
                    </p>
                    <h3 className="mt-2 font-serif text-lg font-medium tracking-tight text-white">
                      {t('localProjectInteracTitle')}
                    </h3>
                  </div>

                  <div className="divide-y divide-white/10 border-t border-white/10">
                    <div className="flex items-center justify-between gap-2 py-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium tracking-[0.18em] text-slate-400 uppercase">
                          {t('buildingEmailLabel')}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-xs font-bold text-white sm:text-sm">
                          {interacEmail}
                        </p>
                      </div>
                      <CopyValueButton
                        value={interacEmail}
                        variant="dark"
                        showCopiedLabel
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium tracking-[0.18em] text-amber-300 uppercase">
                          {t('buildingMemoLabel')}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-xs font-bold text-white sm:text-sm">
                          {localProjectInteracMemo}
                        </p>
                      </div>
                      <CopyValueButton
                        value={localProjectInteracMemo}
                        variant="dark"
                        showCopiedLabel
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 3. General Credit Card / Online Giving Section (Future-ready via Sanity) */}
          <section
            aria-labelledby="card-giving-heading"
            className={`rounded-sm border p-5 sm:p-8 ${
              cardDonationActive
                ? 'border-stone-200 bg-white'
                : 'border-dashed border-stone-300 bg-white/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-stone-400" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
                {cardDonationActive
                  ? t('cardAvailableBadge')
                  : t('cardComingSoonBadge')}
              </p>
            </div>

            <h2
              id="card-giving-heading"
              className="mt-3 font-serif text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl"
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
                      className="h-3.5 w-3.5 shrink-0 text-emerald-700"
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
                <p className="text-sm font-medium text-slate-800">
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

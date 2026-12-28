import { Suspense } from 'react';
import type { Metadata } from 'next';
import NextLink from 'next/link';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  FileText,
  Sparkles,
  User,
} from 'lucide-react';
import { ProgramArchiveSelector } from '@/components/program/ProgramArchiveSelector';
import { formatProgramDateLong } from '@/components/program/programDates';
import { ProgramPdfButton } from '@/components/program/ProgramPdfButton';
import { Link, redirect } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { hasValidMemberOrAdminSession } from '@/lib/memberAccessServer';
import {
  getLatestSundayProgram,
  getRecentSundayPrograms,
  getSundayProgramByDate,
} from '@/sanity/lib/sundayProgramQueries';
import type { ProgramScheduleItem } from '@/sanity/lib/types';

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
    title: metaT('programTitle'),
    description: metaT('programDescription'),
    robots: {
      index: false,
      follow: false,
    },
  };
}

function ScheduleList({
  items,
  accent,
}: {
  items: ProgramScheduleItem[];
  accent: 'indigo' | 'communion';
}) {
  const timeColor =
    accent === 'communion' ? 'text-rose-800' : 'text-amber-800';

  return (
    <ol className="divide-y divide-stone-200/80">
      {items.map((item, idx) => (
        <li
          key={item._key || `${item.role}-${idx}`}
          className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-6"
        >
          <span
            className={`w-28 shrink-0 font-mono text-xs font-medium tracking-wide ${
              item.timeRange?.trim() ? timeColor : 'text-stone-400'
            }`}
          >
            {item.timeRange?.trim() || '—'}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h3 className="font-serif text-base font-medium tracking-tight text-slate-950 sm:text-lg">
                {item.role}
              </h3>
              {item.person?.trim() && (
                <>
                  <span className="text-stone-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-sm font-medium text-slate-700 sm:text-[15px]">
                    {item.person.trim()}
                  </span>
                </>
              )}
            </div>

            {item.notes?.trim() && (
              <p className="mt-1 text-sm leading-relaxed text-slate-600 italic">
                {item.notes.trim()}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

async function SundayProgramContent({
  locale,
  searchParamsPromise,
}: {
  locale: AppLocale;
  searchParamsPromise: Promise<{ date?: string | string[] }>;
}) {
  const [t, searchParams, hasAccess] = await Promise.all([
    getTranslations({ locale, namespace: 'program' }),
    searchParamsPromise,
    hasValidMemberOrAdminSession(),
  ]);

  const rawDate = Array.isArray(searchParams.date)
    ? searchParams.date[0]
    : searchParams.date;
  const requestedDate =
    rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null;

  if (!hasAccess) {
    const canonicalTarget = `${locale === 'en' ? '/en' : ''}/programme${
      requestedDate ? `?date=${encodeURIComponent(requestedDate)}` : ''
    }`;
    redirect({
      href: `/acces-membre?redirect=${encodeURIComponent(canonicalTarget)}`,
      locale,
    });
  }

  const [recentPrograms, latestProgram] = await Promise.all([
    getRecentSundayPrograms(5),
    getLatestSundayProgram(),
  ]);

  const program =
    requestedDate && requestedDate !== latestProgram?.serviceDate
      ? (await getSundayProgramByDate(requestedDate)) || latestProgram
      : latestProgram;

  if (!program) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-sm border border-stone-200 bg-white text-amber-700">
          <CalendarCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-serif text-2xl font-medium tracking-tight text-slate-950 sm:text-3xl">
          {t('emptyTitle')}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {t('emptyDescription')}
        </p>
        <div className="mt-7">
          <NextLink href="/studio" className="btn-brand-primary px-5 py-2.5 text-sm">
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>{t('openStudio')}</span>
          </NextLink>
        </div>
      </div>
    );
  }

  const latestDate = latestProgram?.serviceDate || program.serviceDate;
  const isArchiveView = program.serviceDate !== latestDate;
  const formattedDate = formatProgramDateLong(program.serviceDate, locale);

  const serviceItems = (program.serviceSchedule ?? []).filter((item) =>
    Boolean(item?.role?.trim()),
  );
  const communionItems = program.includeCommunion
    ? (program.communionSchedule ?? []).filter((item) =>
        Boolean(item?.role?.trim()),
      )
    : [];

  const hasMeta = Boolean(
    program.yearTheme?.trim() ||
      program.subject?.trim() ||
      program.readingText?.trim() ||
      program.baseText?.trim() ||
      program.preacher?.trim(),
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 print:max-w-none print:px-0 print:py-0">
      {/* Top Action Bar (PDF Download, Print & Recent Archives) */}
      <div className="mb-8 flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <ProgramPdfButton program={program} />

        <div className="flex flex-wrap items-center gap-4">
          {isArchiveView && (
            <Link
              href="/programme"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] text-[#312E81] uppercase transition hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('viewLatest')}</span>
            </Link>
          )}

          <ProgramArchiveSelector
            programs={recentPrograms}
            currentDate={program.serviceDate}
            latestDate={latestDate}
          />
        </div>
      </div>

      {/* Official Classic Liturgical Bulletin Sheet */}
      <article className="rounded-sm border border-stone-200 border-t-2 border-t-[#312E81] bg-white print:rounded-none print:border-0">
        {/* Editorial Header */}
        <header className="border-b border-stone-200 px-6 py-9 text-center sm:px-12 sm:py-12 print:px-0 print:py-4">
          <p className="text-[11px] font-medium tracking-[0.24em] text-amber-700 uppercase print:text-slate-700">
            {t('eyebrow')}
          </p>
          <p className="mt-2 text-xs font-semibold tracking-[0.16em] text-slate-600 uppercase sm:text-sm print:text-slate-950">
            {t('churchHeader')}
          </p>
          <div
            className="mx-auto my-4 h-px w-16 bg-amber-700/50 print:bg-slate-400"
            aria-hidden="true"
          />
          <h1 className="font-serif text-3xl leading-tight font-medium tracking-tight text-slate-950 sm:text-4xl print:text-2xl">
            {formattedDate}
          </h1>
        </header>

        {/* Editorial Metadata Band */}
        {hasMeta && (
          <section
            aria-label={t('eyebrow')}
            className="border-b border-stone-200 bg-[#FAF8F5] px-6 py-6 sm:px-12 sm:py-8 print:bg-white print:px-0"
          >
            {program.yearTheme?.trim() && (
              <div className="border-b border-stone-200/90 pb-5">
                <p className="text-[11px] font-medium tracking-[0.2em] text-amber-800 uppercase">
                  {t('yearTheme')}
                </p>
                <p className="mt-1.5 font-serif text-base leading-relaxed text-slate-950 italic sm:text-lg">
                  {program.yearTheme.trim()}
                </p>
              </div>
            )}

            <dl
              className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${
                program.yearTheme?.trim() ? 'pt-5' : ''
              }`}
            >
              {program.subject?.trim() && (
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
                    {t('subject')}
                  </dt>
                  <dd className="mt-1 font-serif text-lg font-medium tracking-tight text-slate-950 sm:text-xl">
                    {program.subject.trim()}
                  </dd>
                </div>
              )}

              {program.readingText?.trim() && (
                <div>
                  <dt className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
                    <BookOpen
                      className="h-3.5 w-3.5 text-[#312E81]"
                      aria-hidden="true"
                    />
                    <span>{t('readingText')}</span>
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900 sm:text-[15px]">
                    {program.readingText.trim()}
                  </dd>
                </div>
              )}

              {program.baseText?.trim() && (
                <div>
                  <dt className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
                    <Sparkles
                      className="h-3.5 w-3.5 text-amber-700"
                      aria-hidden="true"
                    />
                    <span>{t('baseText')}</span>
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900 sm:text-[15px]">
                    {program.baseText.trim()}
                  </dd>
                </div>
              )}

              {program.preacher?.trim() && (
                <div className="sm:col-span-2">
                  <dt className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
                    <User
                      className="h-3.5 w-3.5 text-[#DC2626]"
                      aria-hidden="true"
                    />
                    <span>{t('preacher')}</span>
                  </dt>
                  <dd className="mt-1 font-serif text-lg font-medium text-slate-950">
                    {program.preacher.trim()}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}

        <div className="space-y-10 px-6 py-8 sm:px-12 sm:py-10 print:space-y-6 print:px-0 print:py-6">
          {/* Service Schedule */}
          {serviceItems.length > 0 && (
            <section aria-labelledby="service-schedule-heading">
              <div className="mb-6 flex items-center gap-3 border-b border-stone-200 pb-3">
                <span className="h-px w-7 bg-[#312E81]" aria-hidden="true" />
                <h2
                  id="service-schedule-heading"
                  className="text-[11px] font-semibold tracking-[0.22em] text-[#312E81] uppercase"
                >
                  {t('serviceScheduleTitle')}
                </h2>
              </div>

              <ScheduleList items={serviceItems} accent="indigo" />
            </section>
          )}

          {/* Communion Schedule (only when enabled & non-empty) */}
          {communionItems.length > 0 && (
            <section
              aria-labelledby="communion-schedule-heading"
              className="rounded-sm border border-rose-200/80 bg-[#FDF8F8] p-6 sm:p-8 print:border-stone-200 print:bg-white print:p-0 print:pt-4"
            >
              <div className="mb-6 flex items-center gap-3 border-b border-rose-200/80 pb-3">
                <span className="h-px w-7 bg-rose-800" aria-hidden="true" />
                <h2
                  id="communion-schedule-heading"
                  className="text-[11px] font-semibold tracking-[0.22em] text-rose-900 uppercase"
                >
                  {t('communionScheduleTitle')}
                </h2>
              </div>

              <ScheduleList items={communionItems} accent="communion" />
            </section>
          )}

          {/* Weekly Announcements (optional) */}
          {program.announcements?.trim() && (
            <section
              aria-labelledby="weekly-announcements-heading"
              className="rounded-sm border border-stone-200 bg-[#FAF8F5] p-6 sm:p-8 print:bg-white print:p-0 print:pt-4"
            >
              <div className="mb-4 flex items-center gap-3 border-b border-stone-200 pb-3">
                <span className="h-px w-7 bg-amber-700" aria-hidden="true" />
                <h2
                  id="weekly-announcements-heading"
                  className="text-[11px] font-semibold tracking-[0.22em] text-amber-800 uppercase"
                >
                  {t('announcementsTitle')}
                </h2>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800 sm:text-[15px]">
                {program.announcements.trim()}
              </p>
            </section>
          )}
        </div>
      </article>
    </div>
  );
}

function ProgramLoadingFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="h-10 w-64 animate-pulse rounded-sm bg-stone-200/80" />
      <div className="mt-8 h-96 w-full animate-pulse rounded-sm bg-stone-200/60" />
    </div>
  );
}

export default async function SundayProgramPage({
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

  return (
    <div className="min-h-full bg-[#FDFBF7] print:bg-white">
      <Suspense fallback={<ProgramLoadingFallback />}>
        <SundayProgramContent
          locale={validLocale}
          searchParamsPromise={searchParams}
        />
      </Suspense>
    </div>
  );
}

import { Suspense } from 'react';
import type { Metadata } from 'next';
import NextLink from 'next/link';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  Clock,
  FileText,
  Sparkles,
  User,
} from 'lucide-react';
import { ProgramArchiveSelector } from '@/components/program/ProgramArchiveSelector';
import { formatProgramDateLong } from '@/components/program/programDates';
import { ProgramPdfButton } from '@/components/program/ProgramPdfButton';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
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
  const pillClass =
    accent === 'communion'
      ? 'bg-rose-50 text-rose-900 border border-rose-200/80'
      : 'bg-indigo-50 text-[#312E81] border border-indigo-200/70';

  const dotClass =
    accent === 'communion' ? 'bg-rose-700' : 'bg-[#312E81]';

  return (
    <ol className="divide-y divide-slate-200/80">
      {items.map((item, idx) => (
        <li
          key={item._key || `${item.role}-${idx}`}
          className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:gap-5"
        >
          {item.timeRange?.trim() ? (
            <span
              className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold ${pillClass}`}
            >
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{item.timeRange.trim()}</span>
            </span>
          ) : (
            <span
              className={`mt-2 hidden h-2 w-2 shrink-0 rounded-full sm:inline-block ${dotClass}`}
              aria-hidden="true"
            />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h3 className="text-base font-extrabold tracking-tight text-slate-950">
                {item.role}
              </h3>
              {item.person?.trim() && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    •
                  </span>
                  <span className="text-sm font-semibold text-slate-700 sm:text-[15px]">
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
  const [t, searchParams, recentPrograms, latestProgram] = await Promise.all([
    getTranslations({ locale, namespace: 'program' }),
    searchParamsPromise,
    getRecentSundayPrograms(5),
    getLatestSundayProgram(),
  ]);

  const rawDate = Array.isArray(searchParams.date)
    ? searchParams.date[0]
    : searchParams.date;
  const requestedDate =
    rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null;

  const program =
    requestedDate && requestedDate !== latestProgram?.serviceDate
      ? (await getSundayProgramByDate(requestedDate)) || latestProgram
      : latestProgram;

  if (!program) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#312E81]">
          <CalendarCheck className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
          {t('emptyTitle')}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {t('emptyDescription')}
        </p>
        <div className="mt-7">
          <NextLink href="/studio" className="btn-brand-primary">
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 print:max-w-none print:px-0 print:py-0">
      {/* Top Action Bar (PDF Download, Print & Recent Archives) */}
      <div className="mb-8 flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <ProgramPdfButton program={program} />

        <div className="flex flex-wrap items-center gap-3">
          {isArchiveView && (
            <Link
              href="/programme"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#312E81] transition hover:underline"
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

      {/* Official Program Document Sheet */}
      <article className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs print:rounded-none print:border-0 print:shadow-none">
        {/* Official Header */}
        <header className="border-b border-slate-200/80 bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#3730A3] px-6 py-8 text-center text-white sm:px-10 sm:py-10 print:bg-white print:px-0 print:py-4 print:text-slate-950">
          <p className="text-[11px] font-bold tracking-[0.22em] text-amber-300 uppercase print:text-slate-700">
            {t('eyebrow')}
          </p>
          <p className="mt-2 text-sm font-extrabold tracking-[0.06em] text-indigo-100 uppercase sm:text-base print:text-slate-950">
            {t('churchHeader')}
          </p>
          <h1 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-white sm:text-4xl print:text-2xl print:text-slate-950">
            {formattedDate}
          </h1>
        </header>

        <div className="space-y-8 p-6 sm:p-10 print:space-y-6 print:px-0 print:py-6">
          {/* Editorial Metadata Block */}
          {hasMeta && (
            <section
              aria-label={t('eyebrow')}
              className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-5 sm:p-6 print:rounded-xl print:bg-white"
            >
              {program.yearTheme?.trim() && (
                <div className="border-b border-slate-200/80 pb-4">
                  <p className="text-[11px] font-bold tracking-[0.18em] text-[#312E81] uppercase">
                    {t('yearTheme')}
                  </p>
                  <p className="mt-1 text-sm font-extrabold tracking-tight text-slate-950 sm:text-base">
                    {program.yearTheme.trim()}
                  </p>
                </div>
              )}

              <dl
                className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
                  program.yearTheme?.trim() ? 'pt-4' : ''
                }`}
              >
                {program.subject?.trim() && (
                  <div className="sm:col-span-2">
                    <dt className="text-[11px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                      {t('subject')}
                    </dt>
                    <dd className="mt-1 text-base font-extrabold tracking-tight text-slate-950 sm:text-lg">
                      {program.subject.trim()}
                    </dd>
                  </div>
                )}

                {program.readingText?.trim() && (
                  <div>
                    <dt className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                      <BookOpen
                        className="h-3.5 w-3.5 text-[#312E81]"
                        aria-hidden="true"
                      />
                      <span>{t('readingText')}</span>
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-900 sm:text-[15px]">
                      {program.readingText.trim()}
                    </dd>
                  </div>
                )}

                {program.baseText?.trim() && (
                  <div>
                    <dt className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                      <Sparkles
                        className="h-3.5 w-3.5 text-[#D97706]"
                        aria-hidden="true"
                      />
                      <span>{t('baseText')}</span>
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-900 sm:text-[15px]">
                      {program.baseText.trim()}
                    </dd>
                  </div>
                )}

                {program.preacher?.trim() && (
                  <div className="sm:col-span-2">
                    <dt className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                      <User
                        className="h-3.5 w-3.5 text-[#DC2626]"
                        aria-hidden="true"
                      />
                      <span>{t('preacher')}</span>
                    </dt>
                    <dd className="mt-1 text-base font-extrabold text-slate-950">
                      {program.preacher.trim()}
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          {/* Service Schedule */}
          {serviceItems.length > 0 && (
            <section aria-labelledby="service-schedule-heading">
              <div className="mb-5 flex items-center gap-3 border-b-2 border-[#312E81]/15 pb-3">
                <h2
                  id="service-schedule-heading"
                  className="text-lg font-extrabold tracking-tight text-[#312E81] sm:text-xl"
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
              className="rounded-2xl border border-rose-200/70 bg-rose-50/35 p-5 sm:p-6 print:rounded-xl print:bg-white"
            >
              <div className="mb-5 flex items-center gap-3 border-b border-rose-200/80 pb-3">
                <h2
                  id="communion-schedule-heading"
                  className="text-lg font-extrabold tracking-tight text-rose-900 sm:text-xl"
                >
                  {t('communionScheduleTitle')}
                </h2>
              </div>

              <ScheduleList items={communionItems} accent="communion" />
            </section>
          )}
        </div>
      </article>
    </div>
  );
}

function ProgramLoadingFallback() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="h-10 w-64 animate-pulse rounded-full bg-slate-200/80" />
      <div className="mt-8 h-96 w-full animate-pulse rounded-3xl bg-slate-200/60" />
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
    <div className="min-h-full bg-[#F8FAFC] print:bg-white">
      <Suspense fallback={<ProgramLoadingFallback />}>
        <SundayProgramContent
          locale={validLocale}
          searchParamsPromise={searchParams}
        />
      </Suspense>
    </div>
  );
}

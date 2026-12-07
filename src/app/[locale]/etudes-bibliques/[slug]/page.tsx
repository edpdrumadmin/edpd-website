import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Download,
  FileText,
  HelpCircle,
  Info,
  User,
} from 'lucide-react';
import { BibleStudyPortableText } from '@/components/bible-study/BibleStudyPortableText';
import { LessonVideoSection } from '@/components/bible-study/LessonVideoSection';
import { formatWorshipDate } from '@/components/worship/formatters';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { getBibleStudyLessonBySlug } from '@/sanity/lib/bibleStudyQueries';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const [t, lesson] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'metadata' }),
    getBibleStudyLessonBySlug(slug, validLocale),
  ]);

  if (!lesson) {
    return {
      title: t('bibleStudiesTitle'),
      description: t('bibleStudiesDescription'),
    };
  }

  return {
    title: `${lesson.title} | ${t('bibleStudiesTitle')}`,
    description: lesson.summary || t('bibleStudiesDescription'),
    alternates: {
      languages: {
        'fr-CA': `/etudes-bibliques/${lesson.slug}`,
        'en-CA': `/en/etudes-bibliques/${lesson.slug}`,
      },
    },
  };
}

function LessonDetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <div className="h-5 w-44 animate-pulse rounded bg-stone-200/80" />
      <div className="aspect-video w-full animate-pulse rounded-3xl bg-stone-200/80" />
      <div className="h-44 animate-pulse rounded-3xl bg-stone-200/70" />
      <div className="h-32 animate-pulse rounded-2xl bg-stone-200/60" />
    </div>
  );
}

async function LessonDetailContent({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  const [t, lesson] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'bibleStudies' }),
    getBibleStudyLessonBySlug(slug, validLocale),
  ]);

  if (!lesson) {
    notFound();
  }

  const formattedDate = formatWorshipDate(lesson.date, validLocale, 'long');
  const scriptures = (lesson.mainScriptures ?? []).filter(Boolean);
  const reflectionQuestions = (lesson.reflectionQuestions ?? []).filter(Boolean);
  const bodyBlocks = Array.isArray(lesson.body) ? lesson.body : [];
  const hasBody = bodyBlocks.length > 0;
  const hasSeriesNav = Boolean(lesson.prevLesson || lesson.nextLesson);

  return (
    <article className="space-y-6">
      <div>
        <Link
          href="/etudes-bibliques"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-[#0f2544]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('backToList')}</span>
        </Link>
      </div>

      {lesson.videoUrl && (
        <LessonVideoSection
          videoUrl={lesson.videoUrl}
          lessonTitle={lesson.title}
          videoDuration={lesson.videoDuration}
        />
      )}

      <header className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          {lesson.series && (
            <Link
              href={`/etudes-bibliques?serie=${encodeURIComponent(lesson.series.slug)}`}
              className="inline-flex items-center rounded-full bg-[#0f2544] px-3 py-1 text-xs font-semibold text-amber-200 transition hover:bg-[#16345e]"
            >
              {lesson.series.title}
            </Link>
          )}
          {lesson.lessonNumber && (
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-950">
              {t('lessonBadge', { number: lesson.lessonNumber })}
            </span>
          )}
          {lesson.videoDuration && (
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>{lesson.videoDuration}</span>
            </span>
          )}
        </div>

        <h1 className="mt-3.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {lesson.title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500 sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>{formattedDate}</span>
          </span>
          {lesson.teacher && (
            <span className="inline-flex items-center gap-1.5">
              <User className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>{lesson.teacher}</span>
            </span>
          )}
        </div>

        {scriptures.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
            <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              {t('scripturesLabel')} :
            </span>
            {scriptures.map((ref, idx) => (
              <span
                key={`${ref}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-950 ring-1 ring-amber-200/80"
              >
                <BookOpen
                  className="h-3.5 w-3.5 text-amber-600"
                  aria-hidden="true"
                />
                <span>{ref}</span>
              </span>
            ))}
          </div>
        )}

        {lesson.isFallbackToFr && (
          <div
            role="note"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950"
          >
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <span className="font-bold">{t('fallbackBadge')}</span>
              <span className="mx-1.5 text-amber-700/60">•</span>
              <span>{t('fallbackNotice')}</span>
            </div>
          </div>
        )}
      </header>

      {lesson.summary && (
        <section
          aria-labelledby="lesson-summary-heading"
          className="rounded-3xl border border-amber-200/80 bg-amber-50/60 p-5 sm:p-6"
        >
          <h2
            id="lesson-summary-heading"
            className="text-xs font-bold tracking-wider text-amber-900 uppercase"
          >
            {t('summaryHeading')}
          </h2>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-slate-800 sm:text-base">
            {lesson.summary}
          </p>
        </section>
      )}

      {hasBody && (
        <section
          aria-labelledby="lesson-content-heading"
          className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-8"
        >
          <h2
            id="lesson-content-heading"
            className="mb-5 border-b border-stone-100 pb-3 text-xs font-bold tracking-wider text-slate-500 uppercase"
          >
            {t('contentHeading')}
          </h2>
          <BibleStudyPortableText value={bodyBlocks} />
        </section>
      )}

      {reflectionQuestions.length > 0 && (
        <section
          aria-labelledby="lesson-questions-heading"
          className="rounded-3xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-7"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f2544] text-amber-300">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2
              id="lesson-questions-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              {t('reflectionHeading')}
            </h2>
          </div>

          <ol className="mt-4 space-y-3">
            {reflectionQuestions.map((question, idx) => (
              <li
                key={`${idx}-${question.slice(0, 20)}`}
                className="flex items-start gap-3 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-950">
                  {idx + 1}
                </span>
                <p className="text-sm leading-relaxed text-slate-800 sm:text-[15px]">
                  {question}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {lesson.pdfUrl && (
        <section className="flex flex-col gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 ring-1 ring-rose-200/80">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">
                {t('downloadPdf')}
              </p>
              {lesson.pdfFilename && (
                <p className="truncate text-xs text-slate-500">
                  {lesson.pdfFilename}
                </p>
              )}
            </div>
          </div>

          <a
            href={`${lesson.pdfUrl}?dl=`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f2544] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#16345e]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t('downloadPdf')}</span>
          </a>
        </section>
      )}

      {hasSeriesNav && (
        <nav
          aria-label={t('seriesNavigation')}
          className="grid gap-3 pt-2 sm:grid-cols-2"
        >
          {lesson.prevLesson ? (
            <Link
              href={`/etudes-bibliques/${lesson.prevLesson.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs transition hover:border-amber-300 hover:bg-amber-50/30"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase group-hover:text-[#0f2544]">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('prevLesson')}</span>
              </span>
              <span className="mt-1.5 text-sm font-bold text-slate-900">
                {lesson.prevLesson.lessonNumber
                  ? `${lesson.prevLesson.lessonNumber}. `
                  : ''}
                {lesson.prevLesson.title}
              </span>
            </Link>
          ) : (
            <div className="hidden sm:block" />
          )}

          {lesson.nextLesson && (
            <Link
              href={`/etudes-bibliques/${lesson.nextLesson.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-4 text-right shadow-xs transition hover:border-amber-300 hover:bg-amber-50/30"
            >
              <span className="inline-flex items-center justify-end gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase group-hover:text-[#0f2544]">
                <span>{t('nextLesson')}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="mt-1.5 text-sm font-bold text-slate-900">
                {lesson.nextLesson.lessonNumber
                  ? `${lesson.nextLesson.lessonNumber}. `
                  : ''}
                {lesson.nextLesson.title}
              </span>
            </Link>
          )}
        </nav>
      )}
    </article>
  );
}

export default function BibleStudyLessonPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<LessonDetailSkeleton />}>
        <LessonDetailContent params={params} />
      </Suspense>
    </div>
  );
}

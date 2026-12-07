'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { isImageWithAsset } from '@sanity/image-url';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  Layers,
  Play,
  Search,
  User,
  X,
} from 'lucide-react';
import { formatWorshipDate } from '@/components/worship/formatters';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { normalizeSearchText, parseVideoUrl } from '@/lib/videoEmbed';
import { urlFor } from '@/sanity/lib/image';
import type {
  BibleStudyLessonListItem,
  BibleStudySeries,
} from '@/sanity/lib/types';

interface BibleStudyExplorerProps {
  series: BibleStudySeries[];
  lessons: BibleStudyLessonListItem[];
  locale: AppLocale;
  initialSeriesSlug?: string;
}

export function BibleStudyExplorer({
  series,
  lessons,
  locale,
  initialSeriesSlug,
}: BibleStudyExplorerProps) {
  const t = useTranslations('bibleStudies');
  const [selectedSeriesSlug, setSelectedSeriesSlug] = useState<string>(
    initialSeriesSlug && series.some((s) => s.slug === initialSeriesSlug)
      ? initialSeriesSlug
      : 'all',
  );
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLessons = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);

    return lessons.filter((lesson) => {
      if (
        selectedSeriesSlug !== 'all' &&
        lesson.series?.slug !== selectedSeriesSlug
      ) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const haystack = [
        lesson.title,
        lesson.teacher ?? '',
        lesson.summary,
        lesson.series?.title ?? '',
        ...(lesson.mainScriptures ?? []),
      ]
        .join(' ')
        .trim();

      return normalizeSearchText(haystack).includes(normalizedQuery);
    });
  }, [lessons, selectedSeriesSlug, searchQuery]);

  const hasActiveFilters =
    selectedSeriesSlug !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="space-y-6">
      {series.length > 0 && (
        <section aria-labelledby="series-heading" className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2
              id="series-heading"
              className="text-xs font-bold tracking-wider text-slate-600 uppercase"
            >
              {t('seriesHeading')}
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <button
              type="button"
              onClick={() => setSelectedSeriesSlug('all')}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                selectedSeriesSlug === 'all'
                  ? 'border-[#0f2544] bg-[#0f2544] text-white shadow-sm'
                  : 'border-stone-200/90 bg-white text-slate-900 shadow-xs hover:border-amber-300 hover:bg-amber-50/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    selectedSeriesSlug === 'all'
                      ? 'bg-white/15 text-amber-300'
                      : 'bg-stone-100 text-slate-700'
                  }`}
                >
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    selectedSeriesSlug === 'all'
                      ? 'bg-amber-300/20 text-amber-200'
                      : 'bg-stone-100 text-slate-600'
                  }`}
                >
                  {t('lessonCount', { count: lessons.length })}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-base font-bold">{t('allLessons')}</p>
                <p
                  className={`mt-1 text-xs ${
                    selectedSeriesSlug === 'all'
                      ? 'text-slate-200'
                      : 'text-slate-500'
                  }`}
                >
                  {t('allStudies')}
                </p>
              </div>
            </button>

            {series.map((item) => {
              const isSelected = selectedSeriesSlug === item.slug;
              const coverUrl = isImageWithAsset(item.coverImage)
                ? urlFor(item.coverImage)
                    .width(640)
                    .height(280)
                    .fit('crop')
                    .auto('format')
                    .url()
                : null;

              return (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setSelectedSeriesSlug(item.slug)}
                  className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition ${
                    isSelected
                      ? 'border-[#0f2544] bg-white ring-2 ring-[#0f2544]/20 shadow-sm'
                      : 'border-stone-200/90 bg-white shadow-xs hover:border-amber-300'
                  }`}
                >
                  {coverUrl && (
                    <div className="relative h-24 w-full overflow-hidden bg-slate-100">
                      <Image
                        src={coverUrl}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            item.status === 'ongoing'
                              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80'
                              : 'bg-stone-100 text-slate-600 ring-1 ring-stone-200'
                          }`}
                        >
                          {t(`status.${item.status}`)}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {t('lessonCount', { count: item.lessonCount })}
                        </span>
                      </div>

                      <h3 className="mt-2 text-base font-bold text-slate-900">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {item.isFallbackToFr && (
                      <span className="mt-2.5 inline-flex w-fit items-center rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
                        {t('fallbackBadge')}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="relative">
          <label htmlFor="bible-study-search" className="sr-only">
            {t('searchLabel')}
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="bible-study-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full rounded-2xl border border-stone-200 bg-white py-3 pr-10 pl-10 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-[#0f2544] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t('clearSearch')}
              className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-stone-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs font-semibold text-slate-500">
            {t('resultsCount', { count: filteredLessons.length })}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedSeriesSlug('all');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-[#0f2544] underline underline-offset-4 transition hover:text-amber-700"
            >
              {t('empty.resetFilters')}
            </button>
          )}
        </div>
      </section>

      {filteredLessons.length === 0 ? (
        <section className="rounded-3xl border border-stone-200/90 bg-white px-6 py-10 text-center shadow-xs">
          <p className="text-base font-bold text-slate-900">
            {t('empty.noMatchesTitle')}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {t('empty.noMatchesDescription')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSeriesSlug('all');
              setSearchQuery('');
            }}
            className="mt-4 inline-flex items-center rounded-xl bg-[#0f2544] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#16345e]"
          >
            {t('empty.resetFilters')}
          </button>
        </section>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {filteredLessons.map((lesson) => {
            const scriptures = (lesson.mainScriptures ?? []).filter(Boolean);
            const formattedDate = formatWorshipDate(
              lesson.date,
              locale,
              'short',
            );
            const parsedVideo = parseVideoUrl(lesson.videoUrl);
            const thumbnailUrl = parsedVideo?.thumbnailUrl;

            return (
              <article
                key={lesson._id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-xs transition hover:border-amber-300/90 hover:shadow-md"
              >
                <Link
                  href={`/etudes-bibliques/${lesson.slug}`}
                  className="relative block aspect-video w-full overflow-hidden bg-slate-900"
                >
                  {thumbnailUrl ? (
                    <Image
                      src={thumbnailUrl}
                      alt={lesson.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0f2544] via-[#153159] to-[#1e4376]">
                      {lesson.hasVideo ? (
                        <span className="text-xs font-bold tracking-widest text-amber-200/70 uppercase">
                          {parsedVideo?.platform === 'facebook'
                            ? 'Facebook Live'
                            : t('videoBadge')}
                        </span>
                      ) : (
                        <BookOpen
                          className="h-10 w-10 text-amber-300/45"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />

                  {lesson.hasVideo && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 left-1/2 flex h-13 w-13 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/75 text-amber-300 shadow-lg ring-2 ring-white/80 backdrop-blur-xs transition duration-200 group-hover:scale-110 group-hover:bg-[#0f2544]"
                    >
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  )}

                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                    {lesson.series && (
                      <span className="inline-flex items-center rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                        {lesson.series.title}
                      </span>
                    )}
                    {lesson.lessonNumber && (
                      <span className="inline-flex items-center rounded-full bg-amber-300 px-2 py-0.5 text-[11px] font-extrabold text-[#0f2544]">
                        #{lesson.lessonNumber}
                      </span>
                    )}
                  </div>

                  <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
                    {parsedVideo?.isShort && (
                      <span className="inline-flex items-center rounded-md bg-rose-600/90 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                        {t('shortsBadge')}
                      </span>
                    )}
                    {lesson.videoDuration && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/85 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                        <Clock className="h-3 w-3 text-amber-300" aria-hidden="true" />
                        <span>{lesson.videoDuration}</span>
                      </span>
                    )}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar
                            className="h-3.5 w-3.5 text-slate-400"
                            aria-hidden="true"
                          />
                          <span>{formattedDate}</span>
                        </span>
                        {lesson.teacher && (
                          <span className="inline-flex items-center gap-1">
                            <User
                              className="h-3.5 w-3.5 text-slate-400"
                              aria-hidden="true"
                            />
                            <span>{lesson.teacher}</span>
                          </span>
                        )}
                      </div>

                      {lesson.isFallbackToFr && (
                        <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-stone-200">
                          {t('fallbackBadge')}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-lg font-bold leading-snug tracking-tight text-slate-900">
                      <Link
                        href={`/etudes-bibliques/${lesson.slug}`}
                        className="transition group-hover:text-[#0f2544]"
                      >
                        {lesson.title}
                      </Link>
                    </h3>

                    {scriptures.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {scriptures.map((ref, idx) => (
                          <span
                            key={`${ref}-${idx}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-50/80 px-2 py-0.5 text-xs font-semibold text-amber-950 ring-1 ring-amber-200/80"
                          >
                            <BookOpen
                              className="h-3 w-3 text-amber-600"
                              aria-hidden="true"
                            />
                            <span>{ref}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {lesson.summary && (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {lesson.summary}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3.5">
                    <div className="flex items-center gap-1.5">
                      {lesson.hasPdf && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-800 ring-1 ring-rose-200/80">
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          {t('pdfBadge')}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/etudes-bibliques/${lesson.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-bold text-[#0f2544] transition hover:bg-[#0f2544] hover:text-white"
                    >
                      <span>{t('readLesson')}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

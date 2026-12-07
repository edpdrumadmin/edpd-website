import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import type { AppLocale } from '@/i18n/routing';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type {
  BibleStudyLessonDetail,
  BibleStudyLessonListItem,
  BibleStudySeries,
} from './types';

export const BIBLE_STUDY_SERIES_QUERY = defineQuery(`
  *[_type == "bibleStudySeries" && defined(slug.current)]
  | order(select(status == "ongoing" => 0, 1) asc, coalesce(title[$locale], title.fr) asc) {
    _id,
    "slug": slug.current,
    "title": coalesce(title[$locale], title.fr),
    "description": coalesce(description[$locale], description.fr),
    coverImage,
    status,
    "lessonCount": count(*[_type == "bibleStudyLesson" && references(^._id) && defined(slug.current)]),
    "isFallbackToFr": $locale == "en" && (
      !defined(title.en) || title.en == ""
    )
  }
`);

export const BIBLE_STUDY_LESSONS_QUERY = defineQuery(`
  *[_type == "bibleStudyLesson" && defined(slug.current)]
  | order(date desc, lessonNumber desc) {
    _id,
    "slug": slug.current,
    "title": coalesce(title[$locale], title.fr),
    date,
    teacher,
    lessonNumber,
    videoUrl,
    videoDuration,
    mainScriptures,
    "summary": coalesce(summary[$locale], summary.fr),
    "hasPdf": defined(pdfHandout.asset),
    "hasVideo": defined(videoUrl) && videoUrl != "",
    "isFallbackToFr": $locale == "en" && (
      (!defined(title.en) || title.en == "") ||
      (!defined(summary.en) || summary.en == "")
    ),
    series-> {
      _id,
      "slug": slug.current,
      "title": coalesce(title[$locale], title.fr),
      status
    }
  }
`);

export const BIBLE_STUDY_LESSON_BY_SLUG_QUERY = defineQuery(`
  *[_type == "bibleStudyLesson" && slug.current == $slug][0] {
    _id,
    "slug": slug.current,
    "title": coalesce(title[$locale], title.fr),
    date,
    teacher,
    lessonNumber,
    videoUrl,
    videoDuration,
    mainScriptures,
    "summary": coalesce(summary[$locale], summary.fr),
    "body": select(
      $locale == "en" && defined(body.en) && count(body.en) > 0 => body.en,
      coalesce(body[$locale], body.fr)
    ),
    reflectionQuestions,
    "pdfUrl": pdfHandout.asset->url,
    "pdfFilename": pdfHandout.asset->originalFilename,
    "hasPdf": defined(pdfHandout.asset),
    "hasVideo": defined(videoUrl) && videoUrl != "",
    "isFallbackToFr": $locale == "en" && (
      (!defined(title.en) || title.en == "") ||
      (!defined(summary.en) || summary.en == "") ||
      (defined(body.fr) && count(body.fr) > 0 && (!defined(body.en) || count(body.en) == 0))
    ),
    series-> {
      _id,
      "slug": slug.current,
      "title": coalesce(title[$locale], title.fr),
      status
    },
    "prevLesson": select(
      defined(series._ref) && defined(lessonNumber) => *[
        _type == "bibleStudyLesson" &&
        references(^.series._ref) &&
        defined(slug.current) &&
        lessonNumber < ^.lessonNumber
      ] | order(lessonNumber desc, date desc)[0] {
        _id,
        "slug": slug.current,
        "title": coalesce(title[$locale], title.fr),
        lessonNumber,
        date
      },
      defined(series._ref) => *[
        _type == "bibleStudyLesson" &&
        references(^.series._ref) &&
        defined(slug.current) &&
        date < ^.date
      ] | order(date desc)[0] {
        _id,
        "slug": slug.current,
        "title": coalesce(title[$locale], title.fr),
        lessonNumber,
        date
      },
      null
    ),
    "nextLesson": select(
      defined(series._ref) && defined(lessonNumber) => *[
        _type == "bibleStudyLesson" &&
        references(^.series._ref) &&
        defined(slug.current) &&
        lessonNumber > ^.lessonNumber
      ] | order(lessonNumber asc, date asc)[0] {
        _id,
        "slug": slug.current,
        "title": coalesce(title[$locale], title.fr),
        lessonNumber,
        date
      },
      defined(series._ref) => *[
        _type == "bibleStudyLesson" &&
        references(^.series._ref) &&
        defined(slug.current) &&
        date > ^.date
      ] | order(date asc)[0] {
        _id,
        "slug": slug.current,
        "title": coalesce(title[$locale], title.fr),
        lessonNumber,
        date
      },
      null
    )
  }
`);

export async function getBibleStudySeries(
  locale: AppLocale,
): Promise<BibleStudySeries[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag('bibleStudy');

  if (!isSanityConfigured) {
    return [];
  }

  try {
    const series = await client.fetch<BibleStudySeries[]>(
      BIBLE_STUDY_SERIES_QUERY,
      { locale },
    );
    return series ?? [];
  } catch (error) {
    console.error('Failed to fetch Bible study series from Sanity:', error);
    return [];
  }
}

export async function getBibleStudyLessons(
  locale: AppLocale,
): Promise<BibleStudyLessonListItem[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag('bibleStudy');

  if (!isSanityConfigured) {
    return [];
  }

  try {
    const lessons = await client.fetch<BibleStudyLessonListItem[]>(
      BIBLE_STUDY_LESSONS_QUERY,
      { locale },
    );
    return lessons ?? [];
  } catch (error) {
    console.error('Failed to fetch Bible study lessons from Sanity:', error);
    return [];
  }
}

export async function getBibleStudyLessonBySlug(
  slug: string,
  locale: AppLocale,
): Promise<BibleStudyLessonDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('bibleStudy');

  if (!isSanityConfigured || !slug) {
    return null;
  }

  try {
    return await client.fetch<BibleStudyLessonDetail | null>(
      BIBLE_STUDY_LESSON_BY_SLUG_QUERY,
      { slug, locale },
    );
  } catch (error) {
    console.error(
      `Failed to fetch Bible study lesson "${slug}" from Sanity:`,
      error,
    );
    return null;
  }
}

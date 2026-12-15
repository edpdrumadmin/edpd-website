import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type { WorshipPlan, WorshipPlanArchiveItem } from './types';

const WORSHIP_PLAN_PROJECTION = `{
  _id,
  date,
  "slug": slug.current,
  title,
  isPublished,
  "leader": coalesce(leader->name, leader),
  "choristers": choristers[]{ "name": coalesce(@->name, @) }.name,
  "backup": backup[]{ "name": coalesce(@->name, @) }.name,
  adorationKey,
  kompaKey,
  dressCode {
    isFreeChoice,
    colors[] {
      _key,
      preset,
      customName,
      customHex
    },
    variantNote
  },
  orderOfService[] {
    _key,
    _type,
    _type == "songBlock" => {
      momentLabel,
      blockKey,
      songs[] {
        _key,
        customKey,
        song-> {
          _id,
          title,
          language,
          hymnBook,
          hymnNumber,
          worshipCategory,
          defaultKey,
          lyrics
        }
      }
    },
    _type == "liturgyBlock" => {
      type,
      person,
      scriptureReference,
      bibleVersion,
      customBibleVersion,
      scriptureText
    }
  },
  holyCommunion {
    enabled,
    officiant,
    scripture,
    notes,
    items[] {
      _key,
      _type,
      _type == "songBlock" => {
        momentLabel,
        blockKey,
        songs[] {
          _key,
          customKey,
          song-> {
            _id,
            title,
            language,
            hymnBook,
            hymnNumber,
            worshipCategory,
            defaultKey,
            lyrics
          }
        }
      },
      _type == "liturgyBlock" => {
        type,
        person,
        scriptureReference,
        bibleVersion,
        customBibleVersion,
        scriptureText
      }
    },
    songs[] {
      _key,
      "key": coalesce(key, customKey),
      song-> {
        _id,
        title,
        language,
        hymnBook,
        hymnNumber,
        worshipCategory,
        defaultKey,
        lyrics
      }
    }
  }
}`;

export const LATEST_WORSHIP_PLAN_QUERY = defineQuery(
  `*[_type == "worshipPlan" && defined(date) && isPublished != false] | order(date desc)[0] ${WORSHIP_PLAN_PROJECTION}`,
);

export const WORSHIP_PLAN_BY_DATE_QUERY = defineQuery(
  `*[_type == "worshipPlan" && isPublished != false && (date == $date || slug.current == $date)][0] ${WORSHIP_PLAN_PROJECTION}`,
);

export const WORSHIP_PLAN_ARCHIVES_QUERY = defineQuery(
  `*[_type == "worshipPlan" && defined(date) && isPublished != false] | order(date desc) {
    _id,
    date,
    "slug": slug.current,
    title,
    "leader": coalesce(leader->name, leader)
  }`,
);

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidWorshipDate(value?: string): value is string {
  return Boolean(value && ISO_DATE_PATTERN.test(value));
}

const WORSHIP_CACHE_LIFE = {
  stale: 30,
  revalidate: 30,
  expire: 3600,
} as const;

export async function getLatestWorshipPlan(): Promise<WorshipPlan | null> {
  'use cache';
  cacheLife(WORSHIP_CACHE_LIFE);
  cacheTag('worshipPlan');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<WorshipPlan | null>(LATEST_WORSHIP_PLAN_QUERY);
  } catch (error) {
    console.error('Failed to fetch latest worship plan from Sanity:', error);
    return null;
  }
}

export async function getWorshipPlanByDate(
  date: string,
): Promise<WorshipPlan | null> {
  'use cache';
  cacheLife(WORSHIP_CACHE_LIFE);
  cacheTag('worshipPlan');

  if (!isSanityConfigured || !isValidWorshipDate(date)) {
    return null;
  }

  try {
    return await client.fetch<WorshipPlan | null>(WORSHIP_PLAN_BY_DATE_QUERY, {
      date,
    });
  } catch (error) {
    console.error(
      `Failed to fetch worship plan for date "${date}" from Sanity:`,
      error,
    );
    return null;
  }
}

export async function getWorshipPlan(
  date?: string,
): Promise<WorshipPlan | null> {
  if (date) {
    return getWorshipPlanByDate(date);
  }
  return getLatestWorshipPlan();
}

export async function getWorshipPlanArchives(): Promise<
  WorshipPlanArchiveItem[]
> {
  'use cache';
  cacheLife(WORSHIP_CACHE_LIFE);
  cacheTag('worshipPlan');

  if (!isSanityConfigured) {
    return [];
  }

  try {
    const items = await client.fetch<WorshipPlanArchiveItem[]>(
      WORSHIP_PLAN_ARCHIVES_QUERY,
    );
    return items ?? [];
  } catch (error) {
    console.error('Failed to fetch worship plan archives from Sanity:', error);
    return [];
  }
}

export {
  BIBLE_STUDY_LESSON_BY_SLUG_QUERY,
  BIBLE_STUDY_LESSONS_QUERY,
  BIBLE_STUDY_SERIES_QUERY,
  getBibleStudyLessonBySlug,
  getBibleStudyLessons,
  getBibleStudySeries,
} from './bibleStudyQueries';

export { getHomePage, HOME_PAGE_QUERY } from './homePageQueries';
export { getVisitPage, VISIT_PAGE_QUERY } from './visitPageQueries';
export { getServicesPage, SERVICES_PAGE_QUERY } from './servicesPageQueries';

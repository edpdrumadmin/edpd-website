import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type { SundayProgram, SundayProgramSummary } from './types';

const SUNDAY_PROGRAM_PROJECTION = `{
  _id,
  serviceDate,
  isPublished,
  yearTheme,
  subject,
  readingText,
  baseText,
  preacher,
  announcements,
  serviceSchedule[] {
    _key,
    startTime,
    endTime,
    timeRange,
    role,
    person,
    notes
  },
  includeCommunion,
  communionSchedule[] {
    _key,
    startTime,
    endTime,
    timeRange,
    role,
    person,
    notes
  }
}`;

export const LATEST_SUNDAY_PROGRAM_QUERY = defineQuery(`
  *[_type == "sundayProgram" && isPublished != false] | order(serviceDate desc)[0] ${SUNDAY_PROGRAM_PROJECTION}
`);

export const SUNDAY_PROGRAM_BY_DATE_QUERY = defineQuery(`
  *[_type == "sundayProgram" && isPublished != false && serviceDate == $date] | order(_updatedAt desc)[0] ${SUNDAY_PROGRAM_PROJECTION}
`);

export const RECENT_SUNDAY_PROGRAMS_QUERY = defineQuery(`
  *[_type == "sundayProgram" && isPublished != false] | order(serviceDate desc)[0...$limit] {
    _id,
    serviceDate,
    subject,
    preacher,
    includeCommunion
  }
`);

export async function getLatestSundayProgram(): Promise<SundayProgram | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('sundayProgram');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<SundayProgram | null>(
      LATEST_SUNDAY_PROGRAM_QUERY,
    );
  } catch (error) {
    console.error('Failed to fetch latest sundayProgram from Sanity:', error);
    return null;
  }
}

export async function getSundayProgramByDate(
  date: string,
): Promise<SundayProgram | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('sundayProgram');

  if (!isSanityConfigured || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return null;
  }

  try {
    return await client.fetch<SundayProgram | null>(
      SUNDAY_PROGRAM_BY_DATE_QUERY,
      { date },
    );
  } catch (error) {
    console.error(
      `Failed to fetch sundayProgram for date ${date} from Sanity:`,
      error,
    );
    return null;
  }
}

export async function getRecentSundayPrograms(
  limit = 5,
): Promise<SundayProgramSummary[]> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('sundayProgram');

  if (!isSanityConfigured) {
    return [];
  }

  try {
    const results = await client.fetch<SundayProgramSummary[] | null>(
      RECENT_SUNDAY_PROGRAMS_QUERY,
      { limit },
    );
    return results ?? [];
  } catch (error) {
    console.error('Failed to fetch recent sundayPrograms from Sanity:', error);
    return [];
  }
}

import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type { PublicChantsArchiveItem, PublicChantsPlan } from './types';

// Strictly projects public congregation song blocks only — never fetches leader,
// choristers, backup, musical keys, dressCode, or liturgical blocks.
const PUBLIC_CHANTS_PROJECTION = `{
  _id,
  date,
  title,
  "songBlocks": orderOfService[_type == "songBlock"] {
    _key,
    momentLabel,
    songs[] {
      _key,
      song-> {
        _id,
        title,
        language,
        hymnBook,
        hymnNumber,
        lyrics
      }
    }
  }
}`;

export const LATEST_PUBLIC_CHANTS_QUERY = defineQuery(`
  *[_type == "worshipPlan" && isPublished != false] | order(date desc)[0] ${PUBLIC_CHANTS_PROJECTION}
`);

export const PUBLIC_CHANTS_BY_DATE_QUERY = defineQuery(`
  *[_type == "worshipPlan" && isPublished != false && date == $date] | order(_updatedAt desc)[0] ${PUBLIC_CHANTS_PROJECTION}
`);

export const RECENT_PUBLIC_CHANTS_ARCHIVE_QUERY = defineQuery(`
  *[_type == "worshipPlan" && isPublished != false] | order(date desc)[0...$limit] {
    _id,
    date,
    title
  }
`);

export async function getLatestPublicChantsPlan(): Promise<PublicChantsPlan | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('worshipPlan');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<PublicChantsPlan | null>(
      LATEST_PUBLIC_CHANTS_QUERY,
    );
  } catch (error) {
    console.error('Failed to fetch latest public chants from Sanity:', error);
    return null;
  }
}

export async function getPublicChantsPlanByDate(
  date: string,
): Promise<PublicChantsPlan | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('worshipPlan');

  if (!isSanityConfigured || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return null;
  }

  try {
    return await client.fetch<PublicChantsPlan | null>(
      PUBLIC_CHANTS_BY_DATE_QUERY,
      { date },
    );
  } catch (error) {
    console.error(
      `Failed to fetch public chants for date ${date} from Sanity:`,
      error,
    );
    return null;
  }
}

export async function getRecentPublicChantsArchive(
  limit = 6,
): Promise<PublicChantsArchiveItem[]> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('worshipPlan');

  if (!isSanityConfigured) {
    return [];
  }

  try {
    const results = await client.fetch<PublicChantsArchiveItem[] | null>(
      RECENT_PUBLIC_CHANTS_ARCHIVE_QUERY,
      { limit },
    );
    return results ?? [];
  } catch (error) {
    console.error('Failed to fetch public chants archive from Sanity:', error);
    return [];
  }
}

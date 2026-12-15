import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import type { SongHistoryPlanInput } from '@/lib/songHistory';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type {
  PublicChantsArchiveItem,
  PublicChantsPlan,
  PublicSong,
} from './types';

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
        worshipCategory,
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

export const PUBLIC_REPERTOIRE_SONGS_QUERY = defineQuery(`
  *[_type == "song" && defined(title)] | order(title asc, hymnNumber asc) {
    _id,
    title,
    language,
    hymnBook,
    hymnNumber,
    worshipCategory,
    lyrics
  }
`);

export const PUBLIC_SONG_HISTORY_PLANS_QUERY = defineQuery(`
  *[_type == "worshipPlan" && isPublished != false && defined(date)] | order(date desc) {
    _id,
    date,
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
    "orderOfService": orderOfService[_type == "songBlock"] {
      _key,
      _type,
      momentLabel,
      blockKey,
      songs[] {
        _key,
        customKey,
        song-> {
          _id,
          title,
          hymnBook,
          hymnNumber,
          defaultKey
        }
      }
    },
    holyCommunion {
      enabled,
      "items": items[_type == "songBlock"] {
        _key,
        _type,
        momentLabel,
        blockKey,
        songs[] {
          _key,
          customKey,
          song-> {
            _id,
            title,
            hymnBook,
            hymnNumber,
            defaultKey
          }
        }
      },
      songs[] {
        _key,
        "key": coalesce(key, customKey),
        song-> {
          _id,
          title,
          hymnBook,
          hymnNumber,
          defaultKey
        }
      }
    }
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

export async function getPublicRepertoireSongs(): Promise<PublicSong[]> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('worshipPlan');

  if (!isSanityConfigured) {
    return [];
  }

  try {
    const results = await client.fetch<PublicSong[] | null>(
      PUBLIC_REPERTOIRE_SONGS_QUERY,
    );
    return results ?? [];
  } catch (error) {
    console.error('Failed to fetch public repertoire songs from Sanity:', error);
    return [];
  }
}

export async function getPublicSongHistoryPlans(): Promise<
  SongHistoryPlanInput[]
> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('worshipPlan');

  if (!isSanityConfigured) {
    return [];
  }

  try {
    const results = await client.fetch<SongHistoryPlanInput[] | null>(
      PUBLIC_SONG_HISTORY_PLANS_QUERY,
    );
    return results ?? [];
  } catch (error) {
    console.error(
      'Failed to fetch worship plans for song history from Sanity:',
      error,
    );
    return [];
  }
}

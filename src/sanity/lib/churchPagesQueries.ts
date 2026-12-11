import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import type { AppLocale } from '@/i18n/routing';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type {
  ChurchDoctrinePageData,
  ChurchLeadershipPageData,
} from './types';

export const CHURCH_DOCTRINE_PAGE_QUERY = defineQuery(`
  *[_type == "churchDoctrinePage"][0] {
    _id,
    "pageTitle": coalesce(pageTitle[$locale], pageTitle.fr),
    "pageSubtitle": coalesce(pageSubtitle[$locale], pageSubtitle.fr),
    "editionNote": coalesce(editionNote[$locale], editionNote.fr),
    chapters[] {
      _key,
      slugId,
      number,
      "title": coalesce(title[$locale], title.fr),
      "intro": coalesce(intro[$locale], intro.fr),
      signature,
      subsections[] {
        _key,
        slugId,
        "title": coalesce(title[$locale], title.fr),
        "body": coalesce(body[$locale], body.fr)
      }
    }
  }
`);

export const CHURCH_LEADERSHIP_PAGE_QUERY = defineQuery(`
  *[_type == "churchLeadershipPage"][0] {
    _id,
    "title": coalesce(title[$locale], title.fr),
    "subtitle": coalesce(subtitle[$locale], subtitle.fr),
    leaders[] {
      _key,
      name,
      "role": coalesce(role[$locale], role.fr),
      "department": coalesce(department[$locale], department.fr),
      photo {
        asset-> {
          _id,
          url,
          mimeType,
          extension
        },
        hotspot,
        crop
      },
      "bio": coalesce(bio[$locale], bio.fr),
      isPastor,
      order
    }
  }
`);

export async function getChurchDoctrinePage(
  locale: AppLocale,
): Promise<ChurchDoctrinePageData | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('churchDoctrinePage');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<ChurchDoctrinePageData | null>(
      CHURCH_DOCTRINE_PAGE_QUERY,
      { locale },
    );
  } catch (error) {
    console.error('Failed to fetch churchDoctrinePage from Sanity:', error);
    return null;
  }
}

export async function getChurchLeadershipPage(
  locale: AppLocale,
): Promise<ChurchLeadershipPageData | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('churchLeadershipPage');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<ChurchLeadershipPageData | null>(
      CHURCH_LEADERSHIP_PAGE_QUERY,
      { locale },
    );
  } catch (error) {
    console.error('Failed to fetch churchLeadershipPage from Sanity:', error);
    return null;
  }
}

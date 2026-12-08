import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import type { AppLocale } from '@/i18n/routing';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type { VisitPageData } from './types';

export const VISIT_PAGE_QUERY = defineQuery(`
  *[_type == "visitPage"][0] {
    _id,
    heroImage {
      asset-> {
        _id,
        url,
        mimeType,
        extension
      },
      hotspot,
      crop
    },
    "title": coalesce(title[$locale], title.fr),
    "subtitle": coalesce(subtitle[$locale], subtitle.fr),
    venueName,
    address,
    "accessNote": coalesce(accessNote[$locale], accessNote.fr),
    serviceTimes[] {
      _key,
      "day": coalesce(day[$locale], day.fr),
      time,
      "label": coalesce(label[$locale], label.fr)
    },
    googleMapsEmbedUrl,
    expectations[] {
      _key,
      "title": coalesce(title[$locale], title.fr),
      "description": coalesce(description[$locale], description.fr)
    }
  }
`);

export async function getVisitPage(
  locale: AppLocale,
): Promise<VisitPageData | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('visitPage');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<VisitPageData | null>(VISIT_PAGE_QUERY, {
      locale,
    });
  } catch (error) {
    console.error('Failed to fetch visitPage from Sanity:', error);
    return null;
  }
}

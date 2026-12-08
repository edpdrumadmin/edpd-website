import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import type { AppLocale } from '@/i18n/routing';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type { ServicesPageData } from './types';

export const SERVICES_PAGE_QUERY = defineQuery(`
  *[_type == "servicesPage"][0] {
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
    heroImages[] {
      ...,
      asset-> {
        _id,
        url,
        mimeType,
        extension
      }
    },
    "heroTitle": coalesce(heroTitle[$locale], heroTitle.fr),
    "heroSubtitle": coalesce(heroSubtitle[$locale], heroSubtitle.fr),
    services[] {
      _key,
      "title": coalesce(title[$locale], title.fr),
      "schedule": coalesce(schedule[$locale], schedule.fr),
      "subSchedule": coalesce(subSchedule[$locale], subSchedule.fr),
      format,
      "locationOrPlatform": coalesce(locationOrPlatform[$locale], locationOrPlatform.fr),
      onlinePlatform,
      contactInfo,
      meetingUrl,
      meetingId,
      accessCode,
      dialInPhone,
      iosAppUrl,
      androidAppUrl,
      "description": coalesce(description[$locale], description.fr),
      highlight
    }
  }
`);

export async function getServicesPage(
  locale: AppLocale,
): Promise<ServicesPageData | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('servicesPage');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<ServicesPageData | null>(SERVICES_PAGE_QUERY, {
      locale,
    });
  } catch (error) {
    console.error('Failed to fetch servicesPage from Sanity:', error);
    return null;
  }
}

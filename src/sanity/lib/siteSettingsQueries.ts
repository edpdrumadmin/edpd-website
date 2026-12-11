import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import type { AppLocale } from '@/i18n/routing';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type { SiteSettingsData } from './types';

export const SITE_SETTINGS_QUERY = defineQuery(`
  *[_type == "siteSettings"][0] {
    _id,
    "churchName": coalesce(churchName[$locale], churchName.fr),
    "shortTagline": coalesce(shortTagline[$locale], shortTagline.fr),
    address,
    googleMapsUrl,
    phone,
    email,
    "sundayServiceTime": coalesce(sundayServiceTime[$locale], sundayServiceTime.fr),
    "sundaySchedule": coalesce(sundaySchedule[$locale], sundaySchedule.fr),
    "parkingNote": coalesce(parkingNote[$locale], parkingNote.fr),
    socialLinks {
      facebook,
      youtube,
      instagram
    },
    announcementBanner {
      enabled,
      "text": coalesce(text[$locale], text.fr),
      "linkLabel": coalesce(linkLabel[$locale], linkLabel.fr),
      linkHref
    }
  }
`);

export async function getSiteSettings(
  locale: AppLocale,
): Promise<SiteSettingsData | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('siteSettings');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<SiteSettingsData | null>(SITE_SETTINGS_QUERY, {
      locale,
    });
  } catch (error) {
    console.error('Failed to fetch siteSettings from Sanity:', error);
    return null;
  }
}

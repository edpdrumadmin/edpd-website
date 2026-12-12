import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import type { AppLocale } from '@/i18n/routing';
import {
  DEFAULT_LIVE_ADMIN_CODE,
  normalizeLiveAdminCode,
  resolveLiveServiceState,
  type LiveServiceResolvedState,
} from '@/lib/liveService';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type { SiteSettingsData, SiteSettingsLiveService } from './types';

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
    },
    liveService {
      autoScheduleEnabled,
      manualOverride,
      manualExpiresAt,
      presets[] {
        _key,
        id,
        title {
          fr,
          en
        },
        dayOfWeek,
        startTime,
        endTime,
        fallbackDurationHours,
        durationHours,
        isActiveNow
      },
      meetingUrl,
      meetingId,
      phoneNumber,
      "_updatedAt": ^._updatedAt
    }
  }
`);

export const LIVE_SERVICE_QUERY = defineQuery(`
  *[_type == "siteSettings"][0] {
    "autoScheduleEnabled": liveService.autoScheduleEnabled,
    "manualOverride": liveService.manualOverride,
    "manualExpiresAt": liveService.manualExpiresAt,
    "presets": liveService.presets[] {
      _key,
      id,
      title {
        fr,
        en
      },
      dayOfWeek,
      startTime,
      endTime,
      fallbackDurationHours,
      durationHours,
      isActiveNow
    },
    "meetingUrl": liveService.meetingUrl,
    "meetingId": liveService.meetingId,
    "phoneNumber": liveService.phoneNumber,
    _updatedAt
  }
`);

const LIVE_ADMIN_CODE_QUERY = defineQuery(`
  *[_type == "siteSettings"][0].liveAdminCode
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

export async function getLiveService(): Promise<SiteSettingsLiveService | null> {
  'use cache';
  cacheLife('seconds');
  cacheTag('siteSettings');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client
      .withConfig({ useCdn: false })
      .fetch<SiteSettingsLiveService | null>(LIVE_SERVICE_QUERY);
  } catch (error) {
    console.error('Failed to fetch liveService from Sanity:', error);
    return null;
  }
}

export async function getLiveServiceUncached(): Promise<SiteSettingsLiveService | null> {
  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client
      .withConfig({ useCdn: false })
      .fetch<SiteSettingsLiveService | null>(LIVE_SERVICE_QUERY);
  } catch (error) {
    console.error('Failed to fetch uncached liveService from Sanity:', error);
    return null;
  }
}

export async function getConfiguredLiveAdminCode(): Promise<string> {
  const fallback = normalizeLiveAdminCode(
    process.env.LIVE_ADMIN_CODE || DEFAULT_LIVE_ADMIN_CODE,
  );

  if (!isSanityConfigured) {
    return fallback;
  }

  try {
    const sanityCode = await client
      .withConfig({ useCdn: false })
      .fetch<string | null>(LIVE_ADMIN_CODE_QUERY);
    const cleaned = sanityCode?.trim();
    return cleaned ? normalizeLiveAdminCode(cleaned) : fallback;
  } catch (error) {
    console.error('Failed to fetch liveAdminCode from Sanity:', error);
    return fallback;
  }
}

export interface LiveServiceSnapshot {
  liveService: SiteSettingsLiveService | null;
  resolved: LiveServiceResolvedState;
}

export async function getLiveServiceSnapshot(): Promise<LiveServiceSnapshot> {
  const liveService = await getLiveService();
  const resolved = resolveLiveServiceState(liveService, Date.now());
  return { liveService, resolved };
}

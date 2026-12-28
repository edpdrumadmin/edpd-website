import { resolveLiveServiceState } from '@/lib/liveService';
import {
  type BilingualText,
  MOBILE_PUBLIC_SITE_SETTINGS_PROJECTION,
  mobileJsonResponse,
  mobileOptionsResponse,
  type RawBilingualText,
  resolveMobileImage,
  toBilingualText,
} from '@/lib/mobileApi';
import {
  DEFAULT_SPECIAL_EVENTS,
  isSpecialEventExpired,
  type SpecialEventTheme,
} from '@/lib/specialEvents';
import { isSanityConfigured } from '@/sanity/env';
import { client } from '@/sanity/lib/client';
import type { SanityHeroImage, SiteSettingsLiveService } from '@/sanity/lib/types';

interface RawMobileSiteSettings {
  _id?: string;
  churchName?: RawBilingualText | null;
  shortTagline?: RawBilingualText | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  phone?: string | null;
  email?: string | null;
  sundayServiceTime?: RawBilingualText | null;
  sundaySchedule?: RawBilingualText | null;
  parkingNote?: RawBilingualText | null;
  socialLinks?: {
    facebook?: string | null;
    youtube?: string | null;
    instagram?: string | null;
  } | null;
  announcementBanner?: {
    enabled?: boolean | null;
    text?: RawBilingualText | null;
    linkLabel?: RawBilingualText | null;
    linkHref?: string | null;
  } | null;
  liveService?: SiteSettingsLiveService | null;
}

interface RawMobileSpecialEvent {
  _key?: string | null;
  isActive?: boolean | null;
  replaceHeroSlider?: boolean | null;
  theme?: string | null;
  badge?: RawBilingualText | null;
  title?: RawBilingualText | null;
  description?: RawBilingualText | null;
  scripture?: RawBilingualText | null;
  location?: string | null;
  image?: SanityHeroImage | null;
  startDateTime?: string | null;
  endDateTime?: string | null;
  expiresAt?: string | null;
  ctaLabel?: RawBilingualText | null;
  ctaHref?: string | null;
}

interface MobileHomeQueryResult {
  siteSettings?: RawMobileSiteSettings | null;
  homePage?: {
    _id?: string;
    specialEvents?: RawMobileSpecialEvent[] | null;
  } | null;
}

export interface MobileSpecialEvent {
  id: string;
  isActive: boolean;
  replaceHeroSlider: boolean;
  theme: SpecialEventTheme;
  badge: BilingualText | null;
  title: BilingualText | null;
  description: BilingualText | null;
  scripture: BilingualText | null;
  location: string | null;
  imageUrl: string | null;
  imageIsGif: boolean;
  imageObjectPosition: string;
  startDateTime: string | null;
  endDateTime: string | null;
  expiresAt: string;
  ctaLabel: BilingualText | null;
  ctaHref: string | null;
}

const MOBILE_HOME_QUERY = `{
  "siteSettings": *[_type == "siteSettings"][0] ${MOBILE_PUBLIC_SITE_SETTINGS_PROJECTION},
  "homePage": *[_type == "homePage"][0] {
    _id,
    specialEvents[] {
      _key,
      "isActive": coalesce(isActive, true),
      "replaceHeroSlider": coalesce(replaceHeroSlider, true),
      "theme": coalesce(theme, "warm"),
      badge { fr, en },
      title { fr, en },
      description { fr, en },
      scripture { fr, en },
      location,
      image {
        asset-> {
          _id,
          url,
          mimeType,
          extension
        },
        hotspot,
        crop
      },
      startDateTime,
      endDateTime,
      expiresAt,
      ctaLabel { fr, en },
      ctaHref
    }
  }
}`;

export async function OPTIONS() {
  return mobileOptionsResponse();
}

export async function GET() {
  if (!isSanityConfigured) {
    return mobileJsonResponse(
      { ok: false, error: 'sanity_unconfigured' },
      { status: 503 },
    );
  }

  try {
    const data = await client
      .withConfig({ useCdn: false })
      .fetch<MobileHomeQueryResult>(MOBILE_HOME_QUERY);

    const nowMs = Date.now();
    const rawSettings = data?.siteSettings ?? null;
    const liveService = rawSettings?.liveService ?? null;
    const resolvedLiveService = resolveLiveServiceState(liveService, nowMs);

    const hasStoredEvents = Array.isArray(data?.homePage?.specialEvents);
    const specialEvents: MobileSpecialEvent[] = hasStoredEvents
      ? (data?.homePage?.specialEvents ?? [])
          .filter((item) => {
            if (!item || item.isActive === false) return false;
            const hasTitle = Boolean(
              item.title?.fr?.trim() || item.title?.en?.trim(),
            );
            if (!hasTitle || !item.expiresAt?.trim()) return false;
            return !isSpecialEventExpired(item.expiresAt, nowMs);
          })
          .map((item, idx) => {
            const media = resolveMobileImage(item.image);
            return {
              id: item._key?.trim() || `special-event-${idx}`,
              isActive: item.isActive !== false,
              replaceHeroSlider: item.replaceHeroSlider !== false,
              theme: item.theme === 'nocturnal' ? 'nocturnal' : 'warm',
              badge: toBilingualText(item.badge),
              title: toBilingualText(item.title),
              description: toBilingualText(item.description),
              scripture: toBilingualText(item.scripture),
              location: item.location?.trim() || null,
              imageUrl: media.imageUrl,
              imageIsGif: media.imageIsGif,
              imageObjectPosition: media.imageObjectPosition,
              startDateTime: item.startDateTime?.trim() || null,
              endDateTime: item.endDateTime?.trim() || null,
              expiresAt: item.expiresAt?.trim() || '',
              ctaLabel: toBilingualText(item.ctaLabel),
              ctaHref: item.ctaHref?.trim() || null,
            };
          })
      : DEFAULT_SPECIAL_EVENTS.filter(
          (item) =>
            item.isActive && !isSpecialEventExpired(item.expiresAt, nowMs),
        ).map((item) => ({
          id: item._key,
          isActive: item.isActive,
          replaceHeroSlider: item.replaceHeroSlider,
          theme: item.theme,
          badge: toBilingualText(item.badge),
          title: toBilingualText(item.title),
          description: toBilingualText(item.description),
          scripture: toBilingualText(item.scripture),
          location: item.location.trim() || null,
          imageUrl: item.imageUrl,
          imageIsGif: false,
          imageObjectPosition: '50% 50%',
          startDateTime: item.startDateTime || null,
          endDateTime: item.endDateTime || null,
          expiresAt: item.expiresAt,
          ctaLabel: toBilingualText(item.ctaLabel),
          ctaHref: item.ctaHref.trim() || null,
        }));

    return mobileJsonResponse({
      ok: true,
      siteSettings: rawSettings,
      resolvedLiveService,
      specialEvents,
    });
  } catch (error) {
    console.error('[api/mobile/home] GET error:', error);
    return mobileJsonResponse(
      { ok: false, error: 'fetch_failed' },
      { status: 500 },
    );
  }
}

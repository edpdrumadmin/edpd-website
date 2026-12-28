import 'server-only';
import { NextResponse } from 'next/server';
import { resolveHeroMedia } from '@/sanity/lib/heroImageHelper';
import type { SanityHeroImage } from '@/sanity/lib/types';

export const PUBLIC_MOBILE_CACHE_CONTROL =
  'public, s-maxage=60, stale-while-revalidate=300';

export const PRIVATE_MOBILE_CACHE_CONTROL = 'private, no-store';

export const MOBILE_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function mobileJsonResponse<T>(
  data: T,
  options: {
    status?: number;
    cacheControl?: string;
  } = {},
): NextResponse<T> {
  return NextResponse.json(data, {
    status: options.status ?? 200,
    headers: {
      'Cache-Control': options.cacheControl ?? PUBLIC_MOBILE_CACHE_CONTROL,
      ...MOBILE_CORS_HEADERS,
    },
  });
}

export function mobileOptionsResponse(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: MOBILE_CORS_HEADERS,
  });
}

export interface BilingualText {
  fr: string | null;
  en: string | null;
}

export interface RawBilingualText {
  fr?: string | null;
  en?: string | null;
}

export function toBilingualText(
  raw?: RawBilingualText | string | null,
): BilingualText | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const cleaned = raw.trim();
    return cleaned ? { fr: cleaned, en: cleaned } : null;
  }
  const fr = raw.fr?.trim() || null;
  const en = raw.en?.trim() || null;
  if (!fr && !en) return null;
  return { fr, en };
}

export function resolveMobileImage(image?: SanityHeroImage | null): {
  imageUrl: string | null;
  imageIsGif: boolean;
  imageObjectPosition: string;
} {
  const media = resolveHeroMedia(image);
  if (media?.url) {
    return {
      imageUrl: media.url,
      imageIsGif: media.isGif,
      imageObjectPosition: media.objectPosition,
    };
  }

  const fallbackAssetUrl =
    image?.asset &&
    typeof image.asset === 'object' &&
    'url' in image.asset &&
    typeof image.asset.url === 'string'
      ? image.asset.url.trim() || null
      : null;

  return {
    imageUrl: fallbackAssetUrl,
    imageIsGif: false,
    imageObjectPosition: '50% 50%',
  };
}

/**
 * Strictly public `siteSettings` GROQ projection (never selects secrets or access codes).
 */
export const MOBILE_PUBLIC_SITE_SETTINGS_PROJECTION = `{
  _id,
  churchName {
    fr,
    en
  },
  shortTagline {
    fr,
    en
  },
  address,
  googleMapsUrl,
  phone,
  email,
  sundayServiceTime {
    fr,
    en
  },
  sundaySchedule {
    fr,
    en
  },
  parkingNote {
    fr,
    en
  },
  socialLinks {
    facebook,
    youtube,
    instagram
  },
  announcementBanner {
    enabled,
    text {
      fr,
      en
    },
    linkLabel {
      fr,
      en
    },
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
}`;

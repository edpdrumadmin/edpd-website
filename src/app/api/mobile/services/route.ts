import {
  MOBILE_PUBLIC_SITE_SETTINGS_PROJECTION,
  mobileJsonResponse,
  mobileOptionsResponse,
  type RawBilingualText,
  resolveMobileImage,
} from '@/lib/mobileApi';
import { isSanityConfigured } from '@/sanity/env';
import { client } from '@/sanity/lib/client';
import type { SanityHeroImage } from '@/sanity/lib/types';

interface RawMobileServiceItem {
  _key?: string;
  title?: RawBilingualText | null;
  schedule?: RawBilingualText | null;
  subSchedule?: RawBilingualText | null;
  format?: string | null;
  locationOrPlatform?: RawBilingualText | null;
  onlinePlatform?: string | null;
  contactInfo?: string | null;
  meetingUrl?: string | null;
  meetingId?: string | null;
  accessCode?: string | null;
  dialInPhone?: string | null;
  iosAppUrl?: string | null;
  androidAppUrl?: string | null;
  description?: RawBilingualText | null;
  highlight?: boolean | null;
}

interface RawMobileServicesPage {
  _id?: string;
  heroImage?: SanityHeroImage | null;
  heroImages?: SanityHeroImage[] | null;
  heroTitle?: RawBilingualText | null;
  heroSubtitle?: RawBilingualText | null;
  services?: RawMobileServiceItem[] | null;
}

interface RawMobileVisitPage {
  _id?: string;
  heroImage?: SanityHeroImage | null;
  title?: RawBilingualText | null;
  subtitle?: RawBilingualText | null;
  venueName?: string | null;
  address?: string | null;
  accessNote?: RawBilingualText | null;
  serviceTimes?: Array<{
    _key?: string;
    day?: RawBilingualText | null;
    time?: string | null;
    label?: RawBilingualText | null;
  }> | null;
  googleMapsEmbedUrl?: string | null;
  expectations?: Array<{
    _key?: string;
    title?: RawBilingualText | null;
    description?: RawBilingualText | null;
  }> | null;
}

interface MobileServicesQueryResult {
  siteSettings?: Record<string, unknown> | null;
  servicesPage?: RawMobileServicesPage | null;
  visitPage?: RawMobileVisitPage | null;
}

const MOBILE_SERVICES_QUERY = `{
  "siteSettings": *[_type == "siteSettings"][0] ${MOBILE_PUBLIC_SITE_SETTINGS_PROJECTION},
  "servicesPage": *[_type == "servicesPage"][0] {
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
    heroTitle { fr, en },
    heroSubtitle { fr, en },
    services[] {
      _key,
      title { fr, en },
      schedule { fr, en },
      subSchedule { fr, en },
      format,
      locationOrPlatform { fr, en },
      onlinePlatform,
      contactInfo,
      meetingUrl,
      meetingId,
      accessCode,
      dialInPhone,
      iosAppUrl,
      androidAppUrl,
      description { fr, en },
      highlight
    }
  },
  "visitPage": *[_type == "visitPage"][0] {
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
    title { fr, en },
    subtitle { fr, en },
    venueName,
    address,
    accessNote { fr, en },
    serviceTimes[] {
      _key,
      day { fr, en },
      time,
      label { fr, en }
    },
    googleMapsEmbedUrl,
    expectations[] {
      _key,
      title { fr, en },
      description { fr, en }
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
      .fetch<MobileServicesQueryResult>(MOBILE_SERVICES_QUERY);

    const rawServicesPage = data?.servicesPage ?? null;
    const rawVisitPage = data?.visitPage ?? null;

    const servicesHeroMedia = resolveMobileImage(rawServicesPage?.heroImage);
    const servicesHeroImageUrls = (rawServicesPage?.heroImages ?? [])
      .map((img) => resolveMobileImage(img).imageUrl)
      .filter((url): url is string => Boolean(url));

    const visitHeroMedia = resolveMobileImage(rawVisitPage?.heroImage);

    return mobileJsonResponse({
      ok: true,
      siteSettings: data?.siteSettings ?? null,
      servicesPage: rawServicesPage
        ? {
            _id: rawServicesPage._id,
            heroImageUrl: servicesHeroMedia.imageUrl,
            heroImageUrls: servicesHeroImageUrls,
            heroTitle: rawServicesPage.heroTitle ?? null,
            heroSubtitle: rawServicesPage.heroSubtitle ?? null,
            services: rawServicesPage.services ?? [],
          }
        : null,
      visitPage: rawVisitPage
        ? {
            _id: rawVisitPage._id,
            heroImageUrl: visitHeroMedia.imageUrl,
            title: rawVisitPage.title ?? null,
            subtitle: rawVisitPage.subtitle ?? null,
            venueName: rawVisitPage.venueName ?? null,
            address: rawVisitPage.address ?? null,
            accessNote: rawVisitPage.accessNote ?? null,
            serviceTimes: rawVisitPage.serviceTimes ?? [],
            googleMapsEmbedUrl: rawVisitPage.googleMapsEmbedUrl ?? null,
            expectations: rawVisitPage.expectations ?? [],
          }
        : null,
    });
  } catch (error) {
    console.error('[api/mobile/services] GET error:', error);
    return mobileJsonResponse(
      { ok: false, error: 'fetch_failed' },
      { status: 500 },
    );
  }
}

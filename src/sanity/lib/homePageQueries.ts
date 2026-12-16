import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import type { AppLocale } from '@/i18n/routing';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type { HomePageData } from './types';

export const HOME_PAGE_QUERY = defineQuery(`
  *[_type == "homePage"][0] {
    _id,
    heroSlides[] {
      _key,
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
      mobileImage {
        asset-> {
          _id,
          url,
          mimeType,
          extension
        },
        hotspot,
        crop
      },
      "visibility": coalesce(visibility, "all"),
      "badge": coalesce(badge[$locale], badge.fr),
      "title": coalesce(title[$locale], title.fr),
      "subtitle": coalesce(subtitle[$locale], subtitle.fr),
      "ctaLabel": coalesce(ctaLabel[$locale], ctaLabel.fr),
      ctaHref
    },
    specialEvents[] {
      _key,
      "isActive": coalesce(isActive, true),
      "replaceHeroSlider": coalesce(replaceHeroSlider, true),
      "theme": coalesce(theme, "warm"),
      "badge": coalesce(badge[$locale], badge.fr),
      "title": coalesce(title[$locale], title.fr),
      "description": coalesce(description[$locale], description.fr),
      "scripture": coalesce(scripture[$locale], scripture.fr),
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
      "ctaLabel": coalesce(ctaLabel[$locale], ctaLabel.fr),
      ctaHref
    },
    pastorsSection {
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
      "eyebrow": coalesce(eyebrow[$locale], eyebrow.fr),
      names,
      "title": coalesce(title[$locale], title.fr),
      "bio": coalesce(bio[$locale], bio.fr)
    }
  }
`);

export async function getHomePage(
  locale: AppLocale,
): Promise<HomePageData | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('homePage');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<HomePageData | null>(HOME_PAGE_QUERY, {
      locale,
    });
  } catch (error) {
    console.error('Failed to fetch homePage from Sanity:', error);
    return null;
  }
}

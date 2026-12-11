import { cacheLife, cacheTag } from 'next/cache';
import { defineQuery } from 'next-sanity';
import type { AppLocale } from '@/i18n/routing';
import { isSanityConfigured } from '../env';
import { client } from './client';
import type { DonationPageData } from './types';

export const DONATION_PAGE_QUERY = defineQuery(`
  *[_type == "donationPage"][0] {
    _id,
    "title": coalesce(title[$locale], title.fr),
    "subtitle": coalesce(subtitle[$locale], subtitle.fr),
    "bibleVerse": coalesce(bibleVerse[$locale], bibleVerse.fr),
    interacEnabled,
    interacEmail,
    "interacInstructions": coalesce(interacInstructions[$locale], interacInstructions.fr),
    "localProjectEnabled": coalesce(localProjectEnabled, buildingProjectEnabled),
    "localProjectTitle": coalesce(localProjectTitle[$locale], localProjectTitle.fr, buildingProjectTitle[$locale], buildingProjectTitle.fr),
    "localProjectDescription": coalesce(localProjectDescription[$locale], localProjectDescription.fr, buildingProjectDescription[$locale], buildingProjectDescription.fr),
    localProjectPaypalUrl,
    "localProjectPaypalLabel": coalesce(localProjectPaypalLabel[$locale], localProjectPaypalLabel.fr),
    "localProjectInteracMemo": coalesce(localProjectInteracMemo[$locale], localProjectInteracMemo.fr, buildingInteracMemo),
    buildingProjectEnabled,
    "buildingProjectTitle": coalesce(buildingProjectTitle[$locale], buildingProjectTitle.fr),
    "buildingProjectDescription": coalesce(buildingProjectDescription[$locale], buildingProjectDescription.fr),
    buildingInteracMemo,
    buildingGoalAmount,
    buildingRaisedAmount,
    showBuildingProgress,
    cardDonationEnabled,
    cardDonationProvider,
    cardDonationUrl,
    "taxReceiptNote": coalesce(taxReceiptNote[$locale], taxReceiptNote.fr)
  }
`);

export async function getDonationPage(
  locale: AppLocale,
): Promise<DonationPageData | null> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
  cacheTag('donationPage');

  if (!isSanityConfigured) {
    return null;
  }

  try {
    return await client.fetch<DonationPageData | null>(DONATION_PAGE_QUERY, {
      locale,
    });
  } catch (error) {
    console.error('Failed to fetch donationPage from Sanity:', error);
    return null;
  }
}

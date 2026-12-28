import {
  MOBILE_PUBLIC_SITE_SETTINGS_PROJECTION,
  mobileJsonResponse,
  mobileOptionsResponse,
  type RawBilingualText,
  toBilingualText,
} from '@/lib/mobileApi';
import { isSanityConfigured } from '@/sanity/env';
import { client } from '@/sanity/lib/client';

interface RawMobileDonationPage {
  _id?: string;
  title?: RawBilingualText | null;
  subtitle?: RawBilingualText | null;
  bibleVerse?: RawBilingualText | null;
  interacEnabled?: boolean | null;
  interacEmail?: string | null;
  interacInstructions?: RawBilingualText | null;
  localProjectEnabled?: boolean | null;
  localProjectTitle?: RawBilingualText | null;
  localProjectDescription?: RawBilingualText | null;
  localProjectPaypalUrl?: string | null;
  localProjectPaypalLabel?: RawBilingualText | null;
  localProjectInteracMemo?: RawBilingualText | string | null;
  buildingProjectEnabled?: boolean | null;
  buildingProjectTitle?: RawBilingualText | null;
  buildingProjectDescription?: RawBilingualText | null;
  buildingInteracMemo?: string | null;
  buildingGoalAmount?: number | null;
  buildingRaisedAmount?: number | null;
  showBuildingProgress?: boolean | null;
  cardDonationEnabled?: boolean | null;
  cardDonationProvider?: string | null;
  cardDonationUrl?: string | null;
  taxReceiptNote?: RawBilingualText | null;
}

interface MobileDonsQueryResult {
  donationPage?: RawMobileDonationPage | null;
  siteSettings?: Record<string, unknown> | null;
}

const MOBILE_DONS_QUERY = `{
  "donationPage": *[_type == "donationPage"][0] {
    _id,
    title { fr, en },
    subtitle { fr, en },
    bibleVerse { fr, en },
    interacEnabled,
    interacEmail,
    interacInstructions { fr, en },
    localProjectEnabled,
    localProjectTitle { fr, en },
    localProjectDescription { fr, en },
    localProjectPaypalUrl,
    localProjectPaypalLabel { fr, en },
    localProjectInteracMemo { fr, en },
    buildingProjectEnabled,
    buildingProjectTitle { fr, en },
    buildingProjectDescription { fr, en },
    buildingInteracMemo,
    buildingGoalAmount,
    buildingRaisedAmount,
    showBuildingProgress,
    cardDonationEnabled,
    cardDonationProvider,
    cardDonationUrl,
    taxReceiptNote { fr, en }
  },
  "siteSettings": *[_type == "siteSettings"][0] ${MOBILE_PUBLIC_SITE_SETTINGS_PROJECTION}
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
      .fetch<MobileDonsQueryResult>(MOBILE_DONS_QUERY);

    const rawDonate = data?.donationPage ?? null;
    const donationPage = rawDonate
      ? {
          _id: rawDonate._id,
          title: toBilingualText(rawDonate.title),
          subtitle: toBilingualText(rawDonate.subtitle),
          bibleVerse: toBilingualText(rawDonate.bibleVerse),
          interacEnabled: rawDonate.interacEnabled ?? null,
          interacEmail: rawDonate.interacEmail?.trim() || null,
          interacInstructions: toBilingualText(rawDonate.interacInstructions),
          localProjectEnabled:
            rawDonate.localProjectEnabled ??
            rawDonate.buildingProjectEnabled ??
            null,
          localProjectTitle:
            toBilingualText(rawDonate.localProjectTitle) ??
            toBilingualText(rawDonate.buildingProjectTitle),
          localProjectDescription:
            toBilingualText(rawDonate.localProjectDescription) ??
            toBilingualText(rawDonate.buildingProjectDescription),
          localProjectPaypalUrl:
            rawDonate.localProjectPaypalUrl?.trim() || null,
          localProjectPaypalLabel: toBilingualText(
            rawDonate.localProjectPaypalLabel,
          ),
          localProjectInteracMemo:
            toBilingualText(rawDonate.localProjectInteracMemo) ??
            toBilingualText(rawDonate.buildingInteracMemo),
          buildingGoalAmount: rawDonate.buildingGoalAmount ?? null,
          buildingRaisedAmount: rawDonate.buildingRaisedAmount ?? null,
          showBuildingProgress: rawDonate.showBuildingProgress ?? null,
          cardDonationEnabled: rawDonate.cardDonationEnabled ?? null,
          cardDonationProvider: rawDonate.cardDonationProvider ?? null,
          cardDonationUrl: rawDonate.cardDonationUrl?.trim() || null,
          taxReceiptNote: toBilingualText(rawDonate.taxReceiptNote),
        }
      : null;

    return mobileJsonResponse({
      ok: true,
      donationPage,
      donatePage: donationPage,
      siteSettings: data?.siteSettings ?? null,
    });
  } catch (error) {
    console.error('[api/mobile/dons] GET error:', error);
    return mobileJsonResponse(
      { ok: false, error: 'fetch_failed' },
      { status: 500 },
    );
  }
}

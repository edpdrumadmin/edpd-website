import {
  mobileJsonResponse,
  mobileOptionsResponse,
} from '@/lib/mobileApi';
import { isSanityConfigured } from '@/sanity/env';
import { client } from '@/sanity/lib/client';
import type { PublicChantsPlan } from '@/sanity/lib/types';

// Strictly projects public congregation song blocks only — never selects leader,
// choristers, backup, musical keys, dressCode, or liturgy blocks.
const MOBILE_PUBLIC_CHANTS_QUERY = `
  *[_type == "worshipPlan" && isPublished != false] | order(date desc)[0] {
    _id,
    date,
    title,
    "songBlocks": orderOfService[_type == "songBlock"] {
      _key,
      momentLabel,
      songs[] {
        _key,
        song-> {
          _id,
          title,
          language,
          hymnBook,
          hymnNumber,
          worshipCategory,
          lyrics
        }
      }
    }
  }
`;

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
    const plan = await client
      .withConfig({ useCdn: false })
      .fetch<PublicChantsPlan | null>(MOBILE_PUBLIC_CHANTS_QUERY);

    const songBlocks = (plan?.songBlocks ?? [])
      .map((block) => ({
        ...block,
        songs: (block.songs ?? []).filter((entry) => Boolean(entry?.song)),
      }))
      .filter((block) => block.songs.length > 0);

    return mobileJsonResponse({
      ok: true,
      plan: plan
        ? {
            _id: plan._id,
            date: plan.date,
            title: plan.title ?? null,
            songBlocks,
          }
        : null,
    });
  } catch (error) {
    console.error('[api/mobile/chants] GET error:', error);
    return mobileJsonResponse(
      { ok: false, error: 'fetch_failed' },
      { status: 500 },
    );
  }
}

import type { NextRequest } from 'next/server';
import { hasValidMemberOrAdminRequest } from '@/lib/memberToken';
import {
  mobileJsonResponse,
  mobileOptionsResponse,
  PRIVATE_MOBILE_CACHE_CONTROL,
} from '@/lib/mobileApi';
import { isSanityConfigured } from '@/sanity/env';
import { client } from '@/sanity/lib/client';
import type { SundayProgram, WorshipPlan } from '@/sanity/lib/types';

const WORSHIP_PLAN_PROJECTION = `{
  _id,
  date,
  "slug": slug.current,
  title,
  isPublished,
  "leader": coalesce(leader->name, leader),
  "choristers": choristers[]{ "name": coalesce(@->name, @) }.name,
  "backup": backup[]{ "name": coalesce(@->name, @) }.name,
  adorationKey,
  kompaKey,
  dressCode {
    isFreeChoice,
    colors[] {
      _key,
      preset,
      customName,
      customHex
    },
    variantNote
  },
  orderOfService[] {
    _key,
    _type,
    _type == "songBlock" => {
      momentLabel,
      blockKey,
      songs[] {
        _key,
        customKey,
        song-> {
          _id,
          title,
          language,
          hymnBook,
          hymnNumber,
          worshipCategory,
          defaultKey,
          lyrics
        }
      }
    },
    _type == "liturgyBlock" => {
      type,
      person,
      scriptureReference,
      bibleVersion,
      customBibleVersion,
      scriptureText
    }
  },
  holyCommunion {
    enabled,
    officiant,
    scripture,
    notes,
    items[] {
      _key,
      _type,
      _type == "songBlock" => {
        momentLabel,
        blockKey,
        songs[] {
          _key,
          customKey,
          song-> {
            _id,
            title,
            language,
            hymnBook,
            hymnNumber,
            worshipCategory,
            defaultKey,
            lyrics
          }
        }
      },
      _type == "liturgyBlock" => {
        type,
        person,
        scriptureReference,
        bibleVersion,
        customBibleVersion,
        scriptureText
      }
    },
    songs[] {
      _key,
      "key": coalesce(key, customKey),
      song-> {
        _id,
        title,
        language,
        hymnBook,
        hymnNumber,
        worshipCategory,
        defaultKey,
        lyrics
      }
    }
  }
}`;

const SUNDAY_PROGRAM_PROJECTION = `{
  _id,
  serviceDate,
  isPublished,
  yearTheme,
  subject,
  readingText,
  baseText,
  preacher,
  announcements,
  serviceSchedule[] {
    _key,
    startTime,
    endTime,
    timeRange,
    role,
    person,
    notes
  },
  includeCommunion,
  communionSchedule[] {
    _key,
    startTime,
    endTime,
    timeRange,
    role,
    person,
    notes
  }
}`;

const MOBILE_CULTE_QUERY = `{
  "worshipPlan": select(
    $hasPlanId => *[_type == "worshipPlan" && isPublished != false && (_id == $planId || date == $planId || slug.current == $planId)][0] ${WORSHIP_PLAN_PROJECTION},
    *[_type == "worshipPlan" && defined(date) && isPublished != false] | order(date desc)[0] ${WORSHIP_PLAN_PROJECTION}
  ),
  "sundayProgram": select(
    $hasProgramId => *[_type == "sundayProgram" && isPublished != false && (_id == $programId || serviceDate == $programId)][0] ${SUNDAY_PROGRAM_PROJECTION},
    *[_type == "sundayProgram" && isPublished != false] | order(serviceDate desc)[0] ${SUNDAY_PROGRAM_PROJECTION}
  ),
  "planArchives": *[_type == "worshipPlan" && defined(date) && isPublished != false] | order(date desc)[0...20] {
    "id": _id,
    _id,
    date,
    title,
    "leader": coalesce(leader->name, leader)
  },
  "programArchives": *[_type == "sundayProgram" && defined(serviceDate) && isPublished != false] | order(serviceDate desc)[0...20] {
    "id": _id,
    _id,
    "date": serviceDate,
    serviceDate,
    "title": subject,
    subject,
    preacher,
    includeCommunion
  }
}`;

interface MobileCultePlanArchive {
  id: string;
  _id: string;
  date: string;
  title?: string | null;
  leader?: string | null;
}

interface MobileCulteProgramArchive {
  id: string;
  _id: string;
  date: string;
  serviceDate: string;
  title?: string | null;
  subject?: string | null;
  preacher?: string | null;
  includeCommunion?: boolean | null;
}

interface MobileCulteQueryResult {
  worshipPlan?: WorshipPlan | null;
  sundayProgram?: SundayProgram | null;
  planArchives?: MobileCultePlanArchive[] | null;
  programArchives?: MobileCulteProgramArchive[] | null;
}

export async function OPTIONS() {
  return mobileOptionsResponse();
}

export async function GET(request: NextRequest) {
  if (!hasValidMemberOrAdminRequest(request)) {
    return mobileJsonResponse(
      { ok: false, error: 'unauthorized' },
      { status: 401, cacheControl: PRIVATE_MOBILE_CACHE_CONTROL },
    );
  }

  if (!isSanityConfigured) {
    return mobileJsonResponse(
      { ok: false, error: 'sanity_unconfigured' },
      { status: 503, cacheControl: PRIVATE_MOBILE_CACHE_CONTROL },
    );
  }

  const searchParams = request.nextUrl.searchParams;
  const planId = searchParams.get('planId')?.trim().slice(0, 128) || '';
  const programId = searchParams.get('programId')?.trim().slice(0, 128) || '';

  try {
    const data = await client
      .withConfig({ useCdn: false })
      .fetch<MobileCulteQueryResult>(MOBILE_CULTE_QUERY, {
        hasPlanId: Boolean(planId),
        planId,
        hasProgramId: Boolean(programId),
        programId,
      });

    return mobileJsonResponse(
      {
        ok: true,
        worshipPlan: data?.worshipPlan ?? null,
        sundayProgram: data?.sundayProgram ?? null,
        planArchives: data?.planArchives ?? [],
        programArchives: data?.programArchives ?? [],
      },
      { cacheControl: PRIVATE_MOBILE_CACHE_CONTROL },
    );
  } catch (error) {
    console.error('[api/mobile/culte] GET error:', error);
    return mobileJsonResponse(
      { ok: false, error: 'fetch_failed' },
      { status: 500, cacheControl: PRIVATE_MOBILE_CACHE_CONTROL },
    );
  }
}

import { randomUUID } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import {
  canAccessWorshipAdmin,
  getAdminSessionFromCookies,
} from '@/lib/adminAuth';
import {
  computeLeadersHistory,
  enrichSongsWithUsageHistory,
  type SongHistoryPlanInput,
} from '@/lib/songHistory';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';
import type {
  DressCode,
  OrderOfServiceItem,
  Song,
  WorshipPlan,
} from '@/sanity/lib/types';

interface WorshipMemberDoc {
  _id: string;
  name: string;
  roles?: string[] | null;
}

interface WorshipPlanWritePayload {
  _id?: unknown;
  date?: unknown;
  title?: unknown;
  isPublished?: unknown;
  leader?: unknown;
  choristers?: unknown;
  backup?: unknown;
  adorationKey?: unknown;
  kompaKey?: unknown;
  dressCode?: unknown;
  orderOfService?: unknown;
  holyCommunion?: unknown;
}

const ADMIN_WORSHIP_DATA_QUERY = `{
  "plans": *[_type == "worshipPlan" && defined(date)] | order(date desc)[0...20] {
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
  },
  "songs": *[_type == "song" && defined(title)] | order(title asc, hymnNumber asc) {
    _id,
    title,
    language,
    hymnBook,
    hymnNumber,
    worshipCategory,
    defaultKey,
    lyrics
  },
  "historyPlans": *[_type == "worshipPlan" && isPublished != false && defined(date)] | order(date desc) {
    _id,
    date,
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
    "orderOfService": orderOfService[_type == "songBlock"] {
      _key,
      _type,
      momentLabel,
      blockKey,
      songs[] {
        _key,
        customKey,
        song-> {
          _id,
          title,
          hymnBook,
          hymnNumber,
          defaultKey
        }
      }
    },
    holyCommunion {
      enabled,
      "items": items[_type == "songBlock"] {
        _key,
        _type,
        momentLabel,
        blockKey,
        songs[] {
          _key,
          customKey,
          song-> {
            _id,
            title,
            hymnBook,
            hymnNumber,
            defaultKey
          }
        }
      },
      songs[] {
        _key,
        "key": coalesce(key, customKey),
        song-> {
          _id,
          title,
          hymnBook,
          hymnNumber,
          defaultKey
        }
      }
    }
  },
  "members": *[_type == "worshipMember" && active != false] | order(name asc) {
    _id,
    name,
    roles
  }
}`;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_LITURGY_TYPES = new Set([
  'invocation',
  'scripture',
  'communion_scripture',
  'sermon',
  'other',
]);

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function makeKey(): string {
  return randomUUID().replace(/-/g, '').slice(0, 12);
}

function createSanityClient(token?: string) {
  return createClient({
    projectId: projectId || 'missing-project-id',
    dataset,
    apiVersion,
    useCdn: false,
    token,
  });
}

async function authorizeWorshipRequest() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return {
      error: NextResponse.json(
        { ok: false, error: 'unauthorized' },
        { status: 401 },
      ),
    };
  }
  if (!canAccessWorshipAdmin(session.role)) {
    return {
      error: NextResponse.json(
        { ok: false, error: 'forbidden' },
        { status: 403 },
      ),
    };
  }
  return { session };
}

export async function GET() {
  const auth = await authorizeWorshipRequest();
  if (auth.error) return auth.error;

  if (!isSanityConfigured || !projectId) {
    return NextResponse.json({
      ok: true,
      plans: [],
      songs: [],
      members: [],
      leadersHistory: [],
    });
  }

  try {
    const token =
      process.env.SANITY_API_WRITE_TOKEN?.trim() ||
      process.env.SANITY_API_READ_TOKEN?.trim();
    const readClient = createSanityClient(token);

    const data = await readClient.fetch<{
      plans?: WorshipPlan[];
      songs?: Song[];
      historyPlans?: SongHistoryPlanInput[];
      members?: WorshipMemberDoc[];
    }>(ADMIN_WORSHIP_DATA_QUERY);

    const plans = data?.plans ?? [];
    const historySource = data?.historyPlans ?? plans;
    const enrichedSongs = enrichSongsWithUsageHistory(
      data?.songs ?? [],
      historySource,
    );
    const leadersHistory = computeLeadersHistory(historySource);

    return NextResponse.json({
      ok: true,
      plans,
      songs: enrichedSongs,
      members: data?.members ?? [],
      leadersHistory,
    });
  } catch (error) {
    console.error('[api/admin/worship] GET error:', error);
    return NextResponse.json(
      { ok: false, error: 'fetch_failed' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await authorizeWorshipRequest();
  if (auth.error) return auth.error;

  const sanityWriteToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  if (!sanityWriteToken || !isSanityConfigured || !projectId) {
    return NextResponse.json(
      { ok: false, error: 'sanity_write_unconfigured' },
      { status: 503 },
    );
  }

  let payload: WorshipPlanWritePayload;
  try {
    payload = (await request.json()) as WorshipPlanWritePayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_json' },
      { status: 400 },
    );
  }

  const existingId = cleanString(payload._id, 120);
  const date = cleanString(payload.date, 20);
  const title = cleanString(payload.title, 180);
  const isPublished =
    typeof payload.isPublished === 'boolean' ? payload.isPublished : true;
  const leaderName = cleanString(payload.leader, 120);
  const adorationKey = cleanString(payload.adorationKey, 24);
  const kompaKey = cleanString(payload.kompaKey, 24);

  if (!ISO_DATE_REGEX.test(date)) {
    return NextResponse.json(
      { ok: false, error: 'invalid_date' },
      { status: 400 },
    );
  }

  if (!leaderName) {
    return NextResponse.json(
      { ok: false, error: 'missing_leader' },
      { status: 400 },
    );
  }

  const rawChoristers = Array.isArray(payload.choristers)
    ? payload.choristers
        .map((item) => cleanString(item, 120))
        .filter(Boolean)
    : [];
  const rawBackup = Array.isArray(payload.backup)
    ? payload.backup.map((item) => cleanString(item, 120)).filter(Boolean)
    : [];

  // Normalize dressCode
  const rawDressCode =
    payload.dressCode && typeof payload.dressCode === 'object'
      ? (payload.dressCode as DressCode)
      : null;
  const isFreeChoice = Boolean(rawDressCode?.isFreeChoice);
  const dressColors = !isFreeChoice && Array.isArray(rawDressCode?.colors)
    ? rawDressCode.colors
        .slice(0, 3)
        .map((c) => {
          const preset = cleanString(c?.preset, 40);
          if (!preset) return null;
          const customName = cleanString(c?.customName, 60);
          const customHex = cleanString(c?.customHex, 16);
          return {
            _type: 'outfitColor',
            _key: cleanString(c?._key, 40) || makeKey(),
            preset,
            ...(preset === 'autre' && customName ? { customName } : {}),
            ...(preset === 'autre' && customHex ? { customHex } : {}),
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
    : [];
  const variantNote = cleanString(rawDressCode?.variantNote, 180);

  const normalizedDressCode = {
    isFreeChoice,
    colors: dressColors,
    ...(variantNote ? { variantNote } : {}),
  };

  function normalizeOrderBlocks(
    rawList: unknown,
    defaultMomentLabel: string,
  ): Record<string, unknown>[] {
    if (!Array.isArray(rawList)) return [];
    const result: Record<string, unknown>[] = [];

    for (const rawItem of rawList) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;

      if (item._type === 'songBlock') {
        const momentLabel =
          cleanString(item.momentLabel, 140) || defaultMomentLabel;
        const blockKey = cleanString(item.blockKey, 24);
        const rawSongs = Array.isArray(item.songs) ? item.songs : [];

        const songs = rawSongs
          .map((rawEntry) => {
            if (!rawEntry || typeof rawEntry !== 'object') return null;
            const entry = rawEntry as Record<string, unknown>;
            const nestedSong =
              entry.song && typeof entry.song === 'object'
                ? (entry.song as Record<string, unknown>)
                : null;
            const songId =
              cleanString(entry.songId, 120) ||
              cleanString(nestedSong?._id, 120) ||
              cleanString(nestedSong?._ref, 120);

            if (!songId) return null;

            const customKey =
              cleanString(entry.customKey, 24) || cleanString(entry.key, 24);
            return {
              _type: 'songEntry',
              _key: cleanString(entry._key, 40) || makeKey(),
              song: {
                _type: 'reference',
                _ref: songId,
              },
              ...(customKey ? { customKey } : {}),
            };
          })
          .filter(
            (entry): entry is NonNullable<typeof entry> => entry !== null,
          );

        if (songs.length === 0) continue;

        result.push({
          _type: 'songBlock',
          _key: cleanString(item._key, 40) || makeKey(),
          momentLabel,
          ...(blockKey ? { blockKey } : {}),
          songs,
        });
      } else if (item._type === 'liturgyBlock') {
        const rawType = cleanString(item.type, 40);
        const liturgyType = VALID_LITURGY_TYPES.has(rawType)
          ? rawType
          : 'scripture';
        const person = cleanString(item.person, 120);
        const scriptureReference = cleanString(item.scriptureReference, 160);
        const bibleVersion = cleanString(item.bibleVersion, 32);
        const customBibleVersion = cleanString(item.customBibleVersion, 40);
        const scriptureText = cleanString(item.scriptureText, 8000);

        result.push({
          _type: 'liturgyBlock',
          _key: cleanString(item._key, 40) || makeKey(),
          type: liturgyType,
          ...(person ? { person } : {}),
          ...(scriptureReference ? { scriptureReference } : {}),
          ...(bibleVersion ? { bibleVersion } : {}),
          ...(bibleVersion === 'Autre' && customBibleVersion
            ? { customBibleVersion }
            : {}),
          ...(scriptureText ? { scriptureText } : {}),
        });
      }
    }

    return result;
  }

  // Normalize orderOfService (songBlock & liturgyBlock)
  const normalizedOrder = normalizeOrderBlocks(
    payload.orderOfService,
    '01 - Adoration',
  );

  // Normalize holyCommunion (optional section with mixed liturgyBlock & songBlock items)
  const rawCommunion =
    payload.holyCommunion && typeof payload.holyCommunion === 'object'
      ? (payload.holyCommunion as Record<string, unknown>)
      : null;
  const communionEnabled = Boolean(rawCommunion?.enabled);
  const communionOfficiant = cleanString(rawCommunion?.officiant, 140);
  const communionScripture = cleanString(rawCommunion?.scripture, 200);
  const communionNotes = cleanString(rawCommunion?.notes, 2000);
  const communionItems = normalizeOrderBlocks(
    rawCommunion?.items,
    'Sainte-Cène',
  );
  const rawCommunionSongs = Array.isArray(rawCommunion?.songs)
    ? rawCommunion.songs
    : [];
  const communionSongs = rawCommunionSongs
    .map((rawEntry) => {
      if (!rawEntry || typeof rawEntry !== 'object') return null;
      const entry = rawEntry as Record<string, unknown>;
      const nestedSong =
        entry.song && typeof entry.song === 'object'
          ? (entry.song as Record<string, unknown>)
          : null;
      const songId =
        cleanString(entry.songId, 120) ||
        cleanString(nestedSong?._id, 120) ||
        cleanString(nestedSong?._ref, 120);
      if (!songId) return null;
      const songKey =
        cleanString(entry.key, 24) || cleanString(entry.customKey, 24);
      return {
        _type: 'communionSongEntry',
        _key: cleanString(entry._key, 40) || makeKey(),
        song: {
          _type: 'reference',
          _ref: songId,
        },
        ...(songKey ? { key: songKey } : {}),
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const normalizedHolyCommunion = {
    enabled: communionEnabled,
    ...(communionOfficiant ? { officiant: communionOfficiant } : {}),
    ...(communionScripture ? { scripture: communionScripture } : {}),
    items: communionItems,
    songs: communionSongs,
    ...(communionNotes ? { notes: communionNotes } : {}),
  };

  try {
    const writeClient = createSanityClient(sanityWriteToken);

    // Resolve or create worshipMember references so Sanity Studio schema stays 100% valid
    const existingMembers = await writeClient.fetch<WorshipMemberDoc[]>(
      `*[_type == "worshipMember"] { _id, name, roles }`,
    );
    const memberByNormalizedName = new Map<string, WorshipMemberDoc>();
    for (const member of existingMembers ?? []) {
      if (member?.name) {
        memberByNormalizedName.set(member.name.trim().toLowerCase(), member);
      }
    }

    async function ensureMemberRef(
      name: string,
      role: 'leader' | 'chorister',
    ): Promise<string> {
      const lookupKey = name.trim().toLowerCase();
      const found = memberByNormalizedName.get(lookupKey);
      if (found) {
        return found._id;
      }

      const created = await writeClient.create({
        _type: 'worshipMember',
        name: name.trim(),
        roles: [role],
        active: true,
      });
      memberByNormalizedName.set(lookupKey, {
        _id: created._id,
        name: name.trim(),
        roles: [role],
      });
      return created._id;
    }

    const leaderRefId = await ensureMemberRef(leaderName, 'leader');

    const choristerRefs = [];
    for (const name of rawChoristers) {
      const refId = await ensureMemberRef(name, 'chorister');
      choristerRefs.push({
        _type: 'reference',
        _key: makeKey(),
        _ref: refId,
      });
    }

    const backupRefs = [];
    for (const name of rawBackup) {
      const refId = await ensureMemberRef(name, 'chorister');
      backupRefs.push({
        _type: 'reference',
        _key: makeKey(),
        _ref: refId,
      });
    }

    const docFields = {
      date,
      slug: {
        _type: 'slug',
        current: date,
      },
      ...(title ? { title } : {}),
      isPublished,
      leader: {
        _type: 'reference',
        _ref: leaderRefId,
      },
      choristers: choristerRefs,
      backup: backupRefs,
      ...(adorationKey ? { adorationKey } : {}),
      ...(kompaKey ? { kompaKey } : {}),
      dressCode: normalizedDressCode,
      orderOfService: normalizedOrder as unknown as OrderOfServiceItem[],
      holyCommunion: normalizedHolyCommunion,
    };

    let savedId = existingId;
    if (existingId) {
      const patch = writeClient.patch(existingId).set(docFields);
      const unsetFields: string[] = [];
      if (!title) unsetFields.push('title');
      if (!adorationKey) unsetFields.push('adorationKey');
      if (!kompaKey) unsetFields.push('kompaKey');
      if (unsetFields.length > 0) {
        patch.unset(unsetFields);
      }
      await patch.commit();
    } else {
      const created = await writeClient.create({
        _type: 'worshipPlan',
        ...docFields,
      });
      savedId = created._id;
    }

    revalidateTag('worshipPlan', { expire: 0 });
    revalidatePath('/', 'layout');

    const freshData = await writeClient.fetch<{
      plans?: WorshipPlan[];
      songs?: Song[];
      historyPlans?: SongHistoryPlanInput[];
      members?: WorshipMemberDoc[];
    }>(ADMIN_WORSHIP_DATA_QUERY);

    const freshPlans = freshData?.plans ?? [];
    const freshHistorySource = freshData?.historyPlans ?? freshPlans;
    const enrichedSongs = enrichSongsWithUsageHistory(
      freshData?.songs ?? [],
      freshHistorySource,
    );
    const leadersHistory = computeLeadersHistory(freshHistorySource);

    return NextResponse.json({
      ok: true,
      savedId,
      plans: freshPlans,
      songs: enrichedSongs,
      members: freshData?.members ?? [],
      leadersHistory,
    });
  } catch (error) {
    console.error('[api/admin/worship] POST error:', error);
    return NextResponse.json(
      { ok: false, error: 'save_failed' },
      { status: 500 },
    );
  }
}

'use client';

import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  History,
  Music,
  Music2,
  Pencil,
  Plus,
  Save,
  Search,
  Shirt,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { QuickCreateSongModal } from '@/components/admin/QuickCreateSongModal';
import {
  formatSongReference,
  formatWorshipDate,
} from '@/components/worship/formatters';
import { Link, useRouter } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import {
  getHymnBookSectionLabel,
  getWorshipCategoryLabel,
  matchesRepertoireQuickTab,
  WORSHIP_CATEGORY_OPTIONS,
  type RepertoireQuickTab,
} from '@/lib/hymnBooks';
import {
  HEX_COLOR_PATTERN,
  OUTFIT_COLORS,
  resolveDressCodeColors,
  resolvePlanThemeColors,
  type OutfitColorPreset,
} from '@/lib/outfitColors';
import {
  extractSongSearchableText,
  findExistingDuplicateSongIds,
  findSongDuplicateMatches,
  normalizeSearchText,
} from '@/lib/searchNormalize';
import {
  computeLeadersHistory,
  type LeaderHistoryEntry,
} from '@/lib/songHistory';
import type {
  LiturgyBlockType,
  Song,
  SongLanguage,
  WorshipCategory,
  WorshipPlan,
} from '@/sanity/lib/types';

interface WorshipMemberSummary {
  _id: string;
  name: string;
  roles?: string[] | null;
}

interface EditorSongEntry {
  _key: string;
  songId: string;
  song: Song;
  customKey: string;
}

interface EditorSongBlock {
  _key: string;
  _type: 'songBlock';
  momentLabel: string;
  blockKey: string;
  songs: EditorSongEntry[];
}

interface EditorLiturgyBlock {
  _key: string;
  _type: 'liturgyBlock';
  type: LiturgyBlockType;
  person: string;
  scriptureReference: string;
  bibleVersion: string;
  customBibleVersion: string;
  scriptureText: string;
}

type EditorOrderItem = EditorSongBlock | EditorLiturgyBlock;

interface EditorDressColor {
  _key: string;
  preset: OutfitColorPreset | string;
  customName: string;
  customHex: string;
}

interface EditorHolyCommunion {
  enabled: boolean;
  officiant: string;
  scripture: string;
  notes: string;
  items: EditorOrderItem[];
}

interface PlanDraft {
  _id: string | null;
  date: string;
  title: string;
  isPublished: boolean;
  leader: string;
  choristers: string[];
  backup: string[];
  adorationKey: string;
  kompaKey: string;
  isFreeChoice: boolean;
  dressColors: EditorDressColor[];
  variantNote: string;
  orderOfService: EditorOrderItem[];
  holyCommunion: EditorHolyCommunion;
}

interface WorshipApiResponse {
  ok?: boolean;
  error?: string;
  savedId?: string;
  plans?: WorshipPlan[];
  songs?: Song[];
  members?: WorshipMemberSummary[];
  leadersHistory?: LeaderHistoryEntry[];
}

interface SongMutationResponse {
  ok?: boolean;
  error?: string;
  song?: Song;
  existingSong?: Song;
  deletedId?: string;
}

interface WorshipPlanEditorProps {
  onSessionExpired?: () => void;
}

type SubTabId = 'plans' | 'songs';

const MUSICAL_KEYS = [
  'C',
  'C#',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const;

const MOMENT_SUGGESTIONS_FR = [
  'Adoration',
  'Louange',
  'Sainte-Cène',
] as const;

const MOMENT_SUGGESTIONS_EN = [
  'Adoration',
  'Praise',
  'Holy Communion',
] as const;

function normalizeEditorSectionLabel(
  raw: string,
  defaultLabel: string,
): string {
  const cleaned = raw.trim();
  if (!cleaned) return defaultLabel;
  if (/^(\d+\s*[-–—:.]\s*)?(adoration|worship)(\s*\d+|\s*partie\s*[i12]+)?$/i.test(cleaned)) {
    return 'Adoration';
  }
  if (/^(\d+\s*[-–—:.]\s*)?(louange|praise)(\s*\d+|\s*\(offrande\)|\s*\(offering\))?$/i.test(cleaned)) {
    return 'Louange';
  }
  if (/^(\d+\s*[-–—:.]\s*)?(sainte[-\s]?c[eè]ne|holy\s*communion|communion)$/i.test(cleaned)) {
    return 'Sainte-Cène';
  }
  return cleaned;
}

const HYMN_BOOKS = [
  { value: 'CE_FR', label: "Chants d'Espérance (Français)" },
  { value: 'CE_KR', label: "Chants d'Espérance (Créole)" },
  { value: 'MJ', label: 'Mélodies Joyeuses' },
  { value: 'VR', label: 'La Voix du Réveil' },
  { value: 'HCRL', label: 'Haïti Chante avec Radio Lumière' },
  { value: 'CHOEUR', label: 'Chœurs / Chants libres' },
  { value: 'CEF', label: "Chant d'espérance Français (CEF)" },
  { value: 'CEK', label: "Chant d'espérance Créole (CEK)" },
  { value: 'MJF', label: 'Mélodies Joyeuses Français (MJF)' },
  { value: 'MJC', label: 'Mélodies Joyeuses Créole (MJC)' },
  { value: 'RN-C', label: 'Réveillons-nous chrétien (RN-C)' },
  { value: 'R-NF', label: 'Réveillons-Nous Français (R-NF)' },
  { value: 'R-NC', label: 'Réveillons-Nous Créole (R-NC)' },
  { value: 'LVRF', label: 'La voix du Réveil Français (LVRF)' },
  { value: 'LVRC', label: 'La voix du Réveil Créole (LVRC)' },
  { value: 'OR', label: "L'Ombre du Réveil (OR)" },
  { value: 'HCARL', label: 'Haïti chante Avec Radio-Lumière (HCARL)' },
  { value: 'EDE', label: 'Écho des élus (EDE)' },
  { value: 'Libre', label: 'Chant libre / Chorale' },
] as const;

const BIBLE_VERSIONS = [
  { value: 'LSG', label: 'Louis Segond 1910 (LSG)' },
  { value: 'NEG', label: 'Nouvelle Édition de Genève (NEG)' },
  { value: 'S21', label: 'Segond 21 (S21)' },
  { value: 'BDS', label: 'Bible du Semeur (BDS)' },
  { value: 'NIV', label: 'New International Version (NIV)' },
  { value: 'KJV', label: 'King James Version (KJV)' },
  { value: 'ESV', label: 'English Standard Version (ESV)' },
  { value: 'NLT', label: 'New Living Translation (NLT)' },
  { value: 'HTB', label: 'Bib Kreyòl (HTB)' },
  { value: 'Autre', label: 'Autre version' },
] as const;

const LITURGY_TYPE_OPTIONS: LiturgyBlockType[] = [
  'invocation',
  'scripture',
  'communion_scripture',
  'sermon',
  'other',
];

function generateLocalKey(prefix = 'k'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function computeNextSundayIso(): string {
  const now = new Date();
  const day = now.getDay();
  const daysUntilSunday = day === 0 ? 0 : 7 - day;
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilSunday,
  );
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatBlockIndex(index: number): string {
  return String(index + 1).padStart(2, '0');
}

function createEmptyDraft(date: string): PlanDraft {
  return {
    _id: null,
    date,
    title: '',
    isPublished: false,
    leader: '',
    choristers: [],
    backup: [],
    adorationKey: '',
    kompaKey: '',
    isFreeChoice: true,
    dressColors: [],
    variantNote: '',
    orderOfService: [
      {
        _key: generateLocalKey('blk'),
        _type: 'songBlock',
        momentLabel: 'Adoration',
        blockKey: '',
        songs: [],
      },
    ],
    holyCommunion: {
      enabled: false,
      officiant: '',
      scripture: '',
      notes: '',
      items: [],
    },
  };
}

function mapSanityItemsToEditor(
  items?: WorshipPlan['orderOfService'],
  defaultMomentLabel = 'Adoration',
): EditorOrderItem[] {
  const mapped: EditorOrderItem[] = [];

  for (const item of items ?? []) {
    if (item._type === 'songBlock') {
      const songs: EditorSongEntry[] = (item.songs ?? [])
        .filter((entry): entry is typeof entry & { song: Song } =>
          Boolean(entry?.song?._id),
        )
        .map((entry) => ({
          _key: entry._key || generateLocalKey('song'),
          songId: entry.song._id,
          song: entry.song,
          customKey: entry.customKey?.trim() || '',
        }));

      mapped.push({
        _key: item._key || generateLocalKey('blk'),
        _type: 'songBlock',
        momentLabel: normalizeEditorSectionLabel(
          item.momentLabel || defaultMomentLabel,
          defaultMomentLabel,
        ),
        blockKey: item.blockKey?.trim() || '',
        songs,
      });
    } else if (item._type === 'liturgyBlock') {
      mapped.push({
        _key: item._key || generateLocalKey('lit'),
        _type: 'liturgyBlock',
        type: item.type || 'scripture',
        person: item.person?.trim() || '',
        scriptureReference: item.scriptureReference?.trim() || '',
        bibleVersion: item.bibleVersion?.trim() || '',
        customBibleVersion: item.customBibleVersion?.trim() || '',
        scriptureText: item.scriptureText?.trim() || '',
      });
    }
  }

  return mapped;
}

function planToDraft(plan: WorshipPlan): PlanDraft {
  const orderOfService = mapSanityItemsToEditor(
    plan.orderOfService,
    'Adoration',
  );

  let communionItems = mapSanityItemsToEditor(
    plan.holyCommunion?.items,
    'Sainte-Cène',
  );
  if (communionItems.length === 0) {
    const legacySongs: EditorSongEntry[] = (plan.holyCommunion?.songs ?? [])
      .filter((entry): entry is typeof entry & { song: Song } =>
        Boolean(entry?.song?._id),
      )
      .map((entry) => ({
        _key: entry._key || generateLocalKey('csong'),
        songId: entry.song._id,
        song: entry.song,
        customKey: entry.key?.trim() || '',
      }));
    if (legacySongs.length > 0) {
      communionItems = [
        {
          _key: generateLocalKey('cblk'),
          _type: 'songBlock',
          momentLabel: 'Sainte-Cène',
          blockKey: '',
          songs: legacySongs,
        },
      ];
    }
  }

  return {
    _id: plan._id,
    date: plan.date || '',
    title: plan.title?.trim() || '',
    isPublished: plan.isPublished !== false,
    leader: plan.leader?.trim() || '',
    choristers: (plan.choristers ?? []).filter(Boolean),
    backup: (plan.backup ?? []).filter(Boolean),
    adorationKey: plan.adorationKey?.trim() || '',
    kompaKey: plan.kompaKey?.trim() || '',
    isFreeChoice: Boolean(plan.dressCode?.isFreeChoice),
    dressColors: (plan.dressCode?.colors ?? [])
      .filter((c) => Boolean(c?.preset))
      .map((c) => ({
        _key: c._key || generateLocalKey('col'),
        preset: c.preset || 'bleu_roi',
        customName: c.customName?.trim() || '',
        customHex: c.customHex?.trim() || '',
      })),
    variantNote: plan.dressCode?.variantNote?.trim() || '',
    orderOfService,
    holyCommunion: {
      enabled: Boolean(plan.holyCommunion?.enabled),
      officiant: plan.holyCommunion?.officiant?.trim() || '',
      scripture: plan.holyCommunion?.scripture?.trim() || '',
      notes: plan.holyCommunion?.notes?.trim() || '',
      items: communionItems,
    },
  };
}

function filterSongsList(
  songs: Song[],
  query: string,
  languageFilter: 'ALL' | SongLanguage = 'ALL',
  quickTabFilter: RepertoireQuickTab | null = null,
): Song[] {
  const normalizedQuery = normalizeSearchText(query);
  return songs.filter((song) => {
    if (languageFilter !== 'ALL' && song.language !== languageFilter) {
      return false;
    }
    if (quickTabFilter && !matchesRepertoireQuickTab(song, quickTabFilter)) {
      return false;
    }
    if (!normalizedQuery) return true;
    const searchable = extractSongSearchableText(song);
    if (searchable.includes(normalizedQuery)) {
      return true;
    }
    return normalizeSearchText(song.language).includes(normalizedQuery);
  });
}

export function WorshipPlanEditor({
  onSessionExpired,
}: WorshipPlanEditorProps) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('adminPage.worshipEditor');

  const [activeSubTab, setActiveSubTab] = useState<SubTabId>('plans');

  const [plans, setPlans] = useState<WorshipPlan[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [members, setMembers] = useState<WorshipMemberSummary[]>([]);
  const [leadersHistory, setLeadersHistory] = useState<LeaderHistoryEntry[]>(
    [],
  );
  const [isLeaderDrawerOpen, setIsLeaderDrawerOpen] = useState(false);
  const [selectedHistoryLeaderKey, setSelectedHistoryLeaderKey] = useState('');
  const [expandedAdminHistoryIds, setExpandedAdminHistoryIds] = useState<
    Record<string, boolean>
  >({});
  const [draft, setDraft] = useState<PlanDraft | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [savingMode, setSavingMode] = useState<'draft' | 'publish' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Team quick-add inputs
  const [newChorister, setNewChorister] = useState('');
  const [newBackup, setNewBackup] = useState('');

  // Per-block inline instant-search state (keyed by block._key, shared for orderOfService & holyCommunion)
  const [blockSearchQueries, setBlockSearchQueries] = useState<
    Record<string, string>
  >({});
  const [blockCategoryFilters, setBlockCategoryFilters] = useState<
    Record<string, RepertoireQuickTab | null>
  >({});
  const [openSearchBlockKey, setOpenSearchBlockKey] = useState<string | null>(
    null,
  );
  const [quickCreateTarget, setQuickCreateTarget] = useState<{
    list: 'orderOfService' | 'holyCommunion';
    blockKey: string;
    initialTitle: string;
    initialCategory: RepertoireQuickTab;
  } | null>(null);

  // Standalone Song Repertoire Sub-Tab state
  const [repertoireSearch, setRepertoireSearch] = useState('');
  const [repertoireLangFilter, setRepertoireLangFilter] = useState<
    'ALL' | SongLanguage
  >('ALL');
  const [repertoireCategoryFilter, setRepertoireCategoryFilter] =
    useState<RepertoireQuickTab | null>(null);
  const [showDuplicatesOnly, setShowDuplicatesOnly] = useState(false);
  const [confirmDeleteSongId, setConfirmDeleteSongId] = useState<string | null>(
    null,
  );
  const [deletingSongId, setDeletingSongId] = useState<string | null>(null);
  const [repertoireDeleteMessage, setRepertoireDeleteMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [songTitle, setSongTitle] = useState('');
  const [songLanguage, setSongLanguage] = useState<SongLanguage>('FR');
  const [songHymnBook, setSongHymnBook] = useState('CEF');
  const [songHymnNumber, setSongHymnNumber] = useState('');
  const [songWorshipCategory, setSongWorshipCategory] = useState<
    '' | WorshipCategory
  >('');
  const [songDefaultKey, setSongDefaultKey] = useState('');
  const [songLyrics, setSongLyrics] = useState('');
  const [isSavingSong, setIsSavingSong] = useState(false);
  const [songFormError, setSongFormError] = useState<string | null>(null);
  const [songFormSuccess, setSongFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchInitialData() {
      try {
        const response = await fetch('/api/admin/worship', {
          cache: 'no-store',
        });
        if (cancelled) return;
        if (response.status === 401) {
          onSessionExpired?.();
          return;
        }
        const data = (await response.json()) as WorshipApiResponse;
        if (cancelled) return;
        if (!response.ok || !data.ok) {
          setErrorMessage(t('errorLoad'));
          return;
        }

        const loadedPlans = data.plans ?? [];
        const loadedHistory =
          data.leadersHistory ?? computeLeadersHistory(loadedPlans);
        setPlans(loadedPlans);
        setSongs(data.songs ?? []);
        setMembers(data.members ?? []);
        setLeadersHistory(loadedHistory);
        if (loadedHistory.length > 0) {
          setSelectedHistoryLeaderKey((current) =>
            current || loadedHistory[0].normalizedKey,
          );
        }

        setDraft((current) => {
          if (current) return current;
          if (loadedPlans.length > 0) {
            return planToDraft(loadedPlans[0]);
          }
          return createEmptyDraft(computeNextSundayIso());
        });
      } catch {
        if (!cancelled) {
          setErrorMessage(t('errorLoad'));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchInitialData();
    return () => {
      cancelled = true;
    };
  }, [onSessionExpired, t]);

  const leaderSuggestions = useMemo(
    () =>
      members.filter(
        (m) => !m.roles || m.roles.length === 0 || m.roles.includes('leader'),
      ),
    [members],
  );

  const choristerSuggestions = useMemo(
    () =>
      members.filter(
        (m) =>
          !m.roles || m.roles.length === 0 || m.roles.includes('chorister'),
      ),
    [members],
  );

  const themePreview = useMemo(() => {
    if (!draft) return resolvePlanThemeColors(null, null);
    return resolvePlanThemeColors(
      {
        isFreeChoice: draft.isFreeChoice,
        colors: draft.dressColors.map((c) => ({
          preset: c.preset,
          customName: c.customName || undefined,
          customHex: c.customHex || undefined,
        })),
      },
      draft.date,
    );
  }, [draft]);

  const resolvedDressSwatches = useMemo(() => {
    if (!draft || draft.isFreeChoice) return [];
    return resolveDressCodeColors(
      draft.dressColors.map((c) => ({
        preset: c.preset,
        customName: c.customName || undefined,
        customHex: c.customHex || undefined,
      })),
      locale === 'en' ? 'en' : 'fr',
    );
  }, [draft, locale]);

  const duplicateSummary = useMemo(
    () => findExistingDuplicateSongIds(songs),
    [songs],
  );

  const repertoireFormDuplicateCheck = useMemo(
    () =>
      findSongDuplicateMatches(
        {
          title: songTitle,
          hymnNumber:
            songHymnBook === 'Libre' || songHymnBook === 'CHOEUR'
              ? ''
              : songHymnNumber,
          hymnBook: songHymnBook,
          worshipCategory: songWorshipCategory,
        },
        songs,
        editingSongId,
      ),
    [
      songTitle,
      songHymnNumber,
      songHymnBook,
      songWorshipCategory,
      songs,
      editingSongId,
    ],
  );

  const filteredRepertoireSongs = useMemo(() => {
    const base = filterSongsList(
      songs,
      repertoireSearch,
      repertoireLangFilter,
      repertoireCategoryFilter,
    );

    if (showDuplicatesOnly && duplicateSummary.extraCount > 0) {
      return base
        .filter((song) => duplicateSummary.duplicateSongIds.has(song._id))
        .sort((a, b) => {
          const normDiff = normalizeSearchText(a.title).localeCompare(
            normalizeSearchText(b.title),
          );
          if (normDiff !== 0) return normDiff;
          return a._id.localeCompare(b._id);
        });
    }

    return base;
  }, [
    songs,
    repertoireSearch,
    repertoireLangFilter,
    repertoireCategoryFilter,
    showDuplicatesOnly,
    duplicateSummary,
  ]);

  const momentSuggestions =
    locale === 'en' ? MOMENT_SUGGESTIONS_EN : MOMENT_SUGGESTIONS_FR;

  // --- Plan selection handlers ---
  function handleSelectExistingPlan(planId: string) {
    setErrorMessage(null);
    setSuccessMessage(null);
    setOpenSearchBlockKey(null);
    const found = plans.find((p) => p._id === planId);
    if (found) {
      setDraft(planToDraft(found));
    }
  }

  function handleStartNewPlan() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setOpenSearchBlockKey(null);
    setDraft(createEmptyDraft(computeNextSundayIso()));
  }

  function handleReuseLeaderLastService(entry: LeaderHistoryEntry) {
    setErrorMessage(null);
    setOpenSearchBlockKey(null);

    const songsById = new Map<string, Song>();
    for (const s of songs) {
      songsById.set(s._id, s);
    }

    const toEditorSongBlock = (
      block: LeaderHistoryEntry['lastService']['songBlocks'][number],
    ): EditorSongBlock => ({
      _key: generateLocalKey(block.isCommunion ? 'cblk' : 'blk'),
      _type: 'songBlock',
      momentLabel: block.momentLabel,
      blockKey: block.blockKey ?? '',
      songs: block.songs.map((item) => {
        const catalogSong = songsById.get(item.songId);
        const resolvedSong: Song = catalogSong ?? {
          _id: item.songId,
          title: item.title,
          language: 'FR',
          hymnBook: item.hymnBook,
          hymnNumber: item.hymnNumber,
          defaultKey: item.key,
          lyrics: null,
        };
        return {
          _key: generateLocalKey(block.isCommunion ? 'csong' : 'song'),
          songId: item.songId,
          song: resolvedSong,
          customKey: item.key ?? '',
        };
      }),
    });

    const mainSongBlocks = entry.lastService.songBlocks
      .filter((block) => !block.isCommunion)
      .map(toEditorSongBlock);

    const communionSongBlocks = entry.lastService.songBlocks
      .filter((block) => block.isCommunion)
      .map(toEditorSongBlock);

    const baseDraft = createEmptyDraft(computeNextSundayIso());
    setDraft({
      ...baseDraft,
      leader: entry.leaderName,
      adorationKey: entry.lastService.adorationKey ?? '',
      kompaKey: entry.lastService.kompaKey ?? '',
      orderOfService:
        mainSongBlocks.length > 0 ? mainSongBlocks : baseDraft.orderOfService,
      holyCommunion: {
        ...baseDraft.holyCommunion,
        enabled: communionSongBlocks.length > 0,
        items: communionSongBlocks,
      },
    });

    const formattedDate = formatWorshipDate(
      entry.lastService.date,
      locale as AppLocale,
      'short',
    );
    setSuccessMessage(
      t('leaderDrawer.reusedFeedback', {
        leader: entry.leaderName,
        date: formattedDate,
      }),
    );
    setIsLeaderDrawerOpen(false);
  }

  // --- Team handlers ---
  function handleAddChorister() {
    const trimmed = newChorister.trim();
    if (!trimmed || !draft) return;
    if (
      draft.choristers.some(
        (item) => item.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      setNewChorister('');
      return;
    }
    setDraft({ ...draft, choristers: [...draft.choristers, trimmed] });
    setNewChorister('');
  }

  function handleRemoveChorister(index: number) {
    if (!draft) return;
    setDraft({
      ...draft,
      choristers: draft.choristers.filter((_, idx) => idx !== index),
    });
  }

  function handleAddBackup() {
    const trimmed = newBackup.trim();
    if (!trimmed || !draft) return;
    if (
      draft.backup.some((item) => item.toLowerCase() === trimmed.toLowerCase())
    ) {
      setNewBackup('');
      return;
    }
    setDraft({ ...draft, backup: [...draft.backup, trimmed] });
    setNewBackup('');
  }

  function handleRemoveBackup(index: number) {
    if (!draft) return;
    setDraft({
      ...draft,
      backup: draft.backup.filter((_, idx) => idx !== index),
    });
  }

  // --- Dress code handlers ---
  function handleAddDressColor() {
    if (!draft || draft.dressColors.length >= 3) return;
    setDraft({
      ...draft,
      isFreeChoice: false,
      dressColors: [
        ...draft.dressColors,
        {
          _key: generateLocalKey('col'),
          preset: 'bleu_roi',
          customName: '',
          customHex: '#1D4ED8',
        },
      ],
    });
  }

  function handleUpdateDressColor(
    key: string,
    patch: Partial<Pick<EditorDressColor, 'preset' | 'customName' | 'customHex'>>,
  ) {
    if (!draft) return;
    setDraft({
      ...draft,
      dressColors: draft.dressColors.map((c) =>
        c._key === key ? { ...c, ...patch } : c,
      ),
    });
  }

  function handleRemoveDressColor(key: string) {
    if (!draft) return;
    setDraft({
      ...draft,
      dressColors: draft.dressColors.filter((c) => c._key !== key),
    });
  }

  // --- Order of service block handlers ---
  function handleAddSongBlock() {
    if (!draft) return;
    const hasAdorationAlready = draft.orderOfService.some(
      (item) =>
        item._type === 'songBlock' &&
        item.momentLabel.toLowerCase().includes('adoration'),
    );
    const newBlock: EditorSongBlock = {
      _key: generateLocalKey('blk'),
      _type: 'songBlock',
      momentLabel: hasAdorationAlready
        ? locale === 'en'
          ? 'Praise'
          : 'Louange'
        : 'Adoration',
      blockKey: '',
      songs: [],
    };
    setDraft({
      ...draft,
      orderOfService: [...draft.orderOfService, newBlock],
    });
    setOpenSearchBlockKey(newBlock._key);
  }

  function handleAddLiturgyBlock() {
    if (!draft) return;
    const newBlock: EditorLiturgyBlock = {
      _key: generateLocalKey('lit'),
      _type: 'liturgyBlock',
      type: 'scripture',
      person: '',
      scriptureReference: '',
      bibleVersion: 'LSG',
      customBibleVersion: '',
      scriptureText: '',
    };
    setDraft({
      ...draft,
      orderOfService: [...draft.orderOfService, newBlock],
    });
  }

  function handleMoveBlock(index: number, direction: -1 | 1) {
    if (!draft) return;
    const target = index + direction;
    if (target < 0 || target >= draft.orderOfService.length) return;
    const next = [...draft.orderOfService];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setDraft({ ...draft, orderOfService: next });
  }

  function handleRemoveBlock(key: string) {
    if (!draft) return;
    setDraft({
      ...draft,
      orderOfService: draft.orderOfService.filter((item) => item._key !== key),
    });
    if (openSearchBlockKey === key) setOpenSearchBlockKey(null);
  }

  function handleUpdateSongBlock(
    blockKey: string,
    patch: Partial<Pick<EditorSongBlock, 'momentLabel' | 'blockKey'>>,
  ) {
    if (!draft) return;
    setDraft({
      ...draft,
      orderOfService: draft.orderOfService.map((item) =>
        item._key === blockKey && item._type === 'songBlock'
          ? { ...item, ...patch }
          : item,
      ),
    });
  }

  function handleInsertSongIntoBlock(blockKey: string, song: Song) {
    if (!draft) return;
    const newEntry: EditorSongEntry = {
      _key: generateLocalKey('song'),
      songId: song._id,
      song,
      customKey: song.defaultKey?.trim() || '',
    };
    setDraft({
      ...draft,
      orderOfService: draft.orderOfService.map((item) =>
        item._key === blockKey && item._type === 'songBlock'
          ? { ...item, songs: [...item.songs, newEntry] }
          : item,
      ),
    });
    setBlockSearchQueries((prev) => ({ ...prev, [blockKey]: '' }));
    setBlockCategoryFilters((prev) => ({ ...prev, [blockKey]: null }));
    setOpenSearchBlockKey(null);
  }

  function handleMoveSongInBlock(
    blockKey: string,
    songIndex: number,
    direction: -1 | 1,
  ) {
    if (!draft) return;
    setDraft({
      ...draft,
      orderOfService: draft.orderOfService.map((item) => {
        if (item._key !== blockKey || item._type !== 'songBlock') return item;
        const target = songIndex + direction;
        if (target < 0 || target >= item.songs.length) return item;
        const nextSongs = [...item.songs];
        const [moved] = nextSongs.splice(songIndex, 1);
        nextSongs.splice(target, 0, moved);
        return { ...item, songs: nextSongs };
      }),
    });
  }

  function handleUpdateSongKey(
    blockKey: string,
    entryKey: string,
    customKey: string,
  ) {
    if (!draft) return;
    setDraft({
      ...draft,
      orderOfService: draft.orderOfService.map((item) => {
        if (item._key !== blockKey || item._type !== 'songBlock') return item;
        return {
          ...item,
          songs: item.songs.map((entry) =>
            entry._key === entryKey ? { ...entry, customKey } : entry,
          ),
        };
      }),
    });
  }

  function handleRemoveSongFromBlock(blockKey: string, entryKey: string) {
    if (!draft) return;
    setDraft({
      ...draft,
      orderOfService: draft.orderOfService.map((item) => {
        if (item._key !== blockKey || item._type !== 'songBlock') return item;
        return {
          ...item,
          songs: item.songs.filter((entry) => entry._key !== entryKey),
        };
      }),
    });
  }

  function handleUpdateLiturgyBlock(
    blockKey: string,
    patch: Partial<
      Pick<
        EditorLiturgyBlock,
        | 'type'
        | 'person'
        | 'scriptureReference'
        | 'bibleVersion'
        | 'customBibleVersion'
        | 'scriptureText'
      >
    >,
  ) {
    if (!draft) return;
    setDraft({
      ...draft,
      orderOfService: draft.orderOfService.map((item) =>
        item._key === blockKey && item._type === 'liturgyBlock'
          ? { ...item, ...patch }
          : item,
      ),
    });
  }

  // --- Holy Communion section handlers (supports both liturgyBlock & songBlock) ---
  function handleUpdateCommunion(
    patch: Partial<
      Pick<EditorHolyCommunion, 'enabled' | 'officiant' | 'scripture' | 'notes'>
    >,
  ) {
    if (!draft) return;
    setDraft({
      ...draft,
      holyCommunion: {
        ...draft.holyCommunion,
        ...patch,
      },
    });
  }

  function updateCommunionItems(
    updater: (items: EditorOrderItem[]) => EditorOrderItem[],
  ) {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        holyCommunion: {
          ...current.holyCommunion,
          items: updater(current.holyCommunion.items),
        },
      };
    });
  }

  function handleAddCommunionLiturgyBlock() {
    const newBlock: EditorLiturgyBlock = {
      _key: generateLocalKey('clit'),
      _type: 'liturgyBlock',
      type: 'communion_scripture',
      person: '',
      scriptureReference: '',
      bibleVersion: 'LSG',
      customBibleVersion: '',
      scriptureText: '',
    };
    updateCommunionItems((items) => [...items, newBlock]);
  }

  function handleAddCommunionSongBlock() {
    const newBlock: EditorSongBlock = {
      _key: generateLocalKey('cblk'),
      _type: 'songBlock',
      momentLabel: locale === 'en' ? 'Holy Communion' : 'Sainte-Cène',
      blockKey: '',
      songs: [],
    };
    updateCommunionItems((items) => [...items, newBlock]);
    setOpenSearchBlockKey(newBlock._key);
  }

  function handleMoveCommunionBlock(index: number, direction: -1 | 1) {
    updateCommunionItems((items) => {
      const target = index + direction;
      if (target < 0 || target >= items.length) return items;
      const next = [...items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function handleRemoveCommunionBlock(key: string) {
    updateCommunionItems((items) => items.filter((item) => item._key !== key));
    if (openSearchBlockKey === key) setOpenSearchBlockKey(null);
  }

  function handleUpdateCommunionSongBlock(
    blockKey: string,
    patch: Partial<Pick<EditorSongBlock, 'momentLabel' | 'blockKey'>>,
  ) {
    updateCommunionItems((items) =>
      items.map((item) =>
        item._key === blockKey && item._type === 'songBlock'
          ? { ...item, ...patch }
          : item,
      ),
    );
  }

  function handleInsertSongIntoCommunionBlock(blockKey: string, song: Song) {
    const newEntry: EditorSongEntry = {
      _key: generateLocalKey('csong'),
      songId: song._id,
      song,
      customKey: song.defaultKey?.trim() || '',
    };
    updateCommunionItems((items) =>
      items.map((item) =>
        item._key === blockKey && item._type === 'songBlock'
          ? { ...item, songs: [...item.songs, newEntry] }
          : item,
      ),
    );
    setBlockSearchQueries((prev) => ({ ...prev, [blockKey]: '' }));
    setBlockCategoryFilters((prev) => ({ ...prev, [blockKey]: null }));
    setOpenSearchBlockKey(null);
  }

  function handleMoveSongInCommunionBlock(
    blockKey: string,
    songIndex: number,
    direction: -1 | 1,
  ) {
    updateCommunionItems((items) =>
      items.map((item) => {
        if (item._key !== blockKey || item._type !== 'songBlock') return item;
        const target = songIndex + direction;
        if (target < 0 || target >= item.songs.length) return item;
        const nextSongs = [...item.songs];
        const [moved] = nextSongs.splice(songIndex, 1);
        nextSongs.splice(target, 0, moved);
        return { ...item, songs: nextSongs };
      }),
    );
  }

  function handleUpdateCommunionBlockSongKey(
    blockKey: string,
    entryKey: string,
    customKey: string,
  ) {
    updateCommunionItems((items) =>
      items.map((item) => {
        if (item._key !== blockKey || item._type !== 'songBlock') return item;
        return {
          ...item,
          songs: item.songs.map((entry) =>
            entry._key === entryKey ? { ...entry, customKey } : entry,
          ),
        };
      }),
    );
  }

  function handleRemoveSongFromCommunionBlock(
    blockKey: string,
    entryKey: string,
  ) {
    updateCommunionItems((items) =>
      items.map((item) => {
        if (item._key !== blockKey || item._type !== 'songBlock') return item;
        return {
          ...item,
          songs: item.songs.filter((entry) => entry._key !== entryKey),
        };
      }),
    );
  }

  function handleUpdateCommunionLiturgyBlock(
    blockKey: string,
    patch: Partial<
      Pick<
        EditorLiturgyBlock,
        | 'type'
        | 'person'
        | 'scriptureReference'
        | 'bibleVersion'
        | 'customBibleVersion'
        | 'scriptureText'
      >
    >,
  ) {
    updateCommunionItems((items) =>
      items.map((item) =>
        item._key === blockKey && item._type === 'liturgyBlock'
          ? { ...item, ...patch }
          : item,
      ),
    );
  }

  function openQuickCreateForBlock(
    list: 'orderOfService' | 'holyCommunion',
    blockKey: string,
    momentLabel: string,
    prefillQuery: string,
    activeFilter: RepertoireQuickTab | null,
  ) {
    const inferredCategory: RepertoireQuickTab =
      activeFilter ??
      (momentLabel.toLowerCase().includes('louange') ||
      momentLabel.toLowerCase().includes('praise')
        ? 'louange'
        : 'adoration');
    setQuickCreateTarget({
      list,
      blockKey,
      initialTitle: prefillQuery.trim(),
      initialCategory: inferredCategory,
    });
  }

  function handleQuickSongCreated(newSong: Song) {
    setSongs((prev) => {
      const withoutDup = prev.filter((item) => item._id !== newSong._id);
      return [...withoutDup, newSong].sort((a, b) =>
        a.title.localeCompare(b.title),
      );
    });

    if (quickCreateTarget) {
      if (quickCreateTarget.list === 'holyCommunion') {
        handleInsertSongIntoCommunionBlock(quickCreateTarget.blockKey, newSong);
      } else {
        handleInsertSongIntoBlock(quickCreateTarget.blockKey, newSong);
      }
    }

    setQuickCreateTarget(null);
  }

  function handleQuickSelectExistingSong(existingSong: Song) {
    if (quickCreateTarget) {
      if (quickCreateTarget.list === 'holyCommunion') {
        handleInsertSongIntoCommunionBlock(
          quickCreateTarget.blockKey,
          existingSong,
        );
      } else {
        handleInsertSongIntoBlock(quickCreateTarget.blockKey, existingSong);
      }
    }
    setQuickCreateTarget(null);
  }

  async function handleDeleteRepertoireSong(song: Song) {
    setRepertoireDeleteMessage(null);
    setDeletingSongId(song._id);
    try {
      const response = await fetch(
        `/api/admin/songs?id=${encodeURIComponent(song._id)}`,
        {
          method: 'DELETE',
        },
      );

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as SongMutationResponse;
      if (!response.ok || !data.ok) {
        setRepertoireDeleteMessage({
          kind: 'error',
          text:
            data.error === 'song_referenced'
              ? t('repertoire.errorDeleteReferenced')
              : data.error === 'sanity_write_unconfigured'
                ? t('errorWriteToken')
                : t('repertoire.errorDelete'),
        });
        return;
      }

      setSongs((prev) => prev.filter((item) => item._id !== song._id));
      if (editingSongId === song._id) {
        handleResetSongForm();
      }
      setConfirmDeleteSongId(null);
      setRepertoireDeleteMessage({
        kind: 'success',
        text: t('repertoire.deletedFeedback', { title: song.title }),
      });
    } catch {
      setRepertoireDeleteMessage({
        kind: 'error',
        text: t('repertoire.errorDelete'),
      });
    } finally {
      setDeletingSongId(null);
    }
  }

  // --- Standalone Song Repertoire Sub-Tab handlers ---
  function handleResetSongForm() {
    setEditingSongId(null);
    setSongTitle('');
    setSongLanguage('FR');
    setSongHymnBook('CEF');
    setSongHymnNumber('');
    setSongWorshipCategory('');
    setSongDefaultKey('');
    setSongLyrics('');
    setSongFormError(null);
  }

  function handleStartEditSong(song: Song) {
    setEditingSongId(song._id);
    setSongTitle(song.title);
    setSongLanguage(song.language || 'FR');
    setSongHymnBook(song.hymnBook || 'Libre');
    setSongHymnNumber(song.hymnNumber || '');
    setSongWorshipCategory(song.worshipCategory || '');
    setSongDefaultKey(song.defaultKey || '');
    setSongLyrics(song.lyrics || '');
    setSongFormError(null);
    setSongFormSuccess(null);
  }

  async function handleSaveRepertoireSong(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSongFormError(null);
    setSongFormSuccess(null);

    if (songTitle.trim().length < 2) {
      setSongFormError(t('repertoire.errorTitle'));
      return;
    }

    if (repertoireFormDuplicateCheck.exactMatch) {
      setSongFormError(t('repertoire.errorDuplicate'));
      return;
    }

    setIsSavingSong(true);
    try {
      const isEditing = Boolean(editingSongId);
      const response = await fetch('/api/admin/songs', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEditing ? { _id: editingSongId } : {}),
          title: songTitle.trim(),
          language: songLanguage,
          hymnBook: songHymnBook,
          hymnNumber:
            songHymnBook === 'Libre' || songHymnBook === 'CHOEUR'
              ? ''
              : songHymnNumber.trim(),
          worshipCategory: songWorshipCategory,
          defaultKey: songDefaultKey.trim(),
          lyrics: songLyrics.trim(),
        }),
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as SongMutationResponse;
      if (response.status === 409) {
        setSongFormError(t('repertoire.errorDuplicate'));
        return;
      }
      if (!response.ok || !data.ok || !data.song) {
        if (data.error === 'sanity_write_unconfigured') {
          setSongFormError(t('errorWriteToken'));
        } else {
          setSongFormError(t('repertoire.errorSave'));
        }
        return;
      }

      const savedSong = data.song;
      setSongs((prev) => {
        const existing = prev.find((item) => item._id === savedSong._id);
        const mergedSong: Song = {
          ...savedSong,
          lastSungDate: existing?.lastSungDate ?? savedSong.lastSungDate ?? null,
          lastSungLeader:
            existing?.lastSungLeader ?? savedSong.lastSungLeader ?? null,
          lastSungKey: existing?.lastSungKey ?? savedSong.lastSungKey ?? null,
          timesSung: existing?.timesSung ?? savedSong.timesSung ?? 0,
        };
        const withoutCurrent = prev.filter((item) => item._id !== savedSong._id);
        return [...withoutCurrent, mergedSong].sort((a, b) =>
          a.title.localeCompare(b.title),
        );
      });

      // Keep song references inside the open draft up to date
      setDraft((current) => {
        if (!current) return current;
        return {
          ...current,
          orderOfService: current.orderOfService.map((item) => {
            if (item._type !== 'songBlock') return item;
            return {
              ...item,
              songs: item.songs.map((entry) =>
                entry.songId === savedSong._id
                  ? { ...entry, song: savedSong }
                  : entry,
              ),
            };
          }),
          holyCommunion: {
            ...current.holyCommunion,
            items: current.holyCommunion.items.map((item) => {
              if (item._type !== 'songBlock') return item;
              return {
                ...item,
                songs: item.songs.map((entry) =>
                  entry.songId === savedSong._id
                    ? { ...entry, song: savedSong }
                    : entry,
                ),
              };
            }),
          },
        };
      });

      setSongFormSuccess(
        isEditing
          ? t('repertoire.updatedFeedback', { title: savedSong.title })
          : t('repertoire.createdFeedback', { title: savedSong.title }),
      );
      handleResetSongForm();
    } catch {
      setSongFormError(t('repertoire.errorSave'));
    } finally {
      setIsSavingSong(false);
    }
  }

  // --- Save Draft or Publish Worship Plan ---
  async function savePlan(publish: boolean) {
    if (!draft) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!draft.date) {
      setErrorMessage(t('errorDateRequired'));
      return;
    }
    if (!draft.leader.trim()) {
      setErrorMessage(t('errorLeaderRequired'));
      return;
    }

    // Validate custom hex color if preset === 'autre'
    if (!draft.isFreeChoice) {
      for (const color of draft.dressColors) {
        if (color.preset === 'autre') {
          if (
            !color.customName.trim() ||
            !HEX_COLOR_PATTERN.test(color.customHex.trim())
          ) {
            setErrorMessage(t('errorCustomColor'));
            return;
          }
        }
      }
    }

    setSavingMode(publish ? 'publish' : 'draft');
    try {
      const response = await fetch('/api/admin/worship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          _id: draft._id,
          date: draft.date,
          title: draft.title.trim(),
          isPublished: publish,
          leader: draft.leader.trim(),
          choristers: draft.choristers,
          backup: draft.backup,
          adorationKey: draft.adorationKey.trim(),
          kompaKey: draft.kompaKey.trim(),
          dressCode: {
            isFreeChoice: draft.isFreeChoice,
            colors: draft.dressColors.map((c) => ({
              _key: c._key,
              preset: c.preset,
              ...(c.preset === 'autre' && c.customName.trim()
                ? { customName: c.customName.trim() }
                : {}),
              ...(c.preset === 'autre' && c.customHex.trim()
                ? { customHex: c.customHex.trim() }
                : {}),
            })),
            variantNote: draft.variantNote.trim(),
          },
          orderOfService: draft.orderOfService.map((item, idx) => {
            if (item._type === 'songBlock') {
              return {
                _key: item._key,
                _type: 'songBlock',
                momentLabel:
                  item.momentLabel.trim() ||
                  `${formatBlockIndex(idx)} - Adoration`,
                blockKey: item.blockKey.trim(),
                songs: item.songs.map((entry) => ({
                  _key: entry._key,
                  songId: entry.songId,
                  customKey: entry.customKey.trim(),
                })),
              };
            }
            return {
              _key: item._key,
              _type: 'liturgyBlock',
              type: item.type,
              person: item.person.trim(),
              scriptureReference: item.scriptureReference.trim(),
              bibleVersion: item.bibleVersion.trim(),
              ...(item.bibleVersion === 'Autre' &&
              item.customBibleVersion.trim()
                ? { customBibleVersion: item.customBibleVersion.trim() }
                : {}),
              scriptureText: item.scriptureText.trim(),
            };
          }),
          holyCommunion: {
            enabled: draft.holyCommunion.enabled,
            officiant: draft.holyCommunion.officiant.trim(),
            scripture: draft.holyCommunion.scripture.trim(),
            notes: draft.holyCommunion.notes.trim(),
            items: draft.holyCommunion.items.map((item) => {
              if (item._type === 'songBlock') {
                return {
                  _key: item._key,
                  _type: 'songBlock',
                  momentLabel: item.momentLabel.trim() || 'Sainte-Cène',
                  blockKey: item.blockKey.trim(),
                  songs: item.songs.map((entry) => ({
                    _key: entry._key,
                    songId: entry.songId,
                    customKey: entry.customKey.trim(),
                  })),
                };
              }
              return {
                _key: item._key,
                _type: 'liturgyBlock',
                type: item.type,
                person: item.person.trim(),
                scriptureReference: item.scriptureReference.trim(),
                bibleVersion: item.bibleVersion.trim(),
                ...(item.bibleVersion === 'Autre' &&
                item.customBibleVersion.trim()
                  ? { customBibleVersion: item.customBibleVersion.trim() }
                  : {}),
                scriptureText: item.scriptureText.trim(),
              };
            }),
            songs: [],
          },
        }),
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as WorshipApiResponse;
      if (!response.ok || !data.ok) {
        if (data.error === 'sanity_write_unconfigured') {
          setErrorMessage(t('errorWriteToken'));
        } else {
          setErrorMessage(t('errorSave'));
        }
        return;
      }

      const freshPlans = data.plans ?? [];
      const freshHistory =
        data.leadersHistory ?? computeLeadersHistory(freshPlans);
      setPlans(freshPlans);
      if (data.songs) setSongs(data.songs);
      if (data.members) setMembers(data.members);
      setLeadersHistory(freshHistory);

      const savedPlan = freshPlans.find((p) => p._id === data.savedId);
      if (savedPlan) {
        setDraft(planToDraft(savedPlan));
      }

      setSuccessMessage(publish ? t('publishedSuccess') : t('draftSavedSuccess'));
      router.refresh();
    } catch {
      setErrorMessage(t('errorSave'));
    } finally {
      setSavingMode(null);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    void savePlan(draft.isPublished);
  }

  const activeHistoryLeader = useMemo(() => {
    return (
      leadersHistory.find(
        (entry) => entry.normalizedKey === selectedHistoryLeaderKey,
      ) ??
      leadersHistory[0] ??
      null
    );
  }, [leadersHistory, selectedHistoryLeaderKey]);

  if (isLoading || !draft) {
    return (
      <div className="border border-stone-200 rounded-sm bg-white p-8 text-sm text-slate-600">
        {t('loading')}
      </div>
    );
  }

  const hasEmptySongBlock =
    draft.orderOfService.some(
      (item) => item._type === 'songBlock' && item.songs.length === 0,
    ) ||
    (draft.holyCommunion.enabled &&
      draft.holyCommunion.items.some(
        (item) => item._type === 'songBlock' && item.songs.length === 0,
      ));

  return (
    <div className="space-y-6">
      {/* Shared datalists */}
      <datalist id="edpd-leader-suggestions">
        {leaderSuggestions.map((m) => (
          <option key={m._id} value={m.name} />
        ))}
      </datalist>
      <datalist id="edpd-chorister-suggestions">
        {choristerSuggestions.map((m) => (
          <option key={m._id} value={m.name} />
        ))}
      </datalist>
      <datalist id="edpd-musical-keys">
        {MUSICAL_KEYS.map((key) => (
          <option key={key} value={key} />
        ))}
      </datalist>
      <datalist id="edpd-moment-suggestions">
        {momentSuggestions.map((moment) => (
          <option key={moment} value={moment} />
        ))}
      </datalist>

      {/* Independent 2-sub-tab bar */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-stone-200">
        <div
          role="tablist"
          aria-label={t('subTabsAria')}
          className="flex items-center gap-6 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'plans'}
            onClick={() => setActiveSubTab('plans')}
            className={`inline-flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeSubTab === 'plans'
                ? 'border-slate-950 text-slate-950'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('subTabs.plans')}</span>
            <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
              · {plans.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'songs'}
            onClick={() => setActiveSubTab('songs')}
            className={`inline-flex items-center gap-2 pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeSubTab === 'songs'
                ? 'border-slate-950 text-slate-950'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Music className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('subTabs.songs')}</span>
            <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
              · {songs.length}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 pb-3 text-xs font-medium text-slate-600">
          <Link
            href="/plan-adoration"
            className="inline-flex items-center gap-1 hover:text-slate-950 transition-colors"
          >
            <span>{t('previewPlanLink')}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <span className="text-stone-300" aria-hidden="true">
            ·
          </span>
          <Link
            href="/chants"
            className="inline-flex items-center gap-1 hover:text-slate-950 transition-colors"
          >
            <span>{t('previewChantsLink')}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 1: PLANS D'ADORATION                                      */}
      {/* ================================================================= */}
      {activeSubTab === 'plans' && (
        <div className="space-y-6">
          {/* Plan Selector Bar + Status Readout */}
          <div className="border border-stone-200 rounded-sm bg-stone-50/70 p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="worship-plan-selector"
                  className="block text-[11px] uppercase tracking-[0.18em] font-medium text-slate-500 mb-1.5"
                >
                  {t('selectPlanLabel')}
                </label>
                <select
                  id="worship-plan-selector"
                  value={draft._id ?? '__new__'}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      handleStartNewPlan();
                    } else {
                      handleSelectExistingPlan(e.target.value);
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  {draft._id === null && (
                    <option value="__new__">{t('newPlanOption')}</option>
                  )}
                  {plans.map((plan) => {
                    const statusLabel =
                      plan.isPublished === false
                        ? t('statusDraft')
                        : t('statusPublished');
                    return (
                      <option key={plan._id} value={plan._id}>
                        {plan.date} · {statusLabel}
                        {plan.leader ? ` · ${plan.leader}` : ''}
                        {plan.title ? ` — ${plan.title}` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <button
                type="button"
                onClick={handleStartNewPlan}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium border border-slate-950 bg-slate-950 text-white rounded-sm hover:bg-slate-800 transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t('newPlanButton')}</span>
              </button>
            </div>

            {/* Editorial publication status line (zero pill badge) */}
            <div className="pt-2.5 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[11px] uppercase tracking-[0.18em] font-medium text-slate-500">
                  {t('statusLabel')}
                </span>
                <span className="text-stone-300" aria-hidden="true">
                  ·
                </span>
                {draft.isPublished && draft._id ? (
                  <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-emerald-800">
                    {t('statusPublished')}
                  </span>
                ) : (
                  <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-amber-800">
                    {t('statusDraft')}
                  </span>
                )}
              </div>
              <span className="text-slate-500">
                {draft.isPublished && draft._id
                  ? t('statusPublishedHint')
                  : t('statusDraftHint')}
              </span>
            </div>
          </div>

          {/* Discreet Collapsible Panel: Recent Services by Leader */}
          {leadersHistory.length > 0 && activeHistoryLeader && (
            <div className="border border-stone-200 rounded-sm bg-white">
              <button
                type="button"
                aria-expanded={isLeaderDrawerOpen}
                onClick={() => setIsLeaderDrawerOpen((prev) => !prev)}
                className="w-full cursor-pointer px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-stone-50/70 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <History
                    className="w-4 h-4 text-amber-800 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-900">
                    {t('leaderDrawer.toggleTitle')}
                  </span>
                  <span
                    className="text-stone-300"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <span className="text-xs text-slate-500">
                    {t('leaderDrawer.leadersCount', {
                      count: leadersHistory.length,
                    })}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isLeaderDrawerOpen ? 'rotate-180 text-slate-900' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isLeaderDrawerOpen && (
                <div className="border-t border-stone-200 p-4 sm:p-5 space-y-4 bg-stone-50/40">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <label
                        htmlFor="admin-leader-history-select"
                        className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-500 mb-1.5"
                      >
                        {t('leaderDrawer.selectLabel')}
                      </label>
                      <select
                        id="admin-leader-history-select"
                        value={activeHistoryLeader.normalizedKey}
                        onChange={(event) => {
                          setSelectedHistoryLeaderKey(event.target.value);
                          setExpandedAdminHistoryIds({});
                        }}
                        className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                      >
                        {leadersHistory.map((entry) => {
                          const shortDate = formatWorshipDate(
                            entry.lastService.date,
                            locale as AppLocale,
                            'short',
                          );
                          return (
                            <option
                              key={entry.normalizedKey}
                              value={entry.normalizedKey}
                            >
                              {entry.leaderName} ({shortDate})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleReuseLeaderLastService(activeHistoryLeader)
                      }
                      disabled={activeHistoryLeader.lastService.songs.length === 0}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wide border border-slate-950 bg-slate-950 text-white rounded-sm hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('leaderDrawer.reuseButton')}</span>
                    </button>
                  </div>

                  {/* Compact Closed List of Sundays -> Click to Expand Songs */}
                  <div className="rounded-sm border border-stone-200 bg-white divide-y divide-stone-200 max-h-96 overflow-y-auto">
                    {[
                      activeHistoryLeader.lastService,
                      ...activeHistoryLeader.previousServices,
                    ].map((service) => {
                      const isServiceOpen = Boolean(
                        expandedAdminHistoryIds[service.planId],
                      );
                      return (
                        <div key={service.planId}>
                          <button
                            type="button"
                            aria-expanded={isServiceOpen}
                            onClick={() =>
                              setExpandedAdminHistoryIds((prev) => ({
                                ...prev,
                                [service.planId]: !prev[service.planId],
                              }))
                            }
                            className="w-full cursor-pointer px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-stone-50/80 transition-colors"
                          >
                            <span className="font-serif text-sm font-semibold text-slate-950">
                              {formatWorshipDate(
                                service.date,
                                locale as AppLocale,
                                'compactLong',
                              )}
                            </span>
                            <span className="flex items-center gap-2 text-xs font-medium text-slate-500 shrink-0">
                              <span>
                                {t('leaderDrawer.songCount', {
                                  count: service.songs.length,
                                })}
                              </span>
                              {isServiceOpen ? (
                                <ChevronDown
                                  className="w-3.5 h-3.5 text-slate-900"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronRight
                                  className="w-3.5 h-3.5 text-slate-400"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                          </button>

                          {isServiceOpen && (
                            <div className="border-t border-stone-200 bg-stone-50/40 px-3.5 py-2">
                              {service.songs.length === 0 ? (
                                <p className="py-1.5 text-xs italic text-slate-500">
                                  {t('leaderDrawer.noSongs')}
                                </p>
                              ) : (
                                <ul className="divide-y divide-stone-200/70">
                                  {service.songs.map((item) => {
                                    const ref = formatSongReference({
                                      hymnBook: item.hymnBook,
                                      hymnNumber: item.hymnNumber,
                                    });
                                    return (
                                      <li
                                        key={item._key}
                                        className="py-1.5 flex items-center justify-between gap-2 text-xs"
                                      >
                                        <span className="flex items-center gap-1.5 min-w-0">
                                          <Music
                                            className="w-3.5 h-3.5 text-slate-400 shrink-0"
                                            aria-hidden="true"
                                          />
                                          <span className="font-serif text-sm text-slate-900 truncate">
                                            {item.title}
                                          </span>
                                          {ref && (
                                            <span className="text-[11px] uppercase tracking-[0.12em] text-amber-700 shrink-0">
                                              · {ref}
                                            </span>
                                          )}
                                        </span>
                                        {item.key && (
                                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 shrink-0">
                                            <Music2
                                              className="w-3 h-3 text-slate-600"
                                              aria-hidden="true"
                                            />
                                            <span>{item.key}</span>
                                          </span>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-6">
            {/* ----------------------------------------------------------- */}
            {/* ÉTAPE A — L'EN-TÊTE DU PLAN (LA BASE)                       */}
            {/* ----------------------------------------------------------- */}
            <section className="border border-stone-200 rounded-sm bg-white p-5 sm:p-6 space-y-5">
              <div className="border-b border-stone-200 pb-3 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] font-medium text-amber-800">
                    {t('stepAEyebrow')}
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-950">
                    {t('stepATitle')}
                  </h2>
                </div>

                {/* Live Theme Preview derived from outfitColors.ts */}
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-4 h-4 rounded-sm border border-stone-300"
                      style={{ backgroundColor: themePreview.primary }}
                      aria-hidden="true"
                    />
                    <span
                      className="w-4 h-4 rounded-sm border border-stone-300"
                      style={{ backgroundColor: themePreview.secondary }}
                      aria-hidden="true"
                    />
                  </span>
                  <span>
                    {draft.isFreeChoice || resolvedDressSwatches.length === 0
                      ? t('themePreviewAuto')
                      : resolvedDressSwatches.map((s) => s.label).join(' · ')}
                  </span>
                </div>
              </div>

              {/* Date + Optional Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="wp-date"
                    className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                  >
                    {t('dateLabel')} *
                  </label>
                  <input
                    id="wp-date"
                    type="date"
                    required
                    value={draft.date}
                    onChange={(e) =>
                      setDraft({ ...draft, date: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wp-title"
                    className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                  >
                    {t('titleLabel')}
                  </label>
                  <input
                    id="wp-title"
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      setDraft({ ...draft, title: e.target.value })
                    }
                    placeholder={t('titlePlaceholder')}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              {/* Leader + Global Musical Keys */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6">
                  <label
                    htmlFor="wp-leader"
                    className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                  >
                    {t('leaderLabel')} *
                  </label>
                  <input
                    id="wp-leader"
                    type="text"
                    required
                    list="edpd-leader-suggestions"
                    value={draft.leader}
                    onChange={(e) =>
                      setDraft({ ...draft, leader: e.target.value })
                    }
                    placeholder={t('leaderPlaceholder')}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>

                <div className="md:col-span-3">
                  <label
                    htmlFor="wp-adoration-key"
                    className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                  >
                    <Music2 className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    <span>{t('adorationKeyLabel')}</span>
                  </label>
                  <input
                    id="wp-adoration-key"
                    type="text"
                    list="edpd-musical-keys"
                    value={draft.adorationKey}
                    onChange={(e) =>
                      setDraft({ ...draft, adorationKey: e.target.value })
                    }
                    placeholder="Ab, G, Bb…"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>

                <div className="md:col-span-3">
                  <label
                    htmlFor="wp-kompa-key"
                    className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                  >
                    <Music2 className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    <span>{t('kompaKeyLabel')}</span>
                  </label>
                  <input
                    id="wp-kompa-key"
                    type="text"
                    list="edpd-musical-keys"
                    value={draft.kompaKey}
                    onChange={(e) =>
                      setDraft({ ...draft, kompaKey: e.target.value })
                    }
                    placeholder="C, F, G…"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              {/* Choristers & Backups (side-by-side, directly visible) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-stone-100">
                {/* Choristers */}
                <div>
                  <label
                    htmlFor="wp-chorister-input"
                    className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                  >
                    <Users className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    <span>
                      {t('choristersLabel')} ({draft.choristers.length})
                    </span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="wp-chorister-input"
                      type="text"
                      list="edpd-chorister-suggestions"
                      value={newChorister}
                      onChange={(e) => setNewChorister(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddChorister();
                        }
                      }}
                      placeholder={t('choristerPlaceholder')}
                      className="flex-1 min-w-0 px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                    <button
                      type="button"
                      onClick={handleAddChorister}
                      className="px-3 py-2 text-xs font-medium border border-stone-300 rounded-sm text-slate-800 hover:border-slate-900 transition-colors shrink-0"
                    >
                      {t('addButton')}
                    </button>
                  </div>
                  {draft.choristers.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {draft.choristers.map((name, idx) => (
                        <span
                          key={`${name}-${idx}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-stone-200 rounded-sm bg-stone-50 text-slate-800"
                        >
                          <span>{name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveChorister(idx)}
                            aria-label={t('removeItemAria', { name })}
                            className="text-slate-400 hover:text-red-700"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Backups */}
                <div>
                  <label
                    htmlFor="wp-backup-input"
                    className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                  >
                    <Users className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    <span>
                      {t('backupLabel')} ({draft.backup.length})
                    </span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="wp-backup-input"
                      type="text"
                      list="edpd-chorister-suggestions"
                      value={newBackup}
                      onChange={(e) => setNewBackup(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddBackup();
                        }
                      }}
                      placeholder={t('backupPlaceholder')}
                      className="flex-1 min-w-0 px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                    <button
                      type="button"
                      onClick={handleAddBackup}
                      className="px-3 py-2 text-xs font-medium border border-stone-300 rounded-sm text-slate-800 hover:border-slate-900 transition-colors shrink-0"
                    >
                      {t('addButton')}
                    </button>
                  </div>
                  {draft.backup.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {draft.backup.map((name, idx) => (
                        <span
                          key={`${name}-${idx}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-stone-200 rounded-sm bg-stone-50 text-slate-800"
                        >
                          <span>{name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveBackup(idx)}
                            aria-label={t('removeItemAria', { name })}
                            className="text-slate-400 hover:text-red-700"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Dress Code / Outfit Colors */}
              <div className="pt-4 border-t border-stone-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600">
                    <Shirt className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    <span>{t('dressCodeLabel')}</span>
                  </span>

                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.isFreeChoice}
                      onChange={(e) =>
                        setDraft({ ...draft, isFreeChoice: e.target.checked })
                      }
                      className="rounded-sm border-stone-300 text-slate-950 focus:ring-slate-900"
                    />
                    <span>{t('dressFreeChoice')}</span>
                  </label>
                </div>

                {!draft.isFreeChoice && (
                  <div className="space-y-2.5">
                    {draft.dressColors.map((color) => {
                      const presetOption = OUTFIT_COLORS.find(
                        (o) => o.value === color.preset,
                      );
                      const swatchHex =
                        color.preset === 'autre'
                          ? HEX_COLOR_PATTERN.test(color.customHex.trim())
                            ? color.customHex.trim()
                            : '#94A3B8'
                          : presetOption?.hex ?? '#94A3B8';

                      return (
                        <div
                          key={color._key}
                          className="flex flex-wrap items-center gap-2 p-2.5 border border-stone-200 rounded-sm bg-stone-50/60"
                        >
                          <span
                            className="w-4 h-4 rounded-sm border border-stone-300 shrink-0"
                            style={{ backgroundColor: swatchHex }}
                            aria-hidden="true"
                          />
                          <select
                            value={color.preset}
                            onChange={(e) =>
                              handleUpdateDressColor(color._key, {
                                preset: e.target.value,
                              })
                            }
                            aria-label={t('dressColorSelectAria')}
                            className="px-2.5 py-1.5 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                          >
                            {OUTFIT_COLORS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {locale === 'en' ? opt.labelEn : opt.labelFr}
                              </option>
                            ))}
                          </select>

                          {color.preset === 'autre' && (
                            <>
                              <input
                                type="text"
                                value={color.customName}
                                onChange={(e) =>
                                  handleUpdateDressColor(color._key, {
                                    customName: e.target.value,
                                  })
                                }
                                placeholder={t('customColorNamePlaceholder')}
                                className="w-36 px-2.5 py-1.5 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                              />
                              <input
                                type="text"
                                value={color.customHex}
                                onChange={(e) =>
                                  handleUpdateDressColor(color._key, {
                                    customHex: e.target.value,
                                  })
                                }
                                placeholder="#10B981"
                                className="w-24 px-2.5 py-1.5 text-xs font-mono border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                              />
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemoveDressColor(color._key)}
                            aria-label={t('removeColorAria')}
                            className="ml-auto p-1 text-slate-400 hover:text-red-700"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}

                    {draft.dressColors.length < 3 && (
                      <button
                        type="button"
                        onClick={handleAddDressColor}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-dashed border-stone-300 rounded-sm text-slate-700 hover:border-slate-900 hover:text-slate-950 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('addColorButton')}</span>
                      </button>
                    )}
                  </div>
                )}

                <input
                  type="text"
                  value={draft.variantNote}
                  onChange={(e) =>
                    setDraft({ ...draft, variantNote: e.target.value })
                  }
                  placeholder={t('dressNotePlaceholder')}
                  className="w-full px-3 py-2 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>
            </section>

            {/* ----------------------------------------------------------- */}
            {/* ÉTAPE B — LE DÉROULEMENT PAR BLOCS (01, 02, 03...)          */}
            {/* ----------------------------------------------------------- */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2 pb-1">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] font-medium text-amber-800">
                    {t('stepBEyebrow')}
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-950">
                    {t('stepBTitle')}
                  </h2>
                </div>
                <span className="text-xs text-slate-500">
                  {t('blockCountLabel', { count: draft.orderOfService.length })}
                </span>
              </div>

              {draft.orderOfService.length === 0 ? (
                <div className="border border-dashed border-stone-300 rounded-sm bg-white p-8 text-center text-sm text-slate-500">
                  {t('orderEmpty')}
                </div>
              ) : (
                <div className="space-y-4">
                  {draft.orderOfService.map((block, blockIndex) => {
                    const blockNum = formatBlockIndex(blockIndex);

                    if (block._type === 'songBlock') {
                      const query = blockSearchQueries[block._key] ?? '';
                      const blockCategory =
                        blockCategoryFilters[block._key] ?? null;
                      const isSearchOpen =
                        openSearchBlockKey === block._key ||
                        query.trim().length > 0 ||
                        blockCategory !== null;
                      const matchingSongs = filterSongsList(
                        songs,
                        query,
                        'ALL',
                        blockCategory,
                      ).slice(0, 25);

                      return (
                        <div
                          key={block._key}
                          className="border border-stone-200 rounded-sm bg-white overflow-hidden"
                          style={{
                            borderLeftWidth: '3px',
                            borderLeftColor: themePreview.primary,
                          }}
                        >
                          {/* Song Block Header */}
                          <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-stone-200 bg-stone-50/70">
                            <span className="font-serif text-base font-bold text-slate-950 tabular-nums shrink-0">
                              {blockNum}
                            </span>
                            <span
                              className="w-px h-4 bg-stone-300 shrink-0"
                              aria-hidden="true"
                            />
                            <Music
                              className="w-4 h-4 text-slate-500 shrink-0"
                              aria-hidden="true"
                            />
                            <select
                              value={block.momentLabel}
                              onChange={(e) =>
                                handleUpdateSongBlock(block._key, {
                                  momentLabel: e.target.value,
                                })
                              }
                              aria-label={t('momentLabelAria')}
                              className="flex-1 min-w-[160px] px-2.5 py-1 text-sm font-semibold border border-stone-300 rounded-sm bg-white text-slate-950 focus:outline-none focus:border-slate-900"
                            >
                              {momentSuggestions.map((label) => (
                                <option key={label} value={label}>
                                  {label}
                                </option>
                              ))}
                              {!(momentSuggestions as readonly string[]).includes(
                                block.momentLabel,
                              ) &&
                                block.momentLabel.trim() && (
                                  <option value={block.momentLabel}>
                                    {block.momentLabel}
                                  </option>
                                )}
                            </select>

                            {/* Block key + outfit color swatch */}
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-sm border border-stone-300 shrink-0"
                                style={{
                                  backgroundColor: themePreview.primary,
                                }}
                                title={t('outfitColorPreviewTitle')}
                                aria-hidden="true"
                              />
                              <Music2
                                className="w-3.5 h-3.5 text-slate-500 shrink-0"
                                aria-hidden="true"
                              />
                              <input
                                type="text"
                                list="edpd-musical-keys"
                                value={block.blockKey}
                                onChange={(e) =>
                                  handleUpdateSongBlock(block._key, {
                                    blockKey: e.target.value,
                                  })
                                }
                                placeholder={t('blockKeyPlaceholder')}
                                aria-label={t('blockKeyAria')}
                                className="w-20 px-2 py-1 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                              />
                            </div>

                            {/* Reorder / Delete Block */}
                            <div className="flex items-center gap-1 ml-auto">
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(blockIndex, -1)}
                                disabled={blockIndex === 0}
                                aria-label={t('moveUpAria')}
                                className="p-1.5 text-slate-500 hover:text-slate-950 disabled:opacity-30"
                              >
                                <ArrowUp className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(blockIndex, 1)}
                                disabled={
                                  blockIndex === draft.orderOfService.length - 1
                                }
                                aria-label={t('moveDownAria')}
                                className="p-1.5 text-slate-500 hover:text-slate-950 disabled:opacity-30"
                              >
                                <ArrowDown className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveBlock(block._key)}
                                aria-label={t('deleteBlockAria')}
                                className="p-1.5 text-slate-400 hover:text-red-700"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          {/* Selected Songs in this Block */}
                          <div className="divide-y divide-stone-100">
                            {block.songs.length === 0 ? (
                              <p className="px-4 py-3 text-xs text-slate-500 italic">
                                {t('emptySongBlock')}
                              </p>
                            ) : (
                              block.songs.map((entry, songIndex) => {
                                const ref = formatSongReference(entry.song);
                                const effectiveKey =
                                  entry.customKey ||
                                  entry.song.defaultKey ||
                                  '';

                                return (
                                  <div
                                    key={entry._key}
                                    className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <Music
                                        className="w-4 h-4 text-slate-400 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <div className="min-w-0">
                                        <p className="text-sm font-medium text-slate-950 truncate">
                                          {entry.song.title}
                                        </p>
                                        <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
                                          {[ref, entry.song.language]
                                            .filter(Boolean)
                                            .join(' · ')}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className="w-2.5 h-2.5 rounded-sm border border-stone-300 shrink-0"
                                          style={{
                                            backgroundColor:
                                              themePreview.primary,
                                          }}
                                          aria-hidden="true"
                                        />
                                        <Music2
                                          className="w-3.5 h-3.5 text-slate-500"
                                          aria-hidden="true"
                                        />
                                        <input
                                          type="text"
                                          list="edpd-musical-keys"
                                          value={entry.customKey}
                                          onChange={(e) =>
                                            handleUpdateSongKey(
                                              block._key,
                                              entry._key,
                                              e.target.value,
                                            )
                                          }
                                          placeholder={effectiveKey || 'Ton'}
                                          aria-label={t('songKeyAria')}
                                          className="w-16 px-2 py-1 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                        />
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleMoveSongInBlock(
                                            block._key,
                                            songIndex,
                                            -1,
                                          )
                                        }
                                        disabled={songIndex === 0}
                                        aria-label={t('moveUpAria')}
                                        className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                                      >
                                        <ArrowUp
                                          className="w-3.5 h-3.5"
                                          aria-hidden="true"
                                        />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleMoveSongInBlock(
                                            block._key,
                                            songIndex,
                                            1,
                                          )
                                        }
                                        disabled={
                                          songIndex === block.songs.length - 1
                                        }
                                        aria-label={t('moveDownAria')}
                                        className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                                      >
                                        <ArrowDown
                                          className="w-3.5 h-3.5"
                                          aria-hidden="true"
                                        />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRemoveSongFromBlock(
                                            block._key,
                                            entry._key,
                                          )
                                        }
                                        aria-label={t('removeItemAria', {
                                          name: entry.song.title,
                                        })}
                                        className="p-1 text-slate-400 hover:text-red-700"
                                      >
                                        <X
                                          className="w-3.5 h-3.5"
                                          aria-hidden="true"
                                        />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          {/* Inline Instant-Search Song Selector + Quick Create Song Modal Trigger */}
                          <div className="px-4 py-3 bg-stone-50/50 border-t border-stone-100 space-y-2">
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                              <div className="relative flex-1 min-w-0">
                                <Search
                                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                                  aria-hidden="true"
                                />
                                <input
                                  type="search"
                                  value={query}
                                  onFocus={() => setOpenSearchBlockKey(block._key)}
                                  onChange={(e) => {
                                    setOpenSearchBlockKey(block._key);
                                    setBlockSearchQueries((prev) => ({
                                      ...prev,
                                      [block._key]: e.target.value,
                                    }));
                                  }}
                                  placeholder={t('pickerPlaceholder')}
                                  aria-label={t('pickerTitle')}
                                  className="w-full pl-9 pr-9 py-2 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                />
                                {isSearchOpen && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenSearchBlockKey(null);
                                      setBlockSearchQueries((prev) => ({
                                        ...prev,
                                        [block._key]: '',
                                      }));
                                      setBlockCategoryFilters((prev) => ({
                                        ...prev,
                                        [block._key]: null,
                                      }));
                                    }}
                                    aria-label={t('closeSearchAria')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900"
                                  >
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  openQuickCreateForBlock(
                                    'orderOfService',
                                    block._key,
                                    block.momentLabel,
                                    query,
                                    blockCategory,
                                  )
                                }
                                className="inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-stone-300 rounded-sm bg-white text-slate-800 hover:border-slate-900 hover:text-slate-950 transition-colors shrink-0 whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('quickNewSongButton')}</span>
                              </button>
                            </div>

                            {isSearchOpen && (
                              <div className="border border-stone-200 rounded-sm bg-white overflow-hidden">
                                {/* 3 Quick Filters: Adoration | Louange | Chœurs */}
                                <div className="px-3 py-2 bg-stone-50/80 border-b border-stone-200 flex items-center justify-between gap-2">
                                  <div
                                    role="group"
                                    aria-label={t('repertoire.momentFilterAria')}
                                    className="inline-flex rounded-sm border border-stone-300 bg-white divide-x divide-stone-300 overflow-hidden"
                                  >
                                    {(
                                      [
                                        {
                                          value: 'adoration',
                                          label: t('repertoire.momentAdoration'),
                                        },
                                        {
                                          value: 'louange',
                                          label: t('repertoire.momentLouange'),
                                        },
                                        {
                                          value: 'choeurs',
                                          label: t('repertoire.momentChoeurs'),
                                        },
                                      ] as const
                                    ).map((option) => (
                                      <button
                                        key={option.value}
                                        type="button"
                                        aria-pressed={blockCategory === option.value}
                                        onClick={() => {
                                          setOpenSearchBlockKey(block._key);
                                          setBlockCategoryFilters((prev) => ({
                                            ...prev,
                                            [block._key]:
                                              prev[block._key] === option.value
                                                ? null
                                                : option.value,
                                          }));
                                        }}
                                        className={`cursor-pointer px-2.5 py-1 text-[11px] font-semibold tracking-wide transition-colors ${
                                          blockCategory === option.value
                                            ? 'bg-slate-950 text-white'
                                            : 'text-slate-700 hover:bg-stone-50 hover:text-slate-950'
                                        }`}
                                      >
                                        {option.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="max-h-56 overflow-y-auto divide-y divide-stone-100">
                                  {matchingSongs.length === 0 ? (
                                    <div className="p-3 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                                      <span>{t('pickerNoResults')}</span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openQuickCreateForBlock(
                                            'orderOfService',
                                            block._key,
                                            block.momentLabel,
                                            query,
                                            blockCategory,
                                          )
                                        }
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-slate-950 bg-slate-950 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
                                      >
                                        <Plus className="w-3 h-3" aria-hidden="true" />
                                        <span>{t('quickNewSongButton')}</span>
                                      </button>
                                    </div>
                                  ) : (
                                    matchingSongs.map((song) => {
                                      const ref = formatSongReference(song);
                                      const categoryLabel =
                                        getWorshipCategoryLabel(
                                          song.worshipCategory,
                                          locale as AppLocale,
                                          'short',
                                        );
                                      const formattedLastDate = song.lastSungDate
                                        ? formatWorshipDate(
                                            song.lastSungDate,
                                            locale as AppLocale,
                                            'short',
                                          )
                                        : null;
                                      return (
                                        <button
                                          key={song._id}
                                          type="button"
                                          onClick={() =>
                                            handleInsertSongIntoBlock(
                                              block._key,
                                              song,
                                            )
                                          }
                                          className="w-full text-left px-3 py-2.5 hover:bg-stone-50 flex items-center justify-between gap-3 transition-colors"
                                        >
                                          <div className="min-w-0 flex-1 space-y-0.5">
                                            <p className="text-xs font-semibold text-slate-950 truncate">
                                              {song.title}
                                            </p>
                                            <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500 flex flex-wrap items-center gap-x-1.5">
                                              <span>
                                                {[ref, song.language]
                                                  .filter(Boolean)
                                                  .join(' · ')}
                                              </span>
                                              {categoryLabel && (
                                                <>
                                                  <span aria-hidden="true" className="text-stone-300">
                                                    ·
                                                  </span>
                                                  <span className="font-semibold text-[#1E1B4B]">
                                                    {categoryLabel}
                                                  </span>
                                                </>
                                              )}
                                            </p>
                                            <p className="text-[11px] text-slate-700 flex flex-wrap items-center gap-x-1.5">
                                              {formattedLastDate ? (
                                                <>
                                                  <strong className="font-semibold text-slate-900">
                                                    {t('repertoire.lastSungBoldPrefix')}
                                                    {formattedLastDate}
                                                  </strong>
                                                  {song.lastSungLeader && (
                                                    <>
                                                      <span aria-hidden="true" className="text-stone-300">
                                                        ·
                                                      </span>
                                                      <span>
                                                        {t('repertoire.leaderBoldPrefix')}
                                                        <strong className="font-semibold text-slate-900">
                                                          {song.lastSungLeader}
                                                        </strong>
                                                      </span>
                                                    </>
                                                  )}
                                                  {song.lastSungKey && (
                                                    <>
                                                      <span aria-hidden="true" className="text-stone-300">
                                                        ·
                                                      </span>
                                                      <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900">
                                                        <Music2
                                                          className="w-2.5 h-2.5 text-slate-600"
                                                          aria-hidden="true"
                                                        />
                                                        <span>
                                                          {song.lastSungKey}
                                                        </span>
                                                      </span>
                                                    </>
                                                  )}
                                                </>
                                              ) : (
                                                <strong className="font-semibold text-slate-900">
                                                  {t('repertoire.neverSungShort')}
                                                </strong>
                                              )}
                                            </p>
                                          </div>
                                          <div className="flex items-center gap-2 shrink-0 text-xs text-slate-600">
                                            {song.defaultKey && (
                                              <span className="inline-flex items-center gap-1 font-medium">
                                                <Music2
                                                  className="w-3 h-3 text-slate-400"
                                                  aria-hidden="true"
                                                />
                                                <span>{song.defaultKey}</span>
                                              </span>
                                            )}
                                            <Plus
                                              className="w-3.5 h-3.5 text-slate-500"
                                              aria-hidden="true"
                                            />
                                          </div>
                                        </button>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <span>{t('repertoireHintInline')}</span>
                              <button
                                type="button"
                                onClick={() => setActiveSubTab('songs')}
                                className="font-medium text-slate-700 hover:text-slate-950 underline underline-offset-2 transition-colors"
                              >
                                {t('openRepertoireLink')}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    // Liturgy Block (exact Sanity Studio schema options)
                    return (
                      <div
                        key={block._key}
                        className="border border-stone-200 rounded-sm bg-stone-50/50 overflow-hidden"
                      >
                        <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-stone-200 bg-stone-100/60">
                          <span className="font-serif text-base font-bold text-slate-950 tabular-nums shrink-0">
                            {blockNum}
                          </span>
                          <span
                            className="w-px h-4 bg-stone-300 shrink-0"
                            aria-hidden="true"
                          />
                          <BookOpen
                            className="w-4 h-4 text-slate-600 shrink-0"
                            aria-hidden="true"
                          />
                          <select
                            value={block.type}
                            onChange={(e) =>
                              handleUpdateLiturgyBlock(block._key, {
                                type: e.target.value as LiturgyBlockType,
                              })
                            }
                            aria-label={t('liturgyTypeAria')}
                            className="px-2.5 py-1 text-sm font-semibold border border-stone-300 rounded-sm bg-white text-slate-950 focus:outline-none focus:border-slate-900"
                          >
                            {LITURGY_TYPE_OPTIONS.map((typeOption) => (
                              <option key={typeOption} value={typeOption}>
                                {t(`liturgyTypes.${typeOption}`)}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1 ml-auto">
                            <button
                              type="button"
                              onClick={() => handleMoveBlock(blockIndex, -1)}
                              disabled={blockIndex === 0}
                              aria-label={t('moveUpAria')}
                              className="p-1.5 text-slate-500 hover:text-slate-950 disabled:opacity-30"
                            >
                              <ArrowUp className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveBlock(blockIndex, 1)}
                              disabled={
                                blockIndex === draft.orderOfService.length - 1
                              }
                              aria-label={t('moveDownAria')}
                              className="p-1.5 text-slate-500 hover:text-slate-950 disabled:opacity-30"
                            >
                              <ArrowDown className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveBlock(block._key)}
                              aria-label={t('deleteBlockAria')}
                              className="p-1.5 text-slate-400 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="p-4 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input
                              type="text"
                              value={block.scriptureReference}
                              onChange={(e) =>
                                handleUpdateLiturgyBlock(block._key, {
                                  scriptureReference: e.target.value,
                                })
                              }
                              placeholder={t('scriptureRefPlaceholder')}
                              className="px-3 py-2 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                            />
                            <input
                              type="text"
                              value={block.person}
                              onChange={(e) =>
                                handleUpdateLiturgyBlock(block._key, {
                                  person: e.target.value,
                                })
                              }
                              placeholder={t('readerPlaceholder')}
                              className="px-3 py-2 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                            />
                            <select
                              value={block.bibleVersion}
                              onChange={(e) =>
                                handleUpdateLiturgyBlock(block._key, {
                                  bibleVersion: e.target.value,
                                })
                              }
                              aria-label={t('versionOptional')}
                              className="px-3 py-2 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                            >
                              <option value="">{t('versionOptional')}</option>
                              {BIBLE_VERSIONS.map((v) => (
                                <option key={v.value} value={v.value}>
                                  {v.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {block.bibleVersion === 'Autre' && (
                            <input
                              type="text"
                              value={block.customBibleVersion}
                              onChange={(e) =>
                                handleUpdateLiturgyBlock(block._key, {
                                  customBibleVersion: e.target.value,
                                })
                              }
                              placeholder={t('customBibleVersionPlaceholder')}
                              className="w-full sm:w-64 px-3 py-2 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                            />
                          )}

                          <textarea
                            rows={3}
                            value={block.scriptureText}
                            onChange={(e) =>
                              handleUpdateLiturgyBlock(block._key, {
                                scriptureText: e.target.value,
                              })
                            }
                            placeholder={t('scriptureTextPlaceholder')}
                            className="w-full px-3 py-2 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Bottom Block Action Bar: + Bloc de chant & + Bloc liturgique */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAddSongBlock}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-slate-950 bg-white text-slate-950 rounded-sm hover:bg-stone-50 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <Music className="w-4 h-4 text-slate-600" aria-hidden="true" />
                  <span>{t('addSongBlockButton')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddLiturgyBlock}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-stone-300 bg-white text-slate-800 rounded-sm hover:border-slate-900 hover:text-slate-950 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <BookOpen
                    className="w-4 h-4 text-slate-600"
                    aria-hidden="true"
                  />
                  <span>{t('addLiturgyBlockButton')}</span>
                </button>
              </div>
            </section>

            {/* ----------------------------------------------------------- */}
            {/* SECTION SAINTE-CÈNE (OPTIONNELLE)                           */}
            {/* ----------------------------------------------------------- */}
            <section className="border border-stone-200 rounded-sm bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] font-medium text-amber-800">
                    {t('communion.eyebrow')}
                  </p>
                  <h2 className="mt-1 font-serif text-lg font-bold tracking-tight text-slate-950">
                    {t('communion.title')}
                  </h2>
                </div>

                <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.holyCommunion.enabled}
                    onChange={(e) =>
                      handleUpdateCommunion({ enabled: e.target.checked })
                    }
                    className="rounded-sm border-stone-300 text-slate-950 focus:ring-slate-900"
                  />
                  <span>{t('communion.enableLabel')}</span>
                </label>
              </div>

              {draft.holyCommunion.enabled && (
                <div className="pt-4 border-t border-stone-200 space-y-4">
                  {/* Officiant & Scripture */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="wp-communion-officiant"
                        className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                      >
                        {t('communion.officiantLabel')}
                      </label>
                      <input
                        id="wp-communion-officiant"
                        type="text"
                        value={draft.holyCommunion.officiant}
                        onChange={(e) =>
                          handleUpdateCommunion({ officiant: e.target.value })
                        }
                        placeholder={t('communion.officiantPlaceholder')}
                        className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="wp-communion-scripture"
                        className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                      >
                        <BookOpen
                          className="w-3.5 h-3.5 text-slate-500"
                          aria-hidden="true"
                        />
                        <span>{t('communion.scriptureLabel')}</span>
                      </label>
                      <input
                        id="wp-communion-scripture"
                        type="text"
                        value={draft.holyCommunion.scripture}
                        onChange={(e) =>
                          handleUpdateCommunion({ scripture: e.target.value })
                        }
                        placeholder={t('communion.scripturePlaceholder')}
                        className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  {/* Holy Communion Ordered Blocks (Liturgical & Song Blocks) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600">
                        {t('communion.blocksLabel')} (
                        {draft.holyCommunion.items.length})
                      </p>
                    </div>

                    {draft.holyCommunion.items.length === 0 ? (
                      <p className="border border-dashed border-stone-300 rounded-sm px-4 py-4 text-center text-xs text-slate-500">
                        {t('communion.blocksEmpty')}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {draft.holyCommunion.items.map((block, blockIndex) => {
                          const blockNum = formatBlockIndex(blockIndex);

                          if (block._type === 'songBlock') {
                            const query = blockSearchQueries[block._key] ?? '';
                            const blockCategory =
                              blockCategoryFilters[block._key] ?? null;
                            const isSearchOpen =
                              openSearchBlockKey === block._key ||
                              query.trim().length > 0 ||
                              blockCategory !== null;
                            const matchingSongs = filterSongsList(
                              songs,
                              query,
                              'ALL',
                              blockCategory,
                            ).slice(0, 25);

                            return (
                              <div
                                key={block._key}
                                className="border border-stone-200 rounded-sm bg-white overflow-hidden"
                                style={{
                                  borderLeftWidth: '3px',
                                  borderLeftColor: themePreview.primary,
                                }}
                              >
                                <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 border-b border-stone-200 bg-stone-50/70">
                                  <span className="font-serif text-sm font-bold text-slate-950 tabular-nums shrink-0">
                                    {blockNum}
                                  </span>
                                  <span
                                    className="w-px h-4 bg-stone-300 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <Music
                                    className="w-3.5 h-3.5 text-slate-500 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <select
                                    value={block.momentLabel}
                                    onChange={(e) =>
                                      handleUpdateCommunionSongBlock(
                                        block._key,
                                        { momentLabel: e.target.value },
                                      )
                                    }
                                    aria-label={t('momentLabelAria')}
                                    className="flex-1 min-w-[140px] px-2 py-1 text-xs font-semibold border border-stone-300 rounded-sm bg-white text-slate-950 focus:outline-none focus:border-slate-900"
                                  >
                                    {momentSuggestions.map((label) => (
                                      <option key={label} value={label}>
                                        {label}
                                      </option>
                                    ))}
                                    {!(momentSuggestions as readonly string[]).includes(
                                      block.momentLabel,
                                    ) &&
                                      block.momentLabel.trim() && (
                                        <option value={block.momentLabel}>
                                          {block.momentLabel}
                                        </option>
                                      )}
                                  </select>

                                  <div className="flex items-center gap-1.5">
                                    <Music2
                                      className="w-3.5 h-3.5 text-slate-500 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <input
                                      type="text"
                                      list="edpd-musical-keys"
                                      value={block.blockKey}
                                      onChange={(e) =>
                                        handleUpdateCommunionSongBlock(
                                          block._key,
                                          { blockKey: e.target.value },
                                        )
                                      }
                                      placeholder={t('blockKeyPlaceholder')}
                                      aria-label={t('blockKeyAria')}
                                      className="w-16 px-2 py-1 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                    />
                                  </div>

                                  <div className="flex items-center gap-1 ml-auto">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMoveCommunionBlock(blockIndex, -1)
                                      }
                                      disabled={blockIndex === 0}
                                      aria-label={t('moveUpAria')}
                                      className="p-1 text-slate-500 hover:text-slate-950 disabled:opacity-30"
                                    >
                                      <ArrowUp
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMoveCommunionBlock(blockIndex, 1)
                                      }
                                      disabled={
                                        blockIndex ===
                                        draft.holyCommunion.items.length - 1
                                      }
                                      aria-label={t('moveDownAria')}
                                      className="p-1 text-slate-500 hover:text-slate-950 disabled:opacity-30"
                                    >
                                      <ArrowDown
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveCommunionBlock(block._key)
                                      }
                                      aria-label={t('deleteBlockAria')}
                                      className="p-1 text-slate-400 hover:text-red-700"
                                    >
                                      <Trash2
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </div>
                                </div>

                                {/* Songs in Communion Song Block */}
                                <div className="divide-y divide-stone-100">
                                  {block.songs.length === 0 ? (
                                    <p className="px-3.5 py-2.5 text-xs text-slate-500 italic">
                                      {t('emptySongBlock')}
                                    </p>
                                  ) : (
                                    block.songs.map((entry, songIndex) => {
                                      const ref = formatSongReference(
                                        entry.song,
                                      );
                                      const effectiveKey =
                                        entry.customKey ||
                                        entry.song.defaultKey ||
                                        '';
                                      return (
                                        <div
                                          key={entry._key}
                                          className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5"
                                        >
                                          <div className="flex items-center gap-2 min-w-0 flex-1">
                                            <Music
                                              className="w-3.5 h-3.5 text-slate-400 shrink-0"
                                              aria-hidden="true"
                                            />
                                            <div className="min-w-0">
                                              <p className="text-sm font-medium text-slate-950 truncate">
                                                {entry.song.title}
                                              </p>
                                              <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
                                                {[ref, entry.song.language]
                                                  .filter(Boolean)
                                                  .join(' · ')}
                                              </p>
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-1.5 shrink-0">
                                            <Music2
                                              className="w-3.5 h-3.5 text-slate-500"
                                              aria-hidden="true"
                                            />
                                            <input
                                              type="text"
                                              list="edpd-musical-keys"
                                              value={entry.customKey}
                                              onChange={(e) =>
                                                handleUpdateCommunionBlockSongKey(
                                                  block._key,
                                                  entry._key,
                                                  e.target.value,
                                                )
                                              }
                                              placeholder={
                                                effectiveKey || 'Ton'
                                              }
                                              aria-label={t('songKeyAria')}
                                              className="w-16 px-2 py-1 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                            />
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleMoveSongInCommunionBlock(
                                                  block._key,
                                                  songIndex,
                                                  -1,
                                                )
                                              }
                                              disabled={songIndex === 0}
                                              aria-label={t('moveUpAria')}
                                              className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                                            >
                                              <ArrowUp
                                                className="w-3.5 h-3.5"
                                                aria-hidden="true"
                                              />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleMoveSongInCommunionBlock(
                                                  block._key,
                                                  songIndex,
                                                  1,
                                                )
                                              }
                                              disabled={
                                                songIndex ===
                                                block.songs.length - 1
                                              }
                                              aria-label={t('moveDownAria')}
                                              className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                                            >
                                              <ArrowDown
                                                className="w-3.5 h-3.5"
                                                aria-hidden="true"
                                              />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleRemoveSongFromCommunionBlock(
                                                  block._key,
                                                  entry._key,
                                                )
                                              }
                                              aria-label={t('removeItemAria', {
                                                name: entry.song.title,
                                              })}
                                              className="p-1 text-slate-400 hover:text-red-700"
                                            >
                                              <X
                                                className="w-3.5 h-3.5"
                                                aria-hidden="true"
                                              />
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })
                                  )}
                                </div>

                                {/* Inline Song Search inside Communion Song Block + Quick Create */}
                                <div className="px-3.5 py-2.5 bg-stone-50/50 border-t border-stone-100 space-y-2">
                                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                    <div className="relative flex-1 min-w-0">
                                      <Search
                                        className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                                        aria-hidden="true"
                                      />
                                      <input
                                        type="search"
                                        value={query}
                                        onFocus={() =>
                                          setOpenSearchBlockKey(block._key)
                                        }
                                        onChange={(e) => {
                                          setOpenSearchBlockKey(block._key);
                                          setBlockSearchQueries((prev) => ({
                                            ...prev,
                                            [block._key]: e.target.value,
                                          }));
                                        }}
                                        placeholder={t(
                                          'communion.songSearchPlaceholder',
                                        )}
                                        aria-label={t('communion.songsLabel')}
                                        className="w-full pl-8 pr-8 py-1.5 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                      />
                                      {isSearchOpen && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenSearchBlockKey(null);
                                            setBlockSearchQueries((prev) => ({
                                              ...prev,
                                              [block._key]: '',
                                            }));
                                            setBlockCategoryFilters((prev) => ({
                                              ...prev,
                                              [block._key]: null,
                                            }));
                                          }}
                                          aria-label={t('closeSearchAria')}
                                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900"
                                        >
                                          <X
                                            className="w-3.5 h-3.5"
                                            aria-hidden="true"
                                          />
                                        </button>
                                      )}
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        openQuickCreateForBlock(
                                          'holyCommunion',
                                          block._key,
                                          block.momentLabel,
                                          query,
                                          blockCategory,
                                        )
                                      }
                                      className="inline-flex cursor-pointer items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-stone-300 rounded-sm bg-white text-slate-800 hover:border-slate-900 hover:text-slate-950 transition-colors shrink-0 whitespace-nowrap"
                                    >
                                      <Plus
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>{t('quickNewSongButton')}</span>
                                    </button>
                                  </div>

                                  {isSearchOpen && (
                                    <div className="border border-stone-200 rounded-sm bg-white overflow-hidden">
                                      {/* 3 Quick Filters: Adoration | Louange | Chœurs */}
                                      <div className="px-3 py-1.5 bg-stone-50/80 border-b border-stone-200 flex items-center justify-between gap-2">
                                        <div
                                          role="group"
                                          aria-label={t('repertoire.momentFilterAria')}
                                          className="inline-flex rounded-sm border border-stone-300 bg-white divide-x divide-stone-300 overflow-hidden"
                                        >
                                          {(
                                            [
                                              {
                                                value: 'adoration',
                                                label: t(
                                                  'repertoire.momentAdoration',
                                                ),
                                              },
                                              {
                                                value: 'louange',
                                                label: t(
                                                  'repertoire.momentLouange',
                                                ),
                                              },
                                              {
                                                value: 'choeurs',
                                                label: t(
                                                  'repertoire.momentChoeurs',
                                                ),
                                              },
                                            ] as const
                                          ).map((option) => (
                                            <button
                                              key={option.value}
                                              type="button"
                                              aria-pressed={
                                                blockCategory === option.value
                                              }
                                              onClick={() => {
                                                setOpenSearchBlockKey(
                                                  block._key,
                                                );
                                                setBlockCategoryFilters(
                                                  (prev) => ({
                                                    ...prev,
                                                    [block._key]:
                                                      prev[block._key] ===
                                                      option.value
                                                        ? null
                                                        : option.value,
                                                  }),
                                                );
                                              }}
                                              className={`cursor-pointer px-2.5 py-1 text-[11px] font-semibold tracking-wide transition-colors ${
                                                blockCategory === option.value
                                                  ? 'bg-slate-950 text-white'
                                                  : 'text-slate-700 hover:bg-stone-50 hover:text-slate-950'
                                              }`}
                                            >
                                              {option.label}
                                            </button>
                                          ))}
                                        </div>
                                      </div>

                                      <div className="max-h-48 overflow-y-auto divide-y divide-stone-100">
                                        {matchingSongs.length === 0 ? (
                                          <div className="p-2.5 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                                            <span>{t('pickerNoResults')}</span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openQuickCreateForBlock(
                                                  'holyCommunion',
                                                  block._key,
                                                  block.momentLabel,
                                                  query,
                                                  blockCategory,
                                                )
                                              }
                                              className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-slate-950 bg-slate-950 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
                                            >
                                              <Plus
                                                className="w-3 h-3"
                                                aria-hidden="true"
                                              />
                                              <span>
                                                {t('quickNewSongButton')}
                                              </span>
                                            </button>
                                          </div>
                                        ) : (
                                          matchingSongs.map((song) => {
                                            const ref = formatSongReference(song);
                                            const categoryLabel =
                                              getWorshipCategoryLabel(
                                                song.worshipCategory,
                                                locale as AppLocale,
                                                'short',
                                              );
                                            const formattedLastDate =
                                              song.lastSungDate
                                                ? formatWorshipDate(
                                                    song.lastSungDate,
                                                    locale as AppLocale,
                                                    'short',
                                                  )
                                                : null;
                                            return (
                                              <button
                                                key={song._id}
                                                type="button"
                                                onClick={() =>
                                                  handleInsertSongIntoCommunionBlock(
                                                    block._key,
                                                    song,
                                                  )
                                                }
                                                className="w-full text-left px-3 py-2.5 hover:bg-stone-50 flex items-center justify-between gap-3 transition-colors"
                                              >
                                                <div className="min-w-0 flex-1 space-y-0.5">
                                                  <p className="text-xs font-semibold text-slate-950 truncate">
                                                    {song.title}
                                                  </p>
                                                  <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500 flex flex-wrap items-center gap-x-1.5">
                                                    <span>
                                                      {[ref, song.language]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                    </span>
                                                    {categoryLabel && (
                                                      <>
                                                        <span
                                                          aria-hidden="true"
                                                          className="text-stone-300"
                                                        >
                                                          ·
                                                        </span>
                                                        <span className="font-semibold text-[#1E1B4B]">
                                                          {categoryLabel}
                                                        </span>
                                                      </>
                                                    )}
                                                  </p>
                                                  <p className="text-[11px] text-slate-700 flex flex-wrap items-center gap-x-1.5">
                                                    {formattedLastDate ? (
                                                      <>
                                                        <strong className="font-semibold text-slate-900">
                                                          {t(
                                                            'repertoire.lastSungBoldPrefix',
                                                          )}
                                                          {formattedLastDate}
                                                        </strong>
                                                        {song.lastSungLeader && (
                                                          <>
                                                            <span
                                                              aria-hidden="true"
                                                              className="text-stone-300"
                                                            >
                                                              ·
                                                            </span>
                                                            <span>
                                                              {t(
                                                                'repertoire.leaderBoldPrefix',
                                                              )}
                                                              <strong className="font-semibold text-slate-900">
                                                                {
                                                                  song.lastSungLeader
                                                                }
                                                              </strong>
                                                            </span>
                                                          </>
                                                        )}
                                                        {song.lastSungKey && (
                                                          <>
                                                            <span
                                                              aria-hidden="true"
                                                              className="text-stone-300"
                                                            >
                                                              ·
                                                            </span>
                                                            <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900">
                                                              <Music2
                                                                className="w-2.5 h-2.5 text-slate-600"
                                                                aria-hidden="true"
                                                              />
                                                              <span>
                                                                {song.lastSungKey}
                                                              </span>
                                                            </span>
                                                          </>
                                                        )}
                                                      </>
                                                    ) : (
                                                      <strong className="font-semibold text-slate-900">
                                                        {t(
                                                          'repertoire.neverSungShort',
                                                        )}
                                                      </strong>
                                                    )}
                                                  </p>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0 text-xs text-slate-600">
                                                  {song.defaultKey && (
                                                    <span className="inline-flex items-center gap-1 font-medium">
                                                      <Music2
                                                        className="w-3 h-3 text-slate-400"
                                                        aria-hidden="true"
                                                      />
                                                      <span>
                                                        {song.defaultKey}
                                                      </span>
                                                    </span>
                                                  )}
                                                  <Plus
                                                    className="w-3.5 h-3.5 text-slate-500"
                                                    aria-hidden="true"
                                                  />
                                                </div>
                                              </button>
                                            );
                                          })
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          }

                          // Liturgy Block inside Holy Communion
                          return (
                            <div
                              key={block._key}
                              className="border border-stone-200 rounded-sm bg-stone-50/50 overflow-hidden"
                            >
                              <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 border-b border-stone-200 bg-stone-100/60">
                                <span className="font-serif text-sm font-bold text-slate-950 tabular-nums shrink-0">
                                  {blockNum}
                                </span>
                                <span
                                  className="w-px h-4 bg-stone-300 shrink-0"
                                  aria-hidden="true"
                                />
                                <BookOpen
                                  className="w-3.5 h-3.5 text-slate-600 shrink-0"
                                  aria-hidden="true"
                                />
                                <select
                                  value={block.type}
                                  onChange={(e) =>
                                    handleUpdateCommunionLiturgyBlock(
                                      block._key,
                                      {
                                        type: e.target
                                          .value as LiturgyBlockType,
                                      },
                                    )
                                  }
                                  aria-label={t('liturgyTypeAria')}
                                  className="px-2 py-1 text-xs font-semibold border border-stone-300 rounded-sm bg-white text-slate-950 focus:outline-none focus:border-slate-900"
                                >
                                  {LITURGY_TYPE_OPTIONS.map((typeOption) => (
                                    <option key={typeOption} value={typeOption}>
                                      {t(`liturgyTypes.${typeOption}`)}
                                    </option>
                                  ))}
                                </select>

                                <div className="flex items-center gap-1 ml-auto">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleMoveCommunionBlock(blockIndex, -1)
                                    }
                                    disabled={blockIndex === 0}
                                    aria-label={t('moveUpAria')}
                                    className="p-1 text-slate-500 hover:text-slate-950 disabled:opacity-30"
                                  >
                                    <ArrowUp
                                      className="w-3.5 h-3.5"
                                      aria-hidden="true"
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleMoveCommunionBlock(blockIndex, 1)
                                    }
                                    disabled={
                                      blockIndex ===
                                      draft.holyCommunion.items.length - 1
                                    }
                                    aria-label={t('moveDownAria')}
                                    className="p-1 text-slate-500 hover:text-slate-950 disabled:opacity-30"
                                  >
                                    <ArrowDown
                                      className="w-3.5 h-3.5"
                                      aria-hidden="true"
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveCommunionBlock(block._key)
                                    }
                                    aria-label={t('deleteBlockAria')}
                                    className="p-1 text-slate-400 hover:text-red-700"
                                  >
                                    <Trash2
                                      className="w-3.5 h-3.5"
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>
                              </div>

                              <div className="p-3.5 space-y-2.5">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                  <input
                                    type="text"
                                    value={block.scriptureReference}
                                    onChange={(e) =>
                                      handleUpdateCommunionLiturgyBlock(
                                        block._key,
                                        { scriptureReference: e.target.value },
                                      )
                                    }
                                    placeholder={t('scriptureRefPlaceholder')}
                                    className="px-2.5 py-1.5 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                  />
                                  <input
                                    type="text"
                                    value={block.person}
                                    onChange={(e) =>
                                      handleUpdateCommunionLiturgyBlock(
                                        block._key,
                                        { person: e.target.value },
                                      )
                                    }
                                    placeholder={t('readerPlaceholder')}
                                    className="px-2.5 py-1.5 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                  />
                                  <select
                                    value={block.bibleVersion}
                                    onChange={(e) =>
                                      handleUpdateCommunionLiturgyBlock(
                                        block._key,
                                        { bibleVersion: e.target.value },
                                      )
                                    }
                                    aria-label={t('versionOptional')}
                                    className="px-2.5 py-1.5 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                  >
                                    <option value="">
                                      {t('versionOptional')}
                                    </option>
                                    {BIBLE_VERSIONS.map((v) => (
                                      <option key={v.value} value={v.value}>
                                        {v.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                {block.bibleVersion === 'Autre' && (
                                  <input
                                    type="text"
                                    value={block.customBibleVersion}
                                    onChange={(e) =>
                                      handleUpdateCommunionLiturgyBlock(
                                        block._key,
                                        { customBibleVersion: e.target.value },
                                      )
                                    }
                                    placeholder={t(
                                      'customBibleVersionPlaceholder',
                                    )}
                                    className="w-full sm:w-64 px-2.5 py-1.5 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                  />
                                )}

                                <textarea
                                  rows={2}
                                  value={block.scriptureText}
                                  onChange={(e) =>
                                    handleUpdateCommunionLiturgyBlock(
                                      block._key,
                                      { scriptureText: e.target.value },
                                    )
                                  }
                                  placeholder={t('scriptureTextPlaceholder')}
                                  className="w-full px-2.5 py-1.5 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Two clear buttons inside Holy Communion: + Bloc liturgique & + Bloc de chant */}
                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleAddCommunionLiturgyBlock}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-stone-300 bg-white text-slate-800 rounded-sm hover:border-slate-900 hover:text-slate-950 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <BookOpen
                          className="w-3.5 h-3.5 text-slate-600"
                          aria-hidden="true"
                        />
                        <span>{t('addLiturgyBlockButton')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleAddCommunionSongBlock}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-slate-950 bg-white text-slate-950 rounded-sm hover:bg-stone-50 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <Music
                          className="w-3.5 h-3.5 text-slate-600"
                          aria-hidden="true"
                        />
                        <span>{t('addSongBlockButton')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Liturgical Notes */}
                  <div>
                    <label
                      htmlFor="wp-communion-notes"
                      className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                    >
                      {t('communion.notesLabel')}
                    </label>
                    <textarea
                      id="wp-communion-notes"
                      rows={3}
                      value={draft.holyCommunion.notes}
                      onChange={(e) =>
                        handleUpdateCommunion({ notes: e.target.value })
                      }
                      placeholder={t('communion.notesPlaceholder')}
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Empty Song Block Gentle Note */}
            {hasEmptySongBlock && (
              <p className="text-xs text-amber-900 border border-amber-200 bg-amber-50/70 rounded-sm px-4 py-2.5">
                {t('emptySongBlockSaveNote')}
              </p>
            )}

            {/* Feedback & Dual Save Actions (Draft vs Publish) */}
            {errorMessage && (
              <div
                role="alert"
                className="border border-red-200 bg-red-50 rounded-sm px-4 py-3 text-sm text-red-800"
              >
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="border border-emerald-200 bg-emerald-50 rounded-sm px-4 py-3 text-sm text-emerald-900 flex items-center gap-2"
              >
                <CheckCircle2
                  className="w-4 h-4 text-emerald-700 shrink-0"
                  aria-hidden="true"
                />
                <span>{successMessage}</span>
              </div>
            )}

            <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <p className="text-xs text-slate-500">{t('publishSyncHint')}</p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={savingMode !== null}
                  onClick={() => void savePlan(false)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium border border-stone-300 bg-white text-slate-800 rounded-sm hover:border-slate-900 hover:text-slate-950 disabled:opacity-60 transition-colors"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {savingMode === 'draft'
                      ? t('savingDraftButton')
                      : t('saveDraftButton')}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={savingMode !== null}
                  onClick={() => void savePlan(true)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold bg-slate-900 text-white rounded-sm hover:bg-slate-800 disabled:opacity-60 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {savingMode === 'publish'
                      ? t('publishingButton')
                      : t('publishPlanButton')}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: RÉPERTOIRE DES CHANTS (INDEPENDENT)                    */}
      {/* ================================================================= */}
      {activeSubTab === 'songs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Browse & Search Repertoire */}
          <div className="lg:col-span-7 border border-stone-200 rounded-sm bg-white overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50/70 space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] font-medium text-amber-800">
                    {t('repertoire.listEyebrow')}
                  </p>
                  <h2 className="mt-1 font-serif text-lg font-bold tracking-tight text-slate-950">
                    {t('repertoire.listTitle')} ({filteredRepertoireSongs.length})
                  </h2>
                </div>

                {/* Language & Worship Moment Filters (editorial, zero pill badges) */}
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    role="group"
                    aria-label={t('repertoire.momentFilterAria')}
                    className="flex items-center gap-1 border border-stone-300 rounded-sm bg-white p-0.5"
                  >
                    {(
                      [
                        {
                          value: 'adoration',
                          label: t('repertoire.momentAdoration'),
                        },
                        {
                          value: 'louange',
                          label: t('repertoire.momentLouange'),
                        },
                        {
                          value: 'choeurs',
                          label: t('repertoire.momentChoeurs'),
                        },
                      ] as const
                    ).map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={repertoireCategoryFilter === option.value}
                        onClick={() =>
                          setRepertoireCategoryFilter((prev) =>
                            prev === option.value ? null : option.value,
                          )
                        }
                        className={`cursor-pointer px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] font-semibold rounded-sm transition-colors ${
                          repertoireCategoryFilter === option.value
                            ? 'bg-slate-950 text-white'
                            : 'text-slate-600 hover:text-slate-950'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 border border-stone-300 rounded-sm bg-white p-0.5">
                    {(['ALL', 'FR', 'KR', 'EN'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setRepertoireLangFilter(lang)}
                        className={`px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] font-medium rounded-sm transition-colors ${
                          repertoireLangFilter === lang
                            ? 'bg-slate-950 text-white'
                            : 'text-slate-600 hover:text-slate-950'
                        }`}
                      >
                        {lang === 'ALL' ? t('repertoire.filterAll') : lang}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={repertoireSearch}
                  onChange={(e) => setRepertoireSearch(e.target.value)}
                  placeholder={t('pickerPlaceholder')}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              {/* Duplicate Detection Banner with Quick Filter */}
              {duplicateSummary.extraCount > 0 && (
                <div className="border border-amber-300 bg-amber-50/70 rounded-sm px-3.5 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <AlertTriangle
                      className="w-3.5 h-3.5 text-amber-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {t('repertoire.duplicateBanner', {
                        count: duplicateSummary.extraCount,
                      })}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowDuplicatesOnly((prev) => !prev)}
                    className={`cursor-pointer rounded-sm border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      showDuplicatesOnly
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-amber-400 bg-white text-amber-950 hover:border-slate-950 hover:text-slate-950'
                    }`}
                  >
                    {showDuplicatesOnly
                      ? t('repertoire.showAllSongsButton')
                      : t('repertoire.showDuplicatesButton')}
                  </button>
                </div>
              )}

              {repertoireDeleteMessage && (
                <div
                  role={
                    repertoireDeleteMessage.kind === 'error'
                      ? 'alert'
                      : 'status'
                  }
                  className={`rounded-sm border px-3 py-2 text-xs ${
                    repertoireDeleteMessage.kind === 'error'
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  {repertoireDeleteMessage.text}
                </div>
              )}
            </div>

            <div className="divide-y divide-stone-100 max-h-[640px] overflow-y-auto">
              {filteredRepertoireSongs.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">
                  {t('repertoire.emptyList')}
                </p>
              ) : (
                filteredRepertoireSongs.map((song) => {
                  const ref = formatSongReference(song);
                  const categoryLabel = getWorshipCategoryLabel(
                    song.worshipCategory,
                    locale as AppLocale,
                    'short',
                  );
                  const isSelectedForEdit = editingSongId === song._id;
                  const isDuplicateSong = duplicateSummary.duplicateSongIds.has(
                    song._id,
                  );
                  const isConfirmingDelete = confirmDeleteSongId === song._id;
                  const isDeletingThis = deletingSongId === song._id;
                  const hasLyrics = Boolean(song.lyrics?.trim());
                  const formattedLastDate = song.lastSungDate
                    ? formatWorshipDate(
                        song.lastSungDate,
                        locale as AppLocale,
                        'short',
                      )
                    : null;

                  return (
                    <div
                      key={song._id}
                      className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                        isSelectedForEdit ? 'bg-amber-50/50' : 'hover:bg-stone-50/70'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <Music
                          className="w-4 h-4 text-slate-400 mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <p className="text-sm font-semibold text-slate-950 truncate">
                              {song.title}
                            </p>
                            {isDuplicateSong && (
                              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-800">
                                · {t('repertoire.duplicateTag')}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500 flex flex-wrap items-center gap-x-2">
                            <span>
                              {[ref, song.language].filter(Boolean).join(' · ')}
                            </span>
                            {categoryLabel && (
                              <>
                                <span aria-hidden="true" className="text-stone-300">
                                  ·
                                </span>
                                <span className="font-semibold text-[#1E1B4B]">
                                  {categoryLabel}
                                </span>
                              </>
                            )}
                            {song.defaultKey && (
                              <span className="inline-flex items-center gap-0.5 text-slate-700 font-semibold">
                                <Music2
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                                <span>{song.defaultKey}</span>
                              </span>
                            )}
                            <span>
                              ·{' '}
                              {hasLyrics
                                ? t('repertoire.hasLyrics')
                                : t('repertoire.noLyrics')}
                            </span>
                          </p>
                          <p className="text-xs text-slate-700 flex flex-wrap items-center gap-x-1.5">
                            {formattedLastDate ? (
                              <>
                                <strong className="font-semibold text-slate-900">
                                  {t('repertoire.lastSungBoldPrefix')}
                                  {formattedLastDate}
                                </strong>
                                {song.lastSungLeader && (
                                  <>
                                    <span
                                      aria-hidden="true"
                                      className="text-stone-300"
                                    >
                                      ·
                                    </span>
                                    <span>
                                      {t('repertoire.leaderBoldPrefix')}
                                      <strong className="font-semibold text-slate-900">
                                        {song.lastSungLeader}
                                      </strong>
                                    </span>
                                  </>
                                )}
                                {song.lastSungKey && (
                                  <>
                                    <span
                                      aria-hidden="true"
                                      className="text-stone-300"
                                    >
                                      ·
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900">
                                      <Music2
                                        className="w-3 h-3 text-slate-600"
                                        aria-hidden="true"
                                      />
                                      <span>{song.lastSungKey}</span>
                                    </span>
                                  </>
                                )}
                                {typeof song.timesSung === 'number' &&
                                  song.timesSung > 1 && (
                                    <>
                                      <span
                                        aria-hidden="true"
                                        className="text-stone-300"
                                      >
                                        ·
                                      </span>
                                      <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                                        {t('repertoire.timesSungShort', {
                                          count: song.timesSung,
                                        })}
                                      </span>
                                    </>
                                  )}
                              </>
                            ) : (
                              <strong className="font-semibold text-slate-900">
                                {t('repertoire.neverSungFull')}
                              </strong>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              disabled={isDeletingThis}
                              onClick={() => void handleDeleteRepertoireSong(song)}
                              className="cursor-pointer rounded-sm border border-red-700 bg-red-700 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-800 disabled:opacity-50"
                            >
                              {isDeletingThis
                                ? t('repertoire.deletingButton')
                                : t('repertoire.confirmDeleteButton')}
                            </button>
                            <button
                              type="button"
                              disabled={isDeletingThis}
                              onClick={() => setConfirmDeleteSongId(null)}
                              className="cursor-pointer rounded-sm border border-stone-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-900"
                            >
                              {t('repertoire.cancelDeleteButton')}
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEditSong(song)}
                              className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-stone-300 rounded-sm bg-white text-slate-700 hover:border-slate-900 hover:text-slate-950 transition-colors"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>{t('repertoire.editButton')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRepertoireDeleteMessage(null);
                                setConfirmDeleteSongId(song._id);
                              }}
                              aria-label={t('repertoire.deleteButton')}
                              title={t('repertoire.deleteButton')}
                              className="inline-flex cursor-pointer items-center justify-center p-1.5 border border-stone-300 rounded-sm bg-white text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Create or Edit Song in Sanity */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 border border-stone-200 rounded-sm bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] font-medium text-amber-800">
                  {t('repertoire.formEyebrow')}
                </p>
                <h2 className="mt-1 font-serif text-lg font-bold tracking-tight text-slate-950">
                  {editingSongId
                    ? t('repertoire.formEditTitle')
                    : t('repertoire.formNewTitle')}
                </h2>
              </div>

              {editingSongId && (
                <button
                  type="button"
                  onClick={handleResetSongForm}
                  className="text-xs font-medium text-slate-600 hover:text-slate-950 underline underline-offset-4"
                >
                  {t('repertoire.cancelEdit')}
                </button>
              )}
            </div>

            <form onSubmit={handleSaveRepertoireSong} className="space-y-4">
              <div>
                <label
                  htmlFor="rep-song-title"
                  className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                >
                  {t('repertoire.songTitleLabel')} *
                </label>
                <input
                  id="rep-song-title"
                  type="text"
                  required
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  placeholder={t('repertoire.songTitlePlaceholder')}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              {/* Real-Time Anti-Duplicate Detection inside Repertoire Form */}
              {repertoireFormDuplicateCheck.similarSongs.length > 0 && (
                <div
                  role="status"
                  className="border border-amber-300 bg-amber-50/70 rounded-sm p-3 text-xs space-y-2"
                >
                  <p className="flex items-center gap-1.5 font-semibold text-amber-950">
                    <AlertTriangle
                      className="h-3.5 w-3.5 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                    <span>{t('repertoire.similarFoundHeading')}</span>
                  </p>
                  <ul className="divide-y divide-amber-200/80">
                    {repertoireFormDuplicateCheck.similarSongs.map((existing) => {
                      const existingRef = formatSongReference(existing);
                      const existingBook = getHymnBookSectionLabel(
                        existing.hymnBook,
                        locale as AppLocale,
                        'short',
                      );
                      return (
                        <li
                          key={existing._id}
                          className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-serif text-sm font-semibold text-slate-950 truncate">
                              {existing.title}
                            </p>
                            <p className="text-[11px] uppercase tracking-[0.12em] text-slate-600">
                              {[existingRef, existingBook, existing.language]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleStartEditSong(existing)}
                            className="shrink-0 cursor-pointer rounded-sm border border-slate-950 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-slate-950 hover:text-white"
                          >
                            {t('repertoire.useExistingButton')}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {repertoireFormDuplicateCheck.exactMatch && (
                    <p className="border-t border-amber-200/80 pt-2 font-semibold text-red-800">
                      {t('repertoire.errorDuplicate')}
                    </p>
                  )}
                </div>
              )}

              {/* Language selector (FR / KR / EN) */}
              <div>
                <span className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5">
                  {t('repertoire.languageLabel')} *
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: 'FR', label: 'Français (FR)' },
                      { value: 'KR', label: 'Kreyòl (KR)' },
                      { value: 'EN', label: 'English (EN)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSongLanguage(opt.value)}
                      className={`px-2.5 py-2 text-xs font-medium border rounded-sm transition-colors ${
                        songLanguage === opt.value
                          ? 'border-slate-950 bg-slate-950 text-white'
                          : 'border-stone-300 bg-white text-slate-700 hover:border-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hymn Book & Number */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div
                  className={
                    songHymnBook === 'Libre' || songHymnBook === 'CHOEUR'
                      ? 'sm:col-span-12'
                      : 'sm:col-span-8'
                  }
                >
                  <label
                    htmlFor="rep-song-book"
                    className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                  >
                    {t('repertoire.hymnBookLabel')} *
                  </label>
                  <select
                    id="rep-song-book"
                    value={songHymnBook}
                    onChange={(e) => setSongHymnBook(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                  >
                    {HYMN_BOOKS.map((book) => (
                      <option key={book.value} value={book.value}>
                        {book.label}
                      </option>
                    ))}
                  </select>
                </div>

                {songHymnBook !== 'Libre' && songHymnBook !== 'CHOEUR' && (
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="rep-song-number"
                      className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                    >
                      {t('repertoire.hymnNumberLabel')}
                    </label>
                    <input
                      id="rep-song-number"
                      type="text"
                      value={songHymnNumber}
                      onChange={(e) => setSongHymnNumber(e.target.value)}
                      placeholder="Ex. 212"
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                  </div>
                )}
              </div>

              {/* Worship Moment Classification: Adoration / Louange / Both */}
              <div>
                <label
                  htmlFor="rep-song-category"
                  className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                >
                  {t('repertoire.worshipCategoryLabel')}
                </label>
                <select
                  id="rep-song-category"
                  value={songWorshipCategory}
                  onChange={(e) =>
                    setSongWorshipCategory(
                      e.target.value as '' | WorshipCategory,
                    )
                  }
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  <option value="">{t('repertoire.worshipCategoryNone')}</option>
                  {WORSHIP_CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {locale === 'en' ? option.titleEn : option.titleFr}
                    </option>
                  ))}
                </select>
              </div>

              {/* Default Key */}
              <div>
                <label
                  htmlFor="rep-song-key"
                  className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                >
                  <Music2 className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  <span>{t('repertoire.defaultKeyLabel')}</span>
                </label>
                <input
                  id="rep-song-key"
                  type="text"
                  list="edpd-musical-keys"
                  value={songDefaultKey}
                  onChange={(e) => setSongDefaultKey(e.target.value)}
                  placeholder="Ex. Ab, G, Bb"
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              {/* Lyrics */}
              <div>
                <label
                  htmlFor="rep-song-lyrics"
                  className="block text-[11px] uppercase tracking-[0.16em] font-medium text-slate-600 mb-1.5"
                >
                  {t('repertoire.lyricsLabel')}
                </label>
                <textarea
                  id="rep-song-lyrics"
                  rows={8}
                  value={songLyrics}
                  onChange={(e) => setSongLyrics(e.target.value)}
                  placeholder={t('repertoire.lyricsPlaceholder')}
                  className="w-full px-3 py-2 text-xs leading-relaxed border border-stone-300 rounded-sm bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              {songFormError && (
                <div
                  role="alert"
                  className="border border-red-200 bg-red-50 rounded-sm px-3 py-2 text-xs text-red-800"
                >
                  {songFormError}
                </div>
              )}

              {songFormSuccess && (
                <div
                  role="status"
                  className="border border-emerald-200 bg-emerald-50 rounded-sm px-3 py-2 text-xs text-emerald-900 flex items-center gap-2"
                >
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{songFormSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  isSavingSong || Boolean(repertoireFormDuplicateCheck.exactMatch)
                }
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-slate-950 text-white rounded-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isSavingSong
                    ? t('repertoire.savingButton')
                    : editingSongId
                      ? t('repertoire.updateButton')
                      : t('repertoire.submitButton')}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}

      <QuickCreateSongModal
        isOpen={Boolean(quickCreateTarget)}
        existingSongs={songs}
        initialTitle={quickCreateTarget?.initialTitle ?? ''}
        initialCategory={quickCreateTarget?.initialCategory ?? 'adoration'}
        onClose={() => setQuickCreateTarget(null)}
        onSongCreated={handleQuickSongCreated}
        onSelectExistingSong={handleQuickSelectExistingSong}
        onSessionExpired={onSessionExpired}
      />
    </div>
  );
}

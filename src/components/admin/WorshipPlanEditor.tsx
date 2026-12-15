'use client';

import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Music,
  Music2,
  Plus,
  Save,
  Search,
  Shirt,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { formatSongReference } from '@/components/worship/formatters';
import { Link, useRouter } from '@/i18n/navigation';
import {
  OUTFIT_COLORS,
  resolveDressCodeColors,
  resolvePlanThemeColors,
  type OutfitColorPreset,
} from '@/lib/outfitColors';
import type {
  LiturgyBlockType,
  Song,
  SongLanguage,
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
  scriptureText: string;
}

type EditorOrderItem = EditorSongBlock | EditorLiturgyBlock;

interface EditorDressColor {
  _key: string;
  preset: OutfitColorPreset | string;
}

interface PlanDraft {
  _id: string | null;
  date: string;
  title: string;
  leader: string;
  choristers: string[];
  backup: string[];
  adorationKey: string;
  kompaKey: string;
  isFreeChoice: boolean;
  dressColors: EditorDressColor[];
  variantNote: string;
  orderOfService: EditorOrderItem[];
}

interface WorshipApiResponse {
  ok?: boolean;
  error?: string;
  savedId?: string;
  plans?: WorshipPlan[];
  songs?: Song[];
  members?: WorshipMemberSummary[];
}

interface CreateSongApiResponse {
  ok?: boolean;
  error?: string;
  song?: Song;
}

interface WorshipPlanEditorProps {
  onSessionExpired?: () => void;
}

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

const HYMN_BOOKS = [
  { value: 'CEF', label: "Chant d'espérance FR (CEF)" },
  { value: 'CEK', label: "Chant d'espérance KR (CEK)" },
  { value: 'MJF', label: 'Mélodies Joyeuses FR (MJF)' },
  { value: 'MJC', label: 'Mélodies Joyeuses KR (MJC)' },
  { value: 'RN-C', label: 'Réveillons-nous chrétien (RN-C)' },
  { value: 'R-NF', label: 'Réveillons-Nous FR (R-NF)' },
  { value: 'R-NC', label: 'Réveillons-Nous KR (R-NC)' },
  { value: 'LVRF', label: 'La voix du Réveil FR (LVRF)' },
  { value: 'LVRC', label: 'La voix du Réveil KR (LVRC)' },
  { value: 'OR', label: "L'Ombre du Réveil (OR)" },
  { value: 'HCARL', label: 'Haïti chante Radio-Lumière (HCARL)' },
  { value: 'EDE', label: 'Écho des élus (EDE)' },
  { value: 'Libre', label: 'Chant libre / Chorale' },
] as const;

const BIBLE_VERSIONS = [
  'LSG',
  'S21',
  'NEG',
  'BDS',
  'NIV',
  'KJV',
  'ESV',
  'NLT',
  'HTB',
] as const;

const PRESET_COLOR_OPTIONS = OUTFIT_COLORS.filter((c) => c.value !== 'autre');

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

function createEmptyDraft(date: string): PlanDraft {
  return {
    _id: null,
    date,
    title: '',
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
        momentLabel: '01 - Adoration',
        blockKey: '',
        songs: [],
      },
    ],
  };
}

function planToDraft(plan: WorshipPlan): PlanDraft {
  const orderOfService: EditorOrderItem[] = [];

  for (const item of plan.orderOfService ?? []) {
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

      orderOfService.push({
        _key: item._key || generateLocalKey('blk'),
        _type: 'songBlock',
        momentLabel: item.momentLabel || '01 - Adoration',
        blockKey: item.blockKey?.trim() || '',
        songs,
      });
    } else if (item._type === 'liturgyBlock') {
      orderOfService.push({
        _key: item._key || generateLocalKey('lit'),
        _type: 'liturgyBlock',
        type: item.type || 'scripture',
        person: item.person?.trim() || '',
        scriptureReference: item.scriptureReference?.trim() || '',
        bibleVersion: item.bibleVersion?.trim() || 'LSG',
        scriptureText: item.scriptureText?.trim() || '',
      });
    }
  }

  return {
    _id: plan._id,
    date: plan.date || '',
    title: plan.title?.trim() || '',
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
      })),
    variantNote: plan.dressCode?.variantNote?.trim() || '',
    orderOfService,
  };
}

export function WorshipPlanEditor({
  onSessionExpired,
}: WorshipPlanEditorProps) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('adminPage.worshipEditor');

  const [plans, setPlans] = useState<WorshipPlan[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [members, setMembers] = useState<WorshipMemberSummary[]>([]);
  const [draft, setDraft] = useState<PlanDraft | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Team input helpers
  const [newChorister, setNewChorister] = useState('');
  const [newBackup, setNewBackup] = useState('');

  // Song picker drawer state
  const [songPickerBlockKey, setSongPickerBlockKey] = useState<string | null>(
    null,
  );
  const [songSearch, setSongSearch] = useState('');

  // Quick new song drawer state
  const [showQuickSongForm, setShowQuickSongForm] = useState(false);
  const [quickSongTargetBlockKey, setQuickSongTargetBlockKey] = useState<
    string | null
  >(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickLanguage, setQuickLanguage] = useState<SongLanguage>('FR');
  const [quickHymnBook, setQuickHymnBook] = useState('CEF');
  const [quickHymnNumber, setQuickHymnNumber] = useState('');
  const [quickDefaultKey, setQuickDefaultKey] = useState('');
  const [quickLyrics, setQuickLyrics] = useState('');
  const [isCreatingSong, setIsCreatingSong] = useState(false);
  const [quickSongError, setQuickSongError] = useState<string | null>(null);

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
        setPlans(loadedPlans);
        setSongs(data.songs ?? []);
        setMembers(data.members ?? []);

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

  const filteredSongs = useMemo(() => {
    const q = songSearch.trim().toLowerCase();
    if (!q) return songs.slice(0, 30);
    return songs
      .filter((song) => {
        const ref = formatSongReference(song)?.toLowerCase() ?? '';
        return (
          song.title.toLowerCase().includes(q) ||
          ref.includes(q) ||
          (song.hymnNumber?.toLowerCase().includes(q) ?? false) ||
          (song.hymnBook?.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 40);
  }, [songs, songSearch]);

  const themePreview = useMemo(() => {
    if (!draft) return resolvePlanThemeColors(null, null);
    return resolvePlanThemeColors(
      {
        isFreeChoice: draft.isFreeChoice,
        colors: draft.dressColors.map((c) => ({ preset: c.preset })),
      },
      draft.date,
    );
  }, [draft]);

  const resolvedDressSwatches = useMemo(() => {
    if (!draft || draft.isFreeChoice) return [];
    return resolveDressCodeColors(
      draft.dressColors.map((c) => ({ preset: c.preset })),
      locale === 'en' ? 'en' : 'fr',
    );
  }, [draft, locale]);

  function handleSelectExistingPlan(planId: string) {
    setErrorMessage(null);
    setSuccessMessage(null);
    const found = plans.find((p) => p._id === planId);
    if (found) {
      setDraft(planToDraft(found));
    }
  }

  function handleStartNewPlan() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setDraft(createEmptyDraft(computeNextSundayIso()));
  }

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

  function handleAddDressColor() {
    if (!draft || draft.dressColors.length >= 3) return;
    setDraft({
      ...draft,
      isFreeChoice: false,
      dressColors: [
        ...draft.dressColors,
        { _key: generateLocalKey('col'), preset: 'bleu_roi' },
      ],
    });
  }

  function handleUpdateDressColor(key: string, preset: string) {
    if (!draft) return;
    setDraft({
      ...draft,
      dressColors: draft.dressColors.map((c) =>
        c._key === key ? { ...c, preset } : c,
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

  function findDefaultSongBlockKey(currentDraft: PlanDraft): string | null {
    const songBlocks = currentDraft.orderOfService.filter(
      (item): item is EditorSongBlock => item._type === 'songBlock',
    );
    return songBlocks.length > 0
      ? songBlocks[songBlocks.length - 1]._key
      : null;
  }

  function insertSongIntoBlock(song: Song, preferredBlockKey: string | null) {
    setDraft((current) => {
      if (!current) return current;
      const targetKey = preferredBlockKey || findDefaultSongBlockKey(current);
      const newEntry: EditorSongEntry = {
        _key: generateLocalKey('song'),
        songId: song._id,
        song,
        customKey: song.defaultKey?.trim() || '',
      };

      if (
        targetKey &&
        current.orderOfService.some(
          (item) => item._key === targetKey && item._type === 'songBlock',
        )
      ) {
        return {
          ...current,
          orderOfService: current.orderOfService.map((item) =>
            item._key === targetKey && item._type === 'songBlock'
              ? { ...item, songs: [...item.songs, newEntry] }
              : item,
          ),
        };
      }

      const nextBlockNumber =
        current.orderOfService.filter((item) => item._type === 'songBlock')
          .length + 1;
      const newBlock: EditorSongBlock = {
        _key: generateLocalKey('blk'),
        _type: 'songBlock',
        momentLabel: `${String(nextBlockNumber).padStart(2, '0')} - Adoration`,
        blockKey: '',
        songs: [newEntry],
      };

      return {
        ...current,
        orderOfService: [...current.orderOfService, newBlock],
      };
    });
  }

  function handleAddSongBlock() {
    if (!draft) return;
    const nextNum =
      draft.orderOfService.filter((item) => item._type === 'songBlock').length +
      1;
    const newBlock: EditorSongBlock = {
      _key: generateLocalKey('blk'),
      _type: 'songBlock',
      momentLabel: `${String(nextNum).padStart(2, '0')} - Adoration`,
      blockKey: '',
      songs: [],
    };
    setDraft({
      ...draft,
      orderOfService: [...draft.orderOfService, newBlock],
    });
    setSongPickerBlockKey(newBlock._key);
  }

  function handleAddScriptureBlock() {
    if (!draft) return;
    const newBlock: EditorLiturgyBlock = {
      _key: generateLocalKey('lit'),
      _type: 'liturgyBlock',
      type: 'scripture',
      person: '',
      scriptureReference: '',
      bibleVersion: 'LSG',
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
    if (songPickerBlockKey === key) setSongPickerBlockKey(null);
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
        'type' | 'person' | 'scriptureReference' | 'bibleVersion' | 'scriptureText'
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

  async function handleQuickCreateSong(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuickSongError(null);

    if (quickTitle.trim().length < 2) {
      setQuickSongError(t('quickSong.errorTitle'));
      return;
    }

    setIsCreatingSong(true);
    try {
      const response = await fetch('/api/admin/songs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: quickTitle.trim(),
          language: quickLanguage,
          hymnBook: quickHymnBook,
          hymnNumber: quickHymnBook === 'Libre' ? '' : quickHymnNumber.trim(),
          defaultKey: quickDefaultKey.trim(),
          lyrics: quickLyrics.trim(),
        }),
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as CreateSongApiResponse;
      if (!response.ok || !data.ok || !data.song) {
        setQuickSongError(t('quickSong.errorCreate'));
        return;
      }

      const createdSong = data.song;
      setSongs((prev) =>
        [...prev, createdSong].sort((a, b) => a.title.localeCompare(b.title)),
      );
      insertSongIntoBlock(createdSong, quickSongTargetBlockKey);

      setQuickTitle('');
      setQuickHymnNumber('');
      setQuickDefaultKey('');
      setQuickLyrics('');
      setShowQuickSongForm(false);
      setQuickSongTargetBlockKey(null);
      setSuccessMessage(t('quickSong.createdFeedback', { title: createdSong.title }));
    } catch {
      setQuickSongError(t('quickSong.errorCreate'));
    } finally {
      setIsCreatingSong(false);
    }
  }

  async function handleSavePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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

    setIsSaving(true);
    try {
      const response = await fetch('/api/admin/worship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          _id: draft._id,
          date: draft.date,
          title: draft.title.trim(),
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
            })),
            variantNote: draft.variantNote.trim(),
          },
          orderOfService: draft.orderOfService.map((item) => {
            if (item._type === 'songBlock') {
              return {
                _key: item._key,
                _type: 'songBlock',
                momentLabel: item.momentLabel.trim() || '01 - Adoration',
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
              scriptureText: item.scriptureText.trim(),
            };
          }),
        }),
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as WorshipApiResponse;
      if (!response.ok || !data.ok) {
        setErrorMessage(
          data.error === 'sanity_write_unconfigured'
            ? t('errorWriteToken')
            : t('errorSave'),
        );
        return;
      }

      const freshPlans = data.plans ?? [];
      setPlans(freshPlans);
      if (data.songs) setSongs(data.songs);
      if (data.members) setMembers(data.members);

      const savedPlan = freshPlans.find((p) => p._id === data.savedId);
      if (savedPlan) {
        setDraft(planToDraft(savedPlan));
      } else if (data.savedId) {
        setDraft({ ...draft, _id: data.savedId });
      }

      setSuccessMessage(t('savedSuccess'));
      router.refresh();
    } catch {
      setErrorMessage(t('errorSave'));
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading || !draft) {
    return (
      <div className="space-y-4">
        <div className="h-24 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
        <div className="h-56 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Plan Selector & Quick Create Bar */}
      <div className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="worship-plan-selector"
              className="block text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase"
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
              className="mt-1.5 w-full rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
            >
              {draft._id === null && (
                <option value="__new__">{t('newPlanOption')}</option>
              )}
              {plans.map((plan) => (
                <option key={plan._id} value={plan._id}>
                  {plan.date} — {plan.leader}
                  {plan.title ? ` (${plan.title})` : ''}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleStartNewPlan}
            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-[#1E1B4B] bg-[#1E1B4B] px-4 py-2 text-xs font-medium tracking-wide whitespace-nowrap text-white uppercase transition hover:bg-[#312E81]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('newPlanButton')}</span>
          </button>
        </div>

        {/* Subtle Outfit Theme Preview Strip */}
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3.5 text-xs text-slate-600"
          style={{ borderTopColor: themePreview.accent }}
        >
          <span className="inline-flex items-center gap-2">
            <span
              className="inline-block h-3.5 w-3.5 rounded-full border border-stone-300"
              style={{ backgroundColor: themePreview.primary }}
              aria-hidden="true"
            />
            <span
              className="inline-block h-3.5 w-3.5 rounded-full border border-stone-300"
              style={{ backgroundColor: themePreview.secondary }}
              aria-hidden="true"
            />
            <span>
              {draft.isFreeChoice
                ? t('themePreviewAuto')
                : resolvedDressSwatches.length > 0
                  ? resolvedDressSwatches.map((c) => c.label).join(' + ')
                  : t('themePreviewAuto')}
            </span>
          </span>

          <div className="flex items-center gap-3">
            <Link
              href={
                draft.date
                  ? `/plan-adoration?date=${encodeURIComponent(draft.date)}`
                  : '/plan-adoration'
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E1B4B] underline-offset-4 hover:underline"
            >
              <span>{t('previewPlanLink')}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
            <Link
              href="/chants"
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 underline-offset-4 hover:underline"
            >
              <span>{t('previewChantsLink')}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Editor Form */}
      <form onSubmit={handleSavePlan} className="space-y-6">
        {/* 2. Date, Title, Leader, Choristers, Keys & Outfit */}
        <div className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
          <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
            {t('sectionGeneralEyebrow')}
          </p>

          <div className="mt-4 grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="wp-date"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('dateLabel')} *
              </label>
              <input
                id="wp-date"
                type="date"
                required
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                className="mt-1.5 box-border w-full max-w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="wp-title"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('titleLabel')}
              </label>
              <input
                id="wp-title"
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder={t('titlePlaceholder')}
                className="mt-1.5 box-border w-full max-w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="wp-leader"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('leaderLabel')} *
              </label>
              <input
                id="wp-leader"
                type="text"
                list="wp-leaders-list"
                required
                value={draft.leader}
                onChange={(e) => setDraft({ ...draft, leader: e.target.value })}
                placeholder={t('leaderPlaceholder')}
                className="mt-1.5 box-border w-full max-w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
              />
              <datalist id="wp-leaders-list">
                {leaderSuggestions.map((m) => (
                  <option key={m._id} value={m.name} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="wp-adoration-key"
                  className="flex items-center gap-1 text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
                >
                  <Music2 className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                  <span>{t('adorationKeyLabel')}</span>
                </label>
                <input
                  id="wp-adoration-key"
                  type="text"
                  list="wp-keys-list"
                  value={draft.adorationKey}
                  onChange={(e) =>
                    setDraft({ ...draft, adorationKey: e.target.value })
                  }
                  placeholder="Ab"
                  className="mt-1.5 box-border w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="wp-kompa-key"
                  className="flex items-center gap-1 text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
                >
                  <Music2 className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                  <span>{t('kompaKeyLabel')}</span>
                </label>
                <input
                  id="wp-kompa-key"
                  type="text"
                  list="wp-keys-list"
                  value={draft.kompaKey}
                  onChange={(e) =>
                    setDraft({ ...draft, kompaKey: e.target.value })
                  }
                  placeholder="G"
                  className="mt-1.5 box-border w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <datalist id="wp-keys-list">
            {MUSICAL_KEYS.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>

          <datalist id="wp-choristers-list">
            {choristerSuggestions.map((m) => (
              <option key={m._id} value={m.name} />
            ))}
          </datalist>

          {/* Dynamic Choristers List */}
          <div className="mt-6 border-t border-stone-200 pt-5">
            <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-slate-600 uppercase">
              <Users className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              <span>{t('choristersLabel')}</span>
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                list="wp-choristers-list"
                value={newChorister}
                onChange={(e) => setNewChorister(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddChorister();
                  }
                }}
                placeholder={t('choristerPlaceholder')}
                className="min-w-0 flex-1 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddChorister}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('addButton')}</span>
              </button>
            </div>

            {draft.choristers.length > 0 && (
              <ul className="mt-3 divide-y divide-stone-200/70 rounded-sm border border-stone-200 bg-[#FAF8F5]">
                {draft.choristers.map((name, idx) => (
                  <li
                    key={`${name}-${idx}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-sm text-slate-800"
                  >
                    <span className="truncate font-medium">{name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveChorister(idx)}
                      aria-label={t('removeItemAria', { name })}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-slate-400 transition hover:bg-red-50 hover:text-red-700"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Optional Backup List */}
            <details className="mt-4">
              <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-800">
                {t('backupToggle', { count: draft.backup.length })}
              </summary>
              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  list="wp-choristers-list"
                  value={newBackup}
                  onChange={(e) => setNewBackup(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddBackup();
                    }
                  }}
                  placeholder={t('backupPlaceholder')}
                  className="min-w-0 flex-1 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddBackup}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('addButton')}</span>
                </button>
              </div>
              {draft.backup.length > 0 && (
                <ul className="mt-2.5 divide-y divide-stone-200/70 rounded-sm border border-stone-200 bg-[#FAF8F5]">
                  {draft.backup.map((name, idx) => (
                    <li
                      key={`${name}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-sm text-slate-800"
                    >
                      <span className="truncate font-medium">{name}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveBackup(idx)}
                        aria-label={t('removeItemAria', { name })}
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-slate-400 transition hover:bg-red-50 hover:text-red-700"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          </div>

          {/* Dress Code (Tenue de l'équipe) */}
          <div className="mt-6 border-t border-stone-200 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-slate-600 uppercase">
                <Shirt className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                <span>{t('dressCodeLabel')}</span>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={draft.isFreeChoice}
                  onChange={(e) =>
                    setDraft({ ...draft, isFreeChoice: e.target.checked })
                  }
                  className="h-4 w-4 rounded-sm border-stone-300 accent-[#1E1B4B]"
                />
                <span>{t('dressFreeChoice')}</span>
              </label>
            </div>

            {!draft.isFreeChoice && (
              <div className="mt-3 space-y-2.5">
                {draft.dressColors.map((colorItem) => (
                  <div
                    key={colorItem._key}
                    className="flex items-center gap-2"
                  >
                    <select
                      value={colorItem.preset}
                      onChange={(e) =>
                        handleUpdateDressColor(colorItem._key, e.target.value)
                      }
                      className="min-w-0 flex-1 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2 text-sm text-slate-900 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                    >
                      {PRESET_COLOR_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {locale === 'en' ? opt.labelEn : opt.labelFr}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemoveDressColor(colorItem._key)}
                      aria-label={t('removeColorAria')}
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-stone-200 text-slate-400 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}

                {draft.dressColors.length < 3 && (
                  <button
                    type="button"
                    onClick={handleAddDressColor}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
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
              className="mt-3 w-full rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* 3. Order of Service Builder (Songs & Scripture Readings) */}
        <div className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                {t('orderEyebrow')}
              </p>
              <h3 className="mt-1 font-serif text-xl font-semibold text-slate-950">
                {t('orderTitle')}
              </h3>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = findDefaultSongBlockKey(draft);
                  setSongPickerBlockKey(target || '__auto__');
                  setSongSearch('');
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-[#1E1B4B] bg-[#1E1B4B] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#312E81]"
              >
                <Music className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('addSongButton')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setQuickSongTargetBlockKey(findDefaultSongBlockKey(draft));
                  setShowQuickSongForm(true);
                  setQuickSongError(null);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-slate-800 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('quickSongButton')}</span>
              </button>

              <button
                type="button"
                onClick={handleAddScriptureBlock}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('addScriptureButton')}</span>
              </button>

              <button
                type="button"
                onClick={handleAddSongBlock}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-stone-500 hover:text-slate-950"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('addSongBlockButton')}</span>
              </button>
            </div>
          </div>

          {/* Instant-Search Song Picker Drawer */}
          {songPickerBlockKey !== null && (
            <div className="mt-4 rounded-sm border border-[#1E1B4B]/25 bg-[#FAF8F5] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#1E1B4B] uppercase">
                  {t('pickerTitle')}
                </p>
                <button
                  type="button"
                  onClick={() => setSongPickerBlockKey(null)}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm text-slate-500 hover:bg-stone-200/70 hover:text-slate-900"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="relative mt-2.5">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  autoFocus
                  value={songSearch}
                  onChange={(e) => setSongSearch(e.target.value)}
                  placeholder={t('pickerPlaceholder')}
                  className="w-full rounded-sm border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none"
                />
              </div>

              <ul className="mt-2.5 max-h-60 divide-y divide-stone-200 overflow-y-auto rounded-sm border border-stone-200 bg-white">
                {filteredSongs.length === 0 ? (
                  <li className="px-3.5 py-4 text-center text-xs text-slate-500">
                    {t('pickerNoResults')}
                  </li>
                ) : (
                  filteredSongs.map((song) => {
                    const ref = formatSongReference(song);
                    return (
                      <li key={song._id}>
                        <button
                          type="button"
                          onClick={() => {
                            insertSongIntoBlock(
                              song,
                              songPickerBlockKey === '__auto__'
                                ? null
                                : songPickerBlockKey,
                            );
                            setSongPickerBlockKey(null);
                            setSongSearch('');
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition hover:bg-[#FAF8F5]"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <Music
                              className="h-3.5 w-3.5 shrink-0 text-slate-400"
                              aria-hidden="true"
                            />
                            <span className="truncate font-serif font-medium text-slate-900">
                              {song.title}
                            </span>
                          </span>

                          <span className="flex shrink-0 items-center gap-2 text-[11px] text-slate-500">
                            {ref && (
                              <span className="font-medium text-amber-800 uppercase">
                                {ref}
                              </span>
                            )}
                            {song.defaultKey && (
                              <span className="inline-flex items-center font-semibold text-slate-600">
                                <Music2
                                  className="mr-0.5 h-3 w-3 opacity-75"
                                  aria-hidden="true"
                                />
                                {song.defaultKey}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          )}

          {/* Timeline Blocks List */}
          <div className="mt-5 space-y-4">
            {draft.orderOfService.length === 0 && (
              <p className="rounded-sm border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-slate-500">
                {t('orderEmpty')}
              </p>
            )}

            {draft.orderOfService.map((block, blockIndex) => {
              const blockColor =
                themePreview.colors[blockIndex % themePreview.colors.length] ||
                themePreview.accent;

              return (
                <div
                  key={block._key}
                  className="rounded-sm border border-stone-200 bg-[#FAF8F5]/60 p-4"
                  style={{ borderLeftWidth: '3px', borderLeftColor: blockColor }}
                >
                  {/* Block Top Controls */}
                  <div className="flex items-start justify-between gap-2 border-b border-stone-200 pb-3">
                    <div className="min-w-0 flex-1">
                      {block._type === 'songBlock' ? (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_110px]">
                          <input
                            type="text"
                            value={block.momentLabel}
                            onChange={(e) =>
                              handleUpdateSongBlock(block._key, {
                                momentLabel: e.target.value,
                              })
                            }
                            placeholder="01 - Adoration"
                            className="w-full rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase focus:border-[#1E1B4B] focus:outline-none"
                          />
                          <div className="relative">
                            <Music2
                              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                              aria-hidden="true"
                            />
                            <input
                              type="text"
                              list="wp-keys-list"
                              value={block.blockKey}
                              onChange={(e) =>
                                handleUpdateSongBlock(block._key, {
                                  blockKey: e.target.value,
                                })
                              }
                              aria-label={t('blockKeyAria')}
                              placeholder="Ton"
                              className="w-full rounded-sm border border-stone-300 bg-white py-1.5 pr-2 pl-7 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <BookOpen
                            className="h-4 w-4 shrink-0 text-slate-600"
                            aria-hidden="true"
                          />
                          <select
                            value={block.type}
                            onChange={(e) =>
                              handleUpdateLiturgyBlock(block._key, {
                                type: e.target.value as LiturgyBlockType,
                              })
                            }
                            className="rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold tracking-[0.12em] text-slate-900 uppercase focus:border-[#1E1B4B] focus:outline-none"
                          >
                            <option value="scripture">
                              {t('liturgyTypes.scripture')}
                            </option>
                            <option value="invocation">
                              {t('liturgyTypes.invocation')}
                            </option>
                            <option value="communion_scripture">
                              {t('liturgyTypes.communion_scripture')}
                            </option>
                            <option value="sermon">
                              {t('liturgyTypes.sermon')}
                            </option>
                            <option value="other">
                              {t('liturgyTypes.other')}
                            </option>
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={blockIndex === 0}
                        onClick={() => handleMoveBlock(blockIndex, -1)}
                        aria-label={t('moveUpAria')}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 transition hover:border-slate-500 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={blockIndex === draft.orderOfService.length - 1}
                        onClick={() => handleMoveBlock(blockIndex, 1)}
                        aria-label={t('moveDownAria')}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 transition hover:border-slate-500 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveBlock(block._key)}
                        aria-label={t('deleteBlockAria')}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-400 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Block Body */}
                  {block._type === 'songBlock' ? (
                    <div className="mt-3 space-y-2">
                      {block.songs.length === 0 ? (
                        <p className="py-2 text-xs text-slate-500 italic">
                          {t('emptySongBlock')}
                        </p>
                      ) : (
                        <ul className="divide-y divide-stone-200 rounded-sm border border-stone-200 bg-white">
                          {block.songs.map((entry, songIndex) => {
                            const ref = formatSongReference(entry.song);
                            return (
                              <li
                                key={entry._key}
                                className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="flex min-w-0 flex-1 items-center gap-2">
                                  <Music
                                    className="h-4 w-4 shrink-0 text-slate-500"
                                    aria-hidden="true"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate font-serif text-sm font-medium text-slate-900">
                                      {entry.song.title}
                                    </p>
                                    {ref && (
                                      <p className="text-[11px] font-medium tracking-[0.14em] text-amber-800 uppercase">
                                        {ref}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <div className="relative w-20">
                                    <Music2
                                      className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                                      aria-hidden="true"
                                    />
                                    <input
                                      type="text"
                                      list="wp-keys-list"
                                      value={entry.customKey}
                                      onChange={(e) =>
                                        handleUpdateSongKey(
                                          block._key,
                                          entry._key,
                                          e.target.value,
                                        )
                                      }
                                      aria-label={t('songKeyAria')}
                                      placeholder={entry.song.defaultKey || 'Ton'}
                                      className="w-full rounded-sm border border-stone-300 bg-[#FAF8F5] py-1 pr-1.5 pl-6 text-xs font-semibold text-slate-800 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                                    />
                                  </div>

                                  <button
                                    type="button"
                                    disabled={songIndex === 0}
                                    onClick={() =>
                                      handleMoveSongInBlock(
                                        block._key,
                                        songIndex,
                                        -1,
                                      )
                                    }
                                    aria-label={t('moveUpAria')}
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 text-slate-500 hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                                  >
                                    <ArrowUp
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                  </button>

                                  <button
                                    type="button"
                                    disabled={songIndex === block.songs.length - 1}
                                    onClick={() =>
                                      handleMoveSongInBlock(
                                        block._key,
                                        songIndex,
                                        1,
                                      )
                                    }
                                    aria-label={t('moveDownAria')}
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 text-slate-500 hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                                  >
                                    <ArrowDown
                                      className="h-3 w-3"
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
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                                  >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSongPickerBlockKey(block._key);
                            setSongSearch('');
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('addSongToBlock')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setQuickSongTargetBlockKey(block._key);
                            setShowQuickSongForm(true);
                            setQuickSongError(null);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('quickSongButton')}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={block.scriptureReference}
                        onChange={(e) =>
                          handleUpdateLiturgyBlock(block._key, {
                            scriptureReference: e.target.value,
                          })
                        }
                        placeholder={t('scriptureRefPlaceholder')}
                        className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none"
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
                        className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none"
                      />

                      <select
                        value={block.bibleVersion}
                        onChange={(e) =>
                          handleUpdateLiturgyBlock(block._key, {
                            bibleVersion: e.target.value,
                          })
                        }
                        className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-[#1E1B4B] focus:outline-none"
                      >
                        <option value="">{t('versionOptional')}</option>
                        {BIBLE_VERSIONS.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>

                      <textarea
                        rows={2}
                        value={block.scriptureText}
                        onChange={(e) =>
                          handleUpdateLiturgyBlock(block._key, {
                            scriptureText: e.target.value,
                          })
                        }
                        placeholder={t('scriptureTextPlaceholder')}
                        className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none sm:col-span-3"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Feedback & Save Button */}
        {successMessage && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </p>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="btn-brand-primary w-full cursor-pointer justify-center py-3 sm:w-auto sm:px-7 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isSaving ? t('savingButton') : t('saveButton')}</span>
          </button>
        </div>
      </form>

      {/* Quick Create Song Modal/Drawer */}
      {showQuickSongForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-song-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-sm border border-stone-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-4">
              <div>
                <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                  {t('quickSong.eyebrow')}
                </p>
                <h3
                  id="quick-song-modal-title"
                  className="mt-1 font-serif text-xl font-semibold text-slate-950"
                >
                  {t('quickSong.title')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickSongForm(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-stone-200 text-slate-500 hover:border-slate-500 hover:text-slate-950"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleQuickCreateSong} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="qs-title"
                  className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
                >
                  {t('quickSong.songTitleLabel')} *
                </label>
                <input
                  id="qs-title"
                  type="text"
                  required
                  autoFocus
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder={t('quickSong.songTitlePlaceholder')}
                  className="mt-1.5 w-full rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="qs-lang"
                    className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
                  >
                    {t('quickSong.languageLabel')}
                  </label>
                  <select
                    id="qs-lang"
                    value={quickLanguage}
                    onChange={(e) =>
                      setQuickLanguage(e.target.value as SongLanguage)
                    }
                    className="mt-1.5 w-full rounded-sm border border-stone-300 bg-[#FAF8F5] px-2.5 py-2.5 text-sm text-slate-950 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                  >
                    <option value="FR">FR</option>
                    <option value="KR">KR</option>
                    <option value="EN">EN</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="qs-book"
                    className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
                  >
                    {t('quickSong.hymnBookLabel')}
                  </label>
                  <select
                    id="qs-book"
                    value={quickHymnBook}
                    onChange={(e) => setQuickHymnBook(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-stone-300 bg-[#FAF8F5] px-2.5 py-2.5 text-sm text-slate-950 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                  >
                    {HYMN_BOOKS.map((book) => (
                      <option key={book.value} value={book.value}>
                        {book.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="qs-number"
                    className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
                  >
                    {t('quickSong.hymnNumberLabel')}
                  </label>
                  <input
                    id="qs-number"
                    type="text"
                    disabled={quickHymnBook === 'Libre'}
                    value={quickHymnBook === 'Libre' ? '' : quickHymnNumber}
                    onChange={(e) => setQuickHymnNumber(e.target.value)}
                    placeholder="212"
                    className="mt-1.5 w-full rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 disabled:opacity-45 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="qs-key"
                  className="flex items-center gap-1 text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
                >
                  <Music2 className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                  <span>{t('quickSong.defaultKeyLabel')}</span>
                </label>
                <input
                  id="qs-key"
                  type="text"
                  list="wp-keys-list"
                  value={quickDefaultKey}
                  onChange={(e) => setQuickDefaultKey(e.target.value)}
                  placeholder="Ab"
                  className="mt-1.5 w-full rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2 text-sm text-slate-950 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="qs-lyrics"
                  className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
                >
                  {t('quickSong.lyricsLabel')}
                </label>
                <textarea
                  id="qs-lyrics"
                  rows={6}
                  value={quickLyrics}
                  onChange={(e) => setQuickLyrics(e.target.value)}
                  placeholder={t('quickSong.lyricsPlaceholder')}
                  className="mt-1.5 w-full rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                />
              </div>

              {quickSongError && (
                <p
                  role="alert"
                  className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {quickSongError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-stone-200 pt-4">
                <button
                  type="button"
                  onClick={() => setShowQuickSongForm(false)}
                  className="btn-brand-secondary px-4 py-2 text-xs"
                >
                  {t('quickSong.cancelButton')}
                </button>
                <button
                  type="submit"
                  disabled={isCreatingSong}
                  className="btn-brand-primary cursor-pointer px-5 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isCreatingSong
                    ? t('quickSong.creatingButton')
                    : t('quickSong.submitButton')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

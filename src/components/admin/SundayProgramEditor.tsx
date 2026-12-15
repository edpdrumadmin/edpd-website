'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import type { ProgramScheduleItem, SundayProgram } from '@/sanity/lib/types';

interface EditorScheduleItem {
  _key: string;
  startTime: string;
  endTime: string;
  timeRange: string;
  role: string;
  person: string;
  notes: string;
}

interface ProgramDraft {
  _id: string | null;
  serviceDate: string;
  isPublished: boolean;
  yearTheme: string;
  subject: string;
  readingText: string;
  baseText: string;
  preacher: string;
  announcements: string;
  serviceSchedule: EditorScheduleItem[];
  includeCommunion: boolean;
  communionSchedule: EditorScheduleItem[];
}

interface ProgramApiResponse {
  ok?: boolean;
  error?: string;
  savedId?: string;
  programs?: SundayProgram[];
}

interface SundayProgramEditorProps {
  onSessionExpired?: () => void;
}

const DEFAULT_YEAR_THEME =
  'UNE ANNÉE DE SEMENCE POUR UNE ÉTERNITÉ DE MOISSON, Galates 6: 9';

const SERVICE_LIMIT_MINUTES = 13 * 60; // 13:00

const MOMENT_PRESETS_FR = [
  'École du dimanche',
  "Prière d'ouverture",
  'Louange & Adoration',
  'Lecture biblique',
  'Offrandes & Dîmes',
  'Annonces et Visiteurs',
  'Présentation du messager',
  'Message / Prédication',
  'Prière finale',
] as const;

const MOMENT_PRESETS_EN = [
  'Sunday School',
  'Opening Prayer',
  'Praise & Worship',
  'Scripture Reading',
  'Tithes & Offerings',
  'Announcements & Visitors',
  'Speaker Introduction',
  'Message / Sermon',
  'Closing Prayer',
] as const;

function generateLocalKey(prefix = 'st'): string {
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

function parseTimeToMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2})[:hH](\d{2})$/);
  if (!match) return null;
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function formatTimeRangeLabel(startTime: string, endTime: string): string {
  const fmt = (hhmm: string) => {
    const [h, m] = hhmm.split(':');
    if (!h || !m) return hhmm;
    return `${Number.parseInt(h, 10)}h${m}`;
  };
  if (startTime && endTime) return `${fmt(startTime)}-${fmt(endTime)}`;
  if (startTime) return fmt(startTime);
  if (endTime) return fmt(endTime);
  return '';
}

function parseLegacyTimeRange(timeRange?: string | null): {
  startTime: string;
  endTime: string;
} {
  if (!timeRange?.trim()) return { startTime: '', endTime: '' };
  const parts = timeRange.split(/[-–—]/).map((part) => part.trim());
  const startMin = parts[0] ? parseTimeToMinutes(parts[0]) : null;
  const endMin = parts[1] ? parseTimeToMinutes(parts[1]) : null;
  return {
    startTime: startMin !== null ? formatMinutesToHHMM(startMin) : '',
    endTime: endMin !== null ? formatMinutesToHHMM(endMin) : '',
  };
}

/**
 * Automatic Time-Chaining Rule:
 * - If previous block ends on a multiple of 5 minutes (e.g. 10:30), next starts at 10:30 (+0 min).
 * - If previous block ends on a specific minute not divisible by 5 (e.g. 11:18), next starts at 11:19 (+1 min).
 */
function computeChainedStartTime(prevEndTime: string): string {
  const prevMinutes = parseTimeToMinutes(prevEndTime);
  if (prevMinutes === null) return '09:30';
  const offset = prevMinutes % 5 === 0 ? 0 : 1;
  return formatMinutesToHHMM(prevMinutes + offset);
}

function computeSuggestedEndTime(startTime: string, durationMinutes = 15): string {
  const startMin = parseTimeToMinutes(startTime);
  if (startMin === null) return '10:30';
  return formatMinutesToHHMM(startMin + durationMinutes);
}

function exceedsServiceLimit(hhmm: string): boolean {
  const mins = parseTimeToMinutes(hhmm);
  return mins !== null && mins > SERVICE_LIMIT_MINUTES;
}

function synchronizeScheduleChain(
  items: EditorScheduleItem[],
  initialStartTime = '09:30',
): EditorScheduleItem[] {
  if (items.length === 0) return items;

  const result: EditorScheduleItem[] = [];
  for (let idx = 0; idx < items.length; idx += 1) {
    const current = items[idx];
    const oldStartMin = parseTimeToMinutes(current.startTime);
    const oldEndMin = parseTimeToMinutes(current.endTime);
    const preservedDuration =
      oldStartMin !== null && oldEndMin !== null && oldEndMin > oldStartMin
        ? oldEndMin - oldStartMin
        : idx === 0
          ? 30
          : 15;

    let nextStart: string;
    if (idx === 0) {
      nextStart = oldStartMin !== null ? current.startTime : initialStartTime;
    } else {
      const prev = result[idx - 1];
      const prevAnchor = prev.endTime || prev.startTime || initialStartTime;
      nextStart = computeChainedStartTime(prevAnchor);
    }

    const nextStartMin = parseTimeToMinutes(nextStart) ?? 9 * 60 + 30;
    let nextEnd = current.endTime;
    const currentEndMin = parseTimeToMinutes(current.endTime);

    if (currentEndMin === null || currentEndMin <= nextStartMin) {
      nextEnd = formatMinutesToHHMM(nextStartMin + preservedDuration);
    }

    result.push({
      ...current,
      startTime: nextStart,
      endTime: nextEnd,
      timeRange: formatTimeRangeLabel(nextStart, nextEnd),
    });
  }

  return result;
}

function createEmptyProgramDraft(serviceDate: string): ProgramDraft {
  return {
    _id: null,
    serviceDate,
    isPublished: false,
    yearTheme: DEFAULT_YEAR_THEME,
    subject: '',
    readingText: '',
    baseText: '',
    preacher: '',
    announcements: '',
    serviceSchedule: [],
    includeCommunion: false,
    communionSchedule: [],
  };
}

function toEditorItems(
  items?: ProgramScheduleItem[] | null,
): EditorScheduleItem[] {
  return (items ?? []).map((item) => {
    const parsedLegacy = parseLegacyTimeRange(item.timeRange);
    const startTime = item.startTime?.trim() || parsedLegacy.startTime;
    const endTime = item.endTime?.trim() || parsedLegacy.endTime;
    return {
      _key: item._key || generateLocalKey(),
      startTime,
      endTime,
      timeRange:
        item.timeRange?.trim() || formatTimeRangeLabel(startTime, endTime),
      role: item.role?.trim() || '',
      person: item.person?.trim() || '',
      notes: item.notes?.trim() || '',
    };
  });
}

function programToDraft(program: SundayProgram): ProgramDraft {
  return {
    _id: program._id,
    serviceDate: program.serviceDate || '',
    isPublished: program.isPublished !== false,
    yearTheme: program.yearTheme?.trim() || '',
    subject: program.subject?.trim() || '',
    readingText: program.readingText?.trim() || '',
    baseText: program.baseText?.trim() || '',
    preacher: program.preacher?.trim() || '',
    announcements: program.announcements?.trim() || '',
    serviceSchedule: toEditorItems(program.serviceSchedule),
    includeCommunion: Boolean(program.includeCommunion),
    communionSchedule: toEditorItems(program.communionSchedule),
  };
}

export function SundayProgramEditor({
  onSessionExpired,
}: SundayProgramEditorProps) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('adminPage.programEditor');

  const [programs, setPrograms] = useState<SundayProgram[]>([]);
  const [draft, setDraft] = useState<ProgramDraft | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [savingMode, setSavingMode] = useState<'draft' | 'publish' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const momentPresets =
    locale === 'en' ? MOMENT_PRESETS_EN : MOMENT_PRESETS_FR;

  useEffect(() => {
    let cancelled = false;

    async function fetchPrograms() {
      try {
        const response = await fetch('/api/admin/program', {
          cache: 'no-store',
        });
        if (cancelled) return;
        if (response.status === 401) {
          onSessionExpired?.();
          return;
        }
        const data = (await response.json()) as ProgramApiResponse;
        if (cancelled) return;
        if (!response.ok || !data.ok) {
          setErrorMessage(t('errorLoad'));
          return;
        }

        const list = data.programs ?? [];
        setPrograms(list);
        setDraft((current) => {
          if (current) return current;
          if (list.length > 0) return programToDraft(list[0]);
          return createEmptyProgramDraft(computeNextSundayIso());
        });
      } catch {
        if (!cancelled) setErrorMessage(t('errorLoad'));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void fetchPrograms();
    return () => {
      cancelled = true;
    };
  }, [onSessionExpired, t]);

  function handleSelectProgram(programId: string) {
    setErrorMessage(null);
    setSuccessMessage(null);
    const found = programs.find((p) => p._id === programId);
    if (found) {
      setDraft(programToDraft(found));
    }
  }

  function handleStartNewProgram() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setDraft(createEmptyProgramDraft(computeNextSundayIso()));
  }

  function updateList(
    listKey: 'serviceSchedule' | 'communionSchedule',
    updater: (
      items: EditorScheduleItem[],
      currentDraft: ProgramDraft,
    ) => EditorScheduleItem[],
  ) {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        [listKey]: updater(current[listKey], current),
      };
    });
  }

  function addBlock(listKey: 'serviceSchedule' | 'communionSchedule') {
    updateList(listKey, (items, currentDraft) => {
      let nextStart = '09:30';
      let defaultDuration = 30;

      if (items.length > 0) {
        const last = items[items.length - 1];
        const anchor = last.endTime || last.startTime;
        nextStart = anchor ? computeChainedStartTime(anchor) : '09:30';
        defaultDuration = 15;
      } else if (
        listKey === 'communionSchedule' &&
        currentDraft.serviceSchedule.length > 0
      ) {
        const lastMain =
          currentDraft.serviceSchedule[currentDraft.serviceSchedule.length - 1];
        const anchor = lastMain.endTime || lastMain.startTime;
        nextStart = anchor ? computeChainedStartTime(anchor) : '12:15';
        defaultDuration = 15;
      }

      const nextEnd = computeSuggestedEndTime(nextStart, defaultDuration);

      return [
        ...items,
        {
          _key: generateLocalKey(),
          startTime: nextStart,
          endTime: nextEnd,
          timeRange: formatTimeRangeLabel(nextStart, nextEnd),
          role: '',
          person: '',
          notes: '',
        },
      ];
    });
  }

  function updateBlock(
    listKey: 'serviceSchedule' | 'communionSchedule',
    key: string,
    patch: Partial<Omit<EditorScheduleItem, '_key'>>,
  ) {
    updateList(listKey, (items) =>
      items.map((item) => {
        if (item._key !== key) return item;
        const updated = { ...item, ...patch };
        if (patch.startTime !== undefined || patch.endTime !== undefined) {
          updated.timeRange = formatTimeRangeLabel(
            updated.startTime,
            updated.endTime,
          );
        }
        return updated;
      }),
    );
  }

  function moveBlock(
    listKey: 'serviceSchedule' | 'communionSchedule',
    index: number,
    direction: -1 | 1,
  ) {
    updateList(listKey, (items) => {
      const target = index + direction;
      if (target < 0 || target >= items.length) return items;
      const next = [...items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function removeBlock(
    listKey: 'serviceSchedule' | 'communionSchedule',
    key: string,
  ) {
    updateList(listKey, (items) => items.filter((item) => item._key !== key));
  }

  function handleSyncTimes(listKey: 'serviceSchedule' | 'communionSchedule') {
    updateList(listKey, (items, currentDraft) => {
      let anchor = '09:30';
      if (
        listKey === 'communionSchedule' &&
        currentDraft.serviceSchedule.length > 0
      ) {
        const lastMain =
          currentDraft.serviceSchedule[currentDraft.serviceSchedule.length - 1];
        const lastEnd = lastMain.endTime || lastMain.startTime;
        if (lastEnd) {
          anchor = computeChainedStartTime(lastEnd);
        }
      }
      return synchronizeScheduleChain(items, anchor);
    });
  }

  async function saveProgram(publish: boolean) {
    if (!draft) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!draft.serviceDate) {
      setErrorMessage(t('errorDateRequired'));
      return;
    }

    setSavingMode(publish ? 'publish' : 'draft');
    try {
      const response = await fetch('/api/admin/program', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...draft,
          isPublished: publish,
        }),
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as ProgramApiResponse;
      if (!response.ok || !data.ok) {
        setErrorMessage(
          data.error === 'sanity_write_unconfigured'
            ? t('errorWriteToken')
            : t('errorSave'),
        );
        return;
      }

      const freshList = data.programs ?? [];
      setPrograms(freshList);
      const saved = freshList.find((p) => p._id === data.savedId);
      if (saved) {
        setDraft(programToDraft(saved));
      } else if (data.savedId) {
        setDraft({ ...draft, _id: data.savedId, isPublished: publish });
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
    void saveProgram(draft.isPublished);
  }

  if (isLoading || !draft) {
    return (
      <div className="space-y-4">
        <div className="h-24 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
        <div className="h-56 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
      </div>
    );
  }

  const anyBlockExceeds13h =
    draft.serviceSchedule.some((item) => exceedsServiceLimit(item.endTime)) ||
    (draft.includeCommunion &&
      draft.communionSchedule.some((item) =>
        exceedsServiceLimit(item.endTime),
      ));

  return (
    <div className="space-y-6">
      {/* Datalist for common Sunday service moments */}
      <datalist id="edpd-program-moments">
        {momentPresets.map((preset) => (
          <option key={preset} value={preset} />
        ))}
      </datalist>

      {/* Program Selector Bar + Publication Status */}
      <div className="rounded-sm border border-stone-200 bg-stone-50/70 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="program-selector"
              className="block text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase"
            >
              {t('selectProgramLabel')}
            </label>
            <select
              id="program-selector"
              value={draft._id ?? '__new__'}
              onChange={(e) => {
                if (e.target.value === '__new__') {
                  handleStartNewProgram();
                } else {
                  handleSelectProgram(e.target.value);
                }
              }}
              className="mt-1.5 w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {draft._id === null && (
                <option value="__new__">{t('newProgramOption')}</option>
              )}
              {programs.map((program) => {
                const statusText =
                  program.isPublished === false
                    ? t('statusDraft')
                    : t('statusPublished');
                return (
                  <option key={program._id} value={program._id}>
                    {program.serviceDate} · {statusText}
                    {program.subject ? ` — ${program.subject}` : ''}
                    {program.preacher ? ` (${program.preacher})` : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <button
            type="button"
            onClick={handleStartNewProgram}
            className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-slate-950 bg-slate-950 px-4 py-2 text-xs font-medium tracking-wide whitespace-nowrap text-white uppercase transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('newProgramButton')}</span>
          </button>
        </div>

        {/* Sober editorial status strip (zero pill badge) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 pt-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
              {t('statusLabel')}
            </span>
            <span className="text-stone-300" aria-hidden="true">
              ·
            </span>
            {draft.isPublished && draft._id ? (
              <span className="text-[11px] font-semibold tracking-[0.16em] text-emerald-800 uppercase">
                {t('statusPublished')}
              </span>
            ) : (
              <span className="text-[11px] font-semibold tracking-[0.16em] text-amber-800 uppercase">
                {t('statusDraft')}
              </span>
            )}
            <span className="hidden sm:inline text-slate-500">
              —{' '}
              {draft.isPublished && draft._id
                ? t('statusPublishedHint')
                : t('statusDraftHint')}
            </span>
          </div>

          <Link
            href={
              draft.serviceDate
                ? `/programme?date=${encodeURIComponent(draft.serviceDate)}`
                : '/programme'
            }
            className="inline-flex items-center gap-1 font-medium text-slate-800 underline-offset-4 hover:text-slate-950 hover:underline"
          >
            <span>{t('previewProgramLink')}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Main Sunday Program Form */}
      <form onSubmit={handleFormSubmit} className="space-y-6">
        {/* Program Header Card */}
        <section className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="border-b border-stone-200 pb-3">
            <p className="text-[11px] font-medium tracking-[0.2em] text-amber-800 uppercase">
              {t('generalEyebrow')}
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-950">
              {t('headerTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="prog-date"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('dateLabel')} *
              </label>
              <input
                id="prog-date"
                type="date"
                required
                value={draft.serviceDate}
                onChange={(e) =>
                  setDraft({ ...draft, serviceDate: e.target.value })
                }
                className="mt-1.5 box-border w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="prog-preacher"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('preacherLabel')}
              </label>
              <input
                id="prog-preacher"
                type="text"
                value={draft.preacher}
                onChange={(e) =>
                  setDraft({ ...draft, preacher: e.target.value })
                }
                placeholder={t('preacherPlaceholder')}
                className="mt-1.5 box-border w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="min-w-0 sm:col-span-2">
              <label
                htmlFor="prog-subject"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('subjectLabel')}
              </label>
              <input
                id="prog-subject"
                type="text"
                value={draft.subject}
                onChange={(e) =>
                  setDraft({ ...draft, subject: e.target.value })
                }
                placeholder={t('subjectPlaceholder')}
                className="mt-1.5 box-border w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="prog-base"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('baseTextLabel')}
              </label>
              <input
                id="prog-base"
                type="text"
                value={draft.baseText}
                onChange={(e) =>
                  setDraft({ ...draft, baseText: e.target.value })
                }
                placeholder="Deutéronome 8 : 17-18"
                className="mt-1.5 box-border w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="prog-reading"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('readingTextLabel')}
              </label>
              <input
                id="prog-reading"
                type="text"
                value={draft.readingText}
                onChange={(e) =>
                  setDraft({ ...draft, readingText: e.target.value })
                }
                placeholder="Deutéronome 8 : 1-20"
                className="mt-1.5 box-border w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="min-w-0 sm:col-span-2">
              <label
                htmlFor="prog-year-theme"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('yearThemeLabel')}
              </label>
              <input
                id="prog-year-theme"
                type="text"
                value={draft.yearTheme}
                onChange={(e) =>
                  setDraft({ ...draft, yearTheme: e.target.value })
                }
                className="mt-1.5 box-border w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="min-w-0 sm:col-span-2">
              <label
                htmlFor="prog-announcements"
                className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
              >
                {t('announcementsLabel')}
              </label>
              <textarea
                id="prog-announcements"
                rows={3}
                value={draft.announcements}
                onChange={(e) =>
                  setDraft({ ...draft, announcements: e.target.value })
                }
                placeholder={t('announcementsPlaceholder')}
                className="mt-1.5 box-border w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Block Builder with Automatic Time Chaining (09:30 - 13:00) */}
        <section className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-amber-800 uppercase">
                {t('scheduleEyebrow')}
              </p>
              <h3 className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-950">
                {t('scheduleTitle')}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {t('timeChainHint')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleSyncTimes('serviceSchedule')}
              disabled={draft.serviceSchedule.length < 2}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition hover:border-slate-900 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('syncTimesButton')}</span>
            </button>
          </div>

          {anyBlockExceeds13h && (
            <div className="flex items-center gap-2 rounded-sm border border-amber-300 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>{t('exceedsLimitBanner')}</span>
            </div>
          )}

          <div className="space-y-3">
            {draft.serviceSchedule.length === 0 && (
              <div className="border border-dashed border-stone-300 rounded-sm p-6 text-center">
                <p className="text-sm text-slate-500">{t('scheduleEmpty')}</p>
              </div>
            )}

            {draft.serviceSchedule.map((item, idx) => {
              const blockNum = formatBlockIndex(idx);
              const isOverLimit = exceedsServiceLimit(item.endTime);

              return (
                <div
                  key={item._key}
                  className={`rounded-sm border p-4 space-y-3 ${
                    isOverLimit
                      ? 'border-amber-300 bg-amber-50/30'
                      : 'border-stone-200 bg-stone-50/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200/70">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-serif text-base font-bold text-slate-950 tabular-nums">
                        {blockNum}
                      </span>
                      <span
                        className="h-4 w-px bg-stone-300"
                        aria-hidden="true"
                      />
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-600">
                        <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>
                          {item.startTime || '--:--'} – {item.endTime || '--:--'}
                        </span>
                      </span>
                      {isOverLimit && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.12em] text-amber-800 uppercase">
                          · {t('exceeds13hShort')}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBlock('serviceSchedule', idx, -1)}
                        aria-label={t('moveUpAria')}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 hover:border-slate-900 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draft.serviceSchedule.length - 1}
                        onClick={() => moveBlock('serviceSchedule', idx, 1)}
                        aria-label={t('moveDownAria')}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 hover:border-slate-900 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBlock('serviceSchedule', item._key)}
                        aria-label={t('removeStepAria')}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Block fields: startTime, endTime, moment/title, leader, notes */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase mb-1">
                        {t('startTimeLabel')}
                      </label>
                      <input
                        type="time"
                        value={item.startTime}
                        onChange={(e) =>
                          updateBlock('serviceSchedule', item._key, {
                            startTime: e.target.value,
                          })
                        }
                        className="w-full rounded-sm border border-stone-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase mb-1">
                        {t('endTimeLabel')}
                      </label>
                      <input
                        type="time"
                        value={item.endTime}
                        onChange={(e) =>
                          updateBlock('serviceSchedule', item._key, {
                            endTime: e.target.value,
                          })
                        }
                        className={`w-full rounded-sm border px-2 py-1.5 font-mono text-xs focus:outline-none ${
                          isOverLimit
                            ? 'border-amber-400 bg-amber-50/40 text-amber-950 focus:border-amber-700'
                            : 'border-stone-300 bg-white text-slate-900 focus:border-slate-900'
                        }`}
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase mb-1">
                        {t('momentTitleLabel')} *
                      </label>
                      <input
                        type="text"
                        required
                        list="edpd-program-moments"
                        value={item.role}
                        onChange={(e) =>
                          updateBlock('serviceSchedule', item._key, {
                            role: e.target.value,
                          })
                        }
                        placeholder={t('rolePlaceholder')}
                        className="w-full rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase mb-1">
                        {t('leaderFieldLabel')}
                      </label>
                      <input
                        type="text"
                        value={item.person}
                        onChange={(e) =>
                          updateBlock('serviceSchedule', item._key, {
                            person: e.target.value,
                          })
                        }
                        placeholder={t('personPlaceholder')}
                        className="w-full rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-12">
                      <input
                        type="text"
                        value={item.notes}
                        onChange={(e) =>
                          updateBlock('serviceSchedule', item._key, {
                            notes: e.target.value,
                          })
                        }
                        placeholder={t('notesPlaceholder')}
                        className="w-full rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Add Block Button */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => addBlock('serviceSchedule')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-sm border border-slate-950 px-4 py-2.5 text-sm font-medium transition ${
                draft.serviceSchedule.length === 0
                  ? 'bg-slate-950 text-white hover:bg-slate-800'
                  : 'bg-white text-slate-950 hover:bg-stone-50'
              }`}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('addBlockButton')}</span>
            </button>
          </div>

          {/* Optional Holy Communion Schedule */}
          <div className="mt-6 border-t border-stone-200 pt-5 space-y-4">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={draft.includeCommunion}
                onChange={(e) =>
                  setDraft({ ...draft, includeCommunion: e.target.checked })
                }
                className="h-4 w-4 rounded-sm border-stone-300 accent-slate-950"
              />
              <span>{t('includeCommunionLabel')}</span>
            </label>

            {draft.includeCommunion && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-medium tracking-[0.18em] text-rose-900 uppercase">
                    {t('communionScheduleTitle')}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSyncTimes('communionSchedule')}
                      disabled={draft.communionSchedule.length === 0}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-900 disabled:opacity-40"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>{t('syncTimesButton')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addBlock('communionSchedule')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-slate-900 hover:text-slate-950"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('addBlockButton')}</span>
                    </button>
                  </div>
                </div>

                {draft.communionSchedule.map((item, idx) => {
                  const blockNum = formatBlockIndex(idx);
                  const isOverLimit = exceedsServiceLimit(item.endTime);

                  return (
                    <div
                      key={item._key}
                      className="rounded-sm border border-rose-200/80 bg-rose-50/25 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-rose-200/60">
                        <div className="flex items-center gap-2">
                          <span className="font-serif text-sm font-bold text-rose-950 tabular-nums">
                            {blockNum}
                          </span>
                          <span className="font-mono text-xs text-rose-800">
                            {item.startTime || '--:--'} – {item.endTime || '--:--'}
                          </span>
                          {isOverLimit && (
                            <span className="text-[11px] font-semibold tracking-[0.12em] text-amber-800 uppercase">
                              · {t('exceeds13hShort')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              moveBlock('communionSchedule', idx, -1)
                            }
                            aria-label={t('moveUpAria')}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.communionSchedule.length - 1}
                            onClick={() =>
                              moveBlock('communionSchedule', idx, 1)
                            }
                            aria-label={t('moveDownAria')}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 disabled:opacity-30"
                          >
                            <ArrowDown
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              removeBlock('communionSchedule', item._key)
                            }
                            aria-label={t('removeStepAria')}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        <input
                          type="time"
                          value={item.startTime}
                          onChange={(e) =>
                            updateBlock('communionSchedule', item._key, {
                              startTime: e.target.value,
                            })
                          }
                          aria-label={t('startTimeLabel')}
                          className="sm:col-span-2 rounded-sm border border-stone-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        <input
                          type="time"
                          value={item.endTime}
                          onChange={(e) =>
                            updateBlock('communionSchedule', item._key, {
                              endTime: e.target.value,
                            })
                          }
                          aria-label={t('endTimeLabel')}
                          className="sm:col-span-2 rounded-sm border border-stone-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        <input
                          type="text"
                          required
                          list="edpd-program-moments"
                          value={item.role}
                          onChange={(e) =>
                            updateBlock('communionSchedule', item._key, {
                              role: e.target.value,
                            })
                          }
                          placeholder={t('rolePlaceholder')}
                          className="sm:col-span-4 rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-950 focus:border-slate-900 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={item.person}
                          onChange={(e) =>
                            updateBlock('communionSchedule', item._key, {
                              person: e.target.value,
                            })
                          }
                          placeholder={t('personPlaceholder')}
                          className="sm:col-span-4 rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={item.notes}
                          onChange={(e) =>
                            updateBlock('communionSchedule', item._key, {
                              notes: e.target.value,
                            })
                          }
                          placeholder={t('notesPlaceholder')}
                          className="sm:col-span-12 rounded-sm border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {successMessage && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <span>{successMessage}</span>
          </p>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {errorMessage}
          </p>
        )}

        {/* Dual Action Buttons: Save Draft vs Publish Program */}
        <div className="flex flex-col gap-4 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">{t('pdfSyncHint')}</p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={savingMode !== null}
              onClick={() => void saveProgram(false)}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition hover:border-slate-900 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {savingMode === 'draft'
                  ? t('savingDraftButton')
                  : t('saveDraftButton')}
              </span>
            </button>

            <button
              type="button"
              disabled={savingMode !== null}
              onClick={() => void saveProgram(true)}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {savingMode === 'publish'
                  ? t('publishingButton')
                  : t('publishProgramButton')}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import type { ProgramScheduleItem, SundayProgram } from '@/sanity/lib/types';

interface EditorScheduleItem {
  _key: string;
  timeRange: string;
  role: string;
  person: string;
  notes: string;
}

interface ProgramDraft {
  _id: string | null;
  serviceDate: string;
  yearTheme: string;
  subject: string;
  readingText: string;
  baseText: string;
  preacher: string;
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

function createEmptyProgramDraft(serviceDate: string): ProgramDraft {
  return {
    _id: null,
    serviceDate,
    yearTheme: DEFAULT_YEAR_THEME,
    subject: '',
    readingText: '',
    baseText: '',
    preacher: '',
    serviceSchedule: [
      {
        _key: generateLocalKey(),
        timeRange: '9h30-10h30',
        role: 'École du dimanche',
        person: '',
        notes: '',
      },
      {
        _key: generateLocalKey(),
        timeRange: '10h30-11h00',
        role: 'Adoration & Louange',
        person: '',
        notes: '',
      },
      {
        _key: generateLocalKey(),
        timeRange: '11h00-11h15',
        role: 'Offrandes, Annonces et Visiteurs',
        person: '',
        notes: '',
      },
      {
        _key: generateLocalKey(),
        timeRange: '11h15-12h15',
        role: 'Messager',
        person: '',
        notes: '',
      },
    ],
    includeCommunion: false,
    communionSchedule: [],
  };
}

function toEditorItems(
  items?: ProgramScheduleItem[] | null,
): EditorScheduleItem[] {
  return (items ?? []).map((item) => ({
    _key: item._key || generateLocalKey(),
    timeRange: item.timeRange?.trim() || '',
    role: item.role?.trim() || '',
    person: item.person?.trim() || '',
    notes: item.notes?.trim() || '',
  }));
}

function programToDraft(program: SundayProgram): ProgramDraft {
  return {
    _id: program._id,
    serviceDate: program.serviceDate || '',
    yearTheme: program.yearTheme?.trim() || '',
    subject: program.subject?.trim() || '',
    readingText: program.readingText?.trim() || '',
    baseText: program.baseText?.trim() || '',
    preacher: program.preacher?.trim() || '',
    serviceSchedule: toEditorItems(program.serviceSchedule),
    includeCommunion: Boolean(program.includeCommunion),
    communionSchedule: toEditorItems(program.communionSchedule),
  };
}

export function SundayProgramEditor({
  onSessionExpired,
}: SundayProgramEditorProps) {
  const router = useRouter();
  const t = useTranslations('adminPage.programEditor');

  const [programs, setPrograms] = useState<SundayProgram[]>([]);
  const [draft, setDraft] = useState<ProgramDraft | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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
    updater: (items: EditorScheduleItem[]) => EditorScheduleItem[],
  ) {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        [listKey]: updater(current[listKey]),
      };
    });
  }

  function addStep(
    listKey: 'serviceSchedule' | 'communionSchedule',
    preset?: Partial<Omit<EditorScheduleItem, '_key'>>,
  ) {
    updateList(listKey, (items) => [
      ...items,
      {
        _key: generateLocalKey(),
        timeRange: preset?.timeRange || '',
        role: preset?.role || '',
        person: preset?.person || '',
        notes: preset?.notes || '',
      },
    ]);
  }

  function updateStep(
    listKey: 'serviceSchedule' | 'communionSchedule',
    key: string,
    patch: Partial<Omit<EditorScheduleItem, '_key'>>,
  ) {
    updateList(listKey, (items) =>
      items.map((item) => (item._key === key ? { ...item, ...patch } : item)),
    );
  }

  function moveStep(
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

  function removeStep(
    listKey: 'serviceSchedule' | 'communionSchedule',
    key: string,
  ) {
    updateList(listKey, (items) => items.filter((item) => item._key !== key));
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!draft.serviceDate) {
      setErrorMessage(t('errorDateRequired'));
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/admin/program', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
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
      {/* Program Selector Bar */}
      <div className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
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
              className="mt-1.5 w-full rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
            >
              {draft._id === null && (
                <option value="__new__">{t('newProgramOption')}</option>
              )}
              {programs.map((program) => (
                <option key={program._id} value={program._id}>
                  {program.serviceDate}
                  {program.subject ? ` — ${program.subject}` : ''}
                  {program.preacher ? ` (${program.preacher})` : ''}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleStartNewProgram}
            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-[#1E1B4B] bg-[#1E1B4B] px-4 py-2 text-xs font-medium tracking-wide whitespace-nowrap text-white uppercase transition hover:bg-[#312E81]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('newProgramButton')}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3.5 text-xs text-slate-500">
          <span>{t('pdfSyncHint')}</span>
          <Link
            href={
              draft.serviceDate
                ? `/programme?date=${encodeURIComponent(draft.serviceDate)}`
                : '/programme'
            }
            className="inline-flex items-center gap-1 font-medium text-[#1E1B4B] underline-offset-4 hover:underline"
          >
            <span>{t('previewProgramLink')}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Main Sunday Program Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* General Info Card */}
        <div className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
          <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
            {t('generalEyebrow')}
          </p>

          <div className="mt-4 grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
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
                className="mt-1.5 box-border w-full max-w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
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
                className="mt-1.5 box-border w-full max-w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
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
                className="mt-1.5 box-border w-full max-w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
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
                placeholder="Deutéronome 8: 1-20"
                className="mt-1.5 box-border w-full max-w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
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
                placeholder="Deutéronome 8: 17-18"
                className="mt-1.5 box-border w-full max-w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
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
                className="mt-1.5 box-border w-full max-w-full min-w-0 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2.5 text-sm text-slate-950 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Order of Service & Weekly Announcements Card */}
        <div className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                {t('scheduleEyebrow')}
              </p>
              <h3 className="mt-1 font-serif text-xl font-semibold text-slate-950">
                {t('scheduleTitle')}
              </h3>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => addStep('serviceSchedule')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-[#1E1B4B] bg-[#1E1B4B] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#312E81]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('addStepButton')}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  addStep('serviceSchedule', {
                    role: t('announcementPresetRole'),
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-slate-800 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
              >
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('addAnnouncementStepButton')}</span>
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {draft.serviceSchedule.length === 0 && (
              <p className="rounded-sm border border-dashed border-stone-300 px-4 py-6 text-center text-sm text-slate-500">
                {t('scheduleEmpty')}
              </p>
            )}

            {draft.serviceSchedule.map((item, idx) => (
              <div
                key={item._key}
                className="rounded-sm border border-stone-200 bg-[#FAF8F5]/65 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                  <span className="text-[11px] font-medium tracking-[0.16em] text-amber-800 uppercase">
                    {t('stepLabel', { index: idx + 1 })}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStep('serviceSchedule', idx, -1)}
                      aria-label={t('moveUpAria')}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 hover:border-slate-500 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.serviceSchedule.length - 1}
                      onClick={() => moveStep('serviceSchedule', idx, 1)}
                      aria-label={t('moveDownAria')}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 hover:border-slate-500 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStep('serviceSchedule', item._key)}
                      aria-label={t('removeStepAria')}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[130px_1fr_1fr]">
                  <input
                    type="text"
                    value={item.timeRange}
                    onChange={(e) =>
                      updateStep('serviceSchedule', item._key, {
                        timeRange: e.target.value,
                      })
                    }
                    placeholder="10h30-11h00"
                    className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none"
                  />

                  <input
                    type="text"
                    required
                    value={item.role}
                    onChange={(e) =>
                      updateStep('serviceSchedule', item._key, {
                        role: e.target.value,
                      })
                    }
                    placeholder={t('rolePlaceholder')}
                    className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none"
                  />

                  <input
                    type="text"
                    value={item.person}
                    onChange={(e) =>
                      updateStep('serviceSchedule', item._key, {
                        person: e.target.value,
                      })
                    }
                    placeholder={t('personPlaceholder')}
                    className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none"
                  />

                  <input
                    type="text"
                    value={item.notes}
                    onChange={(e) =>
                      updateStep('serviceSchedule', item._key, {
                        notes: e.target.value,
                      })
                    }
                    placeholder={t('notesPlaceholder')}
                    className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none sm:col-span-3"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Optional Holy Communion Schedule */}
          <div className="mt-6 border-t border-stone-200 pt-5">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={draft.includeCommunion}
                onChange={(e) =>
                  setDraft({ ...draft, includeCommunion: e.target.checked })
                }
                className="h-4 w-4 rounded-sm border-stone-300 accent-[#1E1B4B]"
              />
              <span>{t('includeCommunionLabel')}</span>
            </label>

            {draft.includeCommunion && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-medium tracking-[0.18em] text-rose-800 uppercase">
                    {t('communionScheduleTitle')}
                  </p>
                  <button
                    type="button"
                    onClick={() => addStep('communionSchedule')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('addStepButton')}</span>
                  </button>
                </div>

                {draft.communionSchedule.map((item, idx) => (
                  <div
                    key={item._key}
                    className="rounded-sm border border-rose-200/80 bg-rose-50/30 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2">
                      <span className="text-[11px] font-medium tracking-[0.16em] text-rose-800 uppercase">
                        {t('stepLabel', { index: idx + 1 })}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            moveStep('communionSchedule', idx, -1)
                          }
                          aria-label={t('moveUpAria')}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.communionSchedule.length - 1}
                          onClick={() => moveStep('communionSchedule', idx, 1)}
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
                            removeStep('communionSchedule', item._key)
                          }
                          aria-label={t('removeStepAria')}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[130px_1fr_1fr]">
                      <input
                        type="text"
                        value={item.timeRange}
                        onChange={(e) =>
                          updateStep('communionSchedule', item._key, {
                            timeRange: e.target.value,
                          })
                        }
                        placeholder="12h15-12h30"
                        className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-[#1E1B4B] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={item.role}
                        onChange={(e) =>
                          updateStep('communionSchedule', item._key, {
                            role: e.target.value,
                          })
                        }
                        placeholder={t('rolePlaceholder')}
                        className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-sm font-medium text-slate-950 focus:border-[#1E1B4B] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={item.person}
                        onChange={(e) =>
                          updateStep('communionSchedule', item._key, {
                            person: e.target.value,
                          })
                        }
                        placeholder={t('personPlaceholder')}
                        className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-[#1E1B4B] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={item.notes}
                        onChange={(e) =>
                          updateStep('communionSchedule', item._key, {
                            notes: e.target.value,
                          })
                        }
                        placeholder={t('notesPlaceholder')}
                        className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-[#1E1B4B] focus:outline-none sm:col-span-3"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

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

        <div className="flex justify-end">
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
    </div>
  );
}

'use client';

import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  ArrowDown,
  ArrowUp,
  CalendarRange,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import {
  cloneDefaultSpecialEvents,
  fromTorontoDatetimeLocalValue,
  isSpecialEventExpired,
  toTorontoDatetimeLocalValue,
  type SpecialEventAdminRecord,
  type SpecialEventTheme,
} from '@/lib/specialEvents';

interface SpecialEventsEditorProps {
  onSessionExpired?: () => void;
}

interface EventsApiResponse {
  ok?: boolean;
  error?: string;
  events?: SpecialEventAdminRecord[];
  isInitialized?: boolean;
}

interface UploadImageApiResponse {
  ok?: boolean;
  error?: string;
  assetId?: string;
  url?: string;
}

function generateEventKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `evt-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `evt-${Math.random().toString(36).slice(2, 10)}`;
}

function computeDefaultExpiryLocal(daysAhead = 14): string {
  const target = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T23:59`;
}

function createBlankEvent(theme: SpecialEventTheme): SpecialEventAdminRecord {
  return {
    _key: generateEventKey(),
    isActive: true,
    replaceHeroSlider: true,
    theme,
    badge: { fr: '', en: '' },
    title: { fr: '', en: '' },
    description: { fr: '', en: '' },
    scripture: { fr: '', en: '' },
    location: '',
    imageAssetId: null,
    imageUrl: null,
    startDateTime: '',
    endDateTime: '',
    expiresAt: fromTorontoDatetimeLocalValue(computeDefaultExpiryLocal(14)),
    ctaLabel: { fr: '', en: '' },
    ctaHref: '',
  };
}

function createTemplateEvent(
  kind: 'warm' | 'nocturnal',
): SpecialEventAdminRecord {
  const defaults = cloneDefaultSpecialEvents();
  const match = defaults.find((item) => item.theme === kind) ?? defaults[0];
  return {
    ...match,
    _key: generateEventKey(),
  };
}

export function SpecialEventsEditor({
  onSessionExpired,
}: SpecialEventsEditorProps) {
  const router = useRouter();
  const t = useTranslations('adminPage.eventsEditor');

  const [events, setEvents] = useState<SpecialEventAdminRecord[]>([]);
  const [isInitialized, setIsInitialized] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadEvents() {
      try {
        const response = await fetch('/api/admin/events', {
          cache: 'no-store',
        });
        if (cancelled) return;
        if (response.status === 401) {
          onSessionExpired?.();
          return;
        }
        const data = (await response.json()) as EventsApiResponse;
        if (cancelled) return;
        if (!response.ok || !data.ok) {
          setErrorMessage(t('errorLoad'));
          return;
        }

        setEvents(data.events ?? []);
        setIsInitialized(Boolean(data.isInitialized));
      } catch {
        if (!cancelled) setErrorMessage(t('errorLoad'));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadEvents();
    return () => {
      cancelled = true;
    };
  }, [onSessionExpired, t]);

  function updateEvent(
    key: string,
    updater: (event: SpecialEventAdminRecord) => SpecialEventAdminRecord,
  ) {
    setEvents((prev) =>
      prev.map((item) => (item._key === key ? updater(item) : item)),
    );
  }

  function moveEvent(index: number, direction: -1 | 1) {
    setEvents((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function removeEvent(key: string) {
    setEvents((prev) => prev.filter((item) => item._key !== key));
  }

  function addNewEvent(theme: SpecialEventTheme) {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEvents((prev) => [...prev, createBlankEvent(theme)]);
  }

  function addTemplateEvent(kind: 'warm' | 'nocturnal') {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEvents((prev) => [...prev, createTemplateEvent(kind)]);
  }

  function handleInitializeDefaults() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEvents(cloneDefaultSpecialEvents());
  }

  async function handleImageUpload(
    eventKey: string,
    changeEvent: ChangeEvent<HTMLInputElement>,
  ) {
    const file = changeEvent.target.files?.[0];
    changeEvent.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setUploadingKey(eventKey);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/admin/events', {
        method: 'POST',
        body: formData,
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as UploadImageApiResponse;
      if (!response.ok || !data.ok || !data.assetId || !data.url) {
        setErrorMessage(
          data.error === 'file_too_large'
            ? t('errorFileTooLarge')
            : data.error === 'invalid_image_type'
              ? t('errorInvalidImage')
              : data.error === 'sanity_write_unconfigured'
                ? t('errorWriteToken')
                : t('errorUpload'),
        );
        return;
      }

      updateEvent(eventKey, (item) => ({
        ...item,
        imageAssetId: data.assetId ?? null,
        imageUrl: data.url ?? null,
      }));
    } catch {
      setErrorMessage(t('errorUpload'));
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleSaveAll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    for (const item of events) {
      if (!item.title.fr.trim() && !item.title.en.trim()) {
        setErrorMessage(t('errorTitleRequired'));
        return;
      }
      if (!item.expiresAt.trim()) {
        setErrorMessage(t('errorExpiryRequired'));
        return;
      }
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events }),
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as EventsApiResponse;
      if (!response.ok || !data.ok) {
        setErrorMessage(
          data.error === 'sanity_write_unconfigured'
            ? t('errorWriteToken')
            : data.error === 'missing_title'
              ? t('errorTitleRequired')
              : data.error === 'missing_expires_at'
                ? t('errorExpiryRequired')
                : t('errorSave'),
        );
        return;
      }

      setEvents(data.events ?? []);
      setIsInitialized(true);
      setSuccessMessage(t('saveSuccess'));
      router.refresh();
    } catch {
      setErrorMessage(t('errorSave'));
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
        <div className="h-64 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      {/* Editorial Top Toolbar */}
      <div className="rounded-sm border border-stone-200 bg-stone-50/70 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-amber-800 uppercase">
              {t('eyebrow')}
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-950">
              {t('title')}
            </h2>
            <p className="mt-1 text-xs text-slate-600">{t('description')}</p>
          </div>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1 self-start text-xs font-medium text-slate-800 underline-offset-4 hover:text-slate-950 hover:underline"
          >
            <span>{t('previewHomeLink')}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {!isInitialized && (
          <p className="rounded-sm border border-amber-300 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950">
            {t('uninitializedNotice')}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-stone-200/80 pt-3">
          <button
            type="button"
            onClick={() => addNewEvent('warm')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-slate-950 bg-slate-950 px-3.5 py-2 text-xs font-semibold tracking-wide text-white uppercase transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('addNewButton')}</span>
          </button>

          <button
            type="button"
            onClick={() => addTemplateEvent('warm')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition hover:border-slate-900 hover:text-slate-950"
          >
            <Sparkles
              className="h-3.5 w-3.5 text-amber-700"
              aria-hidden="true"
            />
            <span>{t('templateWarmButton')}</span>
          </button>

          <button
            type="button"
            onClick={() => addTemplateEvent('nocturnal')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition hover:border-slate-900 hover:text-slate-950"
          >
            <CalendarRange
              className="h-3.5 w-3.5 text-[#1E1B4B]"
              aria-hidden="true"
            />
            <span>{t('templateNocturnalButton')}</span>
          </button>

          {events.length === 0 && (
            <button
              type="button"
              onClick={handleInitializeDefaults}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-50/70 px-3 py-2 text-xs font-semibold text-amber-950 transition hover:border-slate-950"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('initDefaultsButton')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {events.length === 0 ? (
        <div className="rounded-sm border border-dashed border-stone-300 bg-white p-8 text-center space-y-3">
          <p className="font-serif text-lg font-medium text-slate-900">
            {t('emptyTitle')}
          </p>
          <p className="text-sm text-slate-500">{t('emptyDescription')}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {events.map((item, idx) => {
            const indexLabel = String(idx + 1).padStart(2, '0');
            const isExpired = isSpecialEventExpired(item.expiresAt);
            const isUploading = uploadingKey === item._key;

            return (
              <article
                key={item._key}
                className={`rounded-sm border bg-white overflow-hidden ${
                  item.theme === 'nocturnal'
                    ? 'border-slate-300 border-t-2 border-t-[#14122E]'
                    : 'border-stone-200 border-t-2 border-t-amber-700'
                }`}
              >
                {/* Card Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-stone-50/70 px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-serif text-base font-bold text-slate-950 tabular-nums">
                      {indexLabel}
                    </span>
                    <span
                      className="h-4 w-px bg-stone-300"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-slate-900 truncate max-w-[260px] sm:max-w-md">
                      {item.title.fr || item.title.en || t('untitledEvent')}
                    </span>
                    <span
                      className="text-stone-300"
                      aria-hidden="true"
                    >
                      ·
                    </span>
                    {isExpired ? (
                      <span className="text-[11px] font-semibold tracking-[0.14em] text-red-700 uppercase">
                        {t('statusExpired')}
                      </span>
                    ) : item.isActive ? (
                      <span className="text-[11px] font-semibold tracking-[0.14em] text-emerald-800 uppercase">
                        {t('statusActive')}
                        {item.replaceHeroSlider ? ` · ${t('heroModeTag')}` : ''}
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
                        {t('statusHidden')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-800 mr-1">
                      <input
                        type="checkbox"
                        checked={item.isActive}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            isActive: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded-sm border-stone-300 accent-slate-950"
                      />
                      <span>{t('activeToggleLabel')}</span>
                    </label>

                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveEvent(idx, -1)}
                      aria-label={t('moveUpAria')}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 hover:border-slate-900 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === events.length - 1}
                      onClick={() => moveEvent(idx, 1)}
                      aria-label={t('moveDownAria')}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 hover:border-slate-900 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeEvent(item._key)}
                      aria-label={t('deleteAria')}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 sm:p-6 space-y-5">
                  {/* Hero Slider Replacement Toggle */}
                  <div className="rounded-sm border border-stone-200 bg-stone-50/60 px-3.5 py-2.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-900">
                      <input
                        type="checkbox"
                        checked={item.replaceHeroSlider}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            replaceHeroSlider: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded-sm border-stone-300 accent-slate-950"
                      />
                      <span>{t('replaceHeroSliderLabel')}</span>
                    </label>
                    <span className="text-[11px] text-slate-500">
                      {t('replaceHeroSliderHint')}
                    </span>
                  </div>

                  {/* Theme Selector + Poster Upload */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="lg:col-span-6 space-y-2">
                      <span className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase">
                        {t('themeLabel')}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          aria-pressed={item.theme === 'warm'}
                          onClick={() =>
                            updateEvent(item._key, (cur) => ({
                              ...cur,
                              theme: 'warm',
                            }))
                          }
                          className={`cursor-pointer rounded-sm border p-3 text-left transition ${
                            item.theme === 'warm'
                              ? 'border-amber-700 bg-[#FAF8F5] ring-1 ring-amber-700/30'
                              : 'border-stone-200 bg-white hover:border-stone-400'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-sm border border-amber-700/40 bg-[#FAF8F5]"
                              aria-hidden="true"
                            />
                            <span className="text-xs font-semibold text-slate-950">
                              {t('themeWarmTitle')}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {t('themeWarmDesc')}
                          </p>
                        </button>

                        <button
                          type="button"
                          aria-pressed={item.theme === 'nocturnal'}
                          onClick={() =>
                            updateEvent(item._key, (cur) => ({
                              ...cur,
                              theme: 'nocturnal',
                            }))
                          }
                          className={`cursor-pointer rounded-sm border p-3 text-left transition ${
                            item.theme === 'nocturnal'
                              ? 'border-[#14122E] bg-[#14122E] text-white'
                              : 'border-stone-200 bg-white hover:border-stone-400'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-sm border border-amber-300/60 bg-[#14122E]"
                              aria-hidden="true"
                            />
                            <span
                              className={`text-xs font-semibold ${
                                item.theme === 'nocturnal'
                                  ? 'text-amber-200'
                                  : 'text-slate-950'
                              }`}
                            >
                              {t('themeNocturnalTitle')}
                            </span>
                          </div>
                          <p
                            className={`mt-1 text-[11px] ${
                              item.theme === 'nocturnal'
                                ? 'text-slate-300'
                                : 'text-slate-500'
                            }`}
                          >
                            {t('themeNocturnalDesc')}
                          </p>
                        </button>
                      </div>
                    </div>

                    {/* Poster Image Uploader */}
                    <div className="lg:col-span-6 space-y-2">
                      <span className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase">
                        {t('imageLabel')}
                      </span>
                      <div className="flex items-center gap-3 rounded-sm border border-stone-200 bg-stone-50/50 p-3">
                        {item.imageUrl ? (
                          <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-sm border border-stone-300 bg-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.imageUrl}
                              alt={item.title.fr || item.title.en || 'Poster'}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-sm border border-dashed border-stone-300 bg-white text-slate-400">
                            <ImagePlus className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-slate-900 hover:text-slate-950">
                              <ImagePlus
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {isUploading
                                  ? t('uploadingImage')
                                  : item.imageUrl
                                    ? t('replaceImageButton')
                                    : t('uploadImageButton')}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isUploading}
                                onChange={(e) =>
                                  void handleImageUpload(item._key, e)
                                }
                                className="sr-only"
                              />
                            </label>

                            {item.imageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEvent(item._key, (cur) => ({
                                    ...cur,
                                    imageAssetId: null,
                                    imageUrl: null,
                                  }))
                                }
                                className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 transition hover:border-red-300 hover:text-red-700"
                              >
                                <X className="h-3 w-3" aria-hidden="true" />
                                <span>{t('removeImageButton')}</span>
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {t('imageHint')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bilingual FR / EN Text Fields */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('badgeFrLabel')}
                      </label>
                      <input
                        type="text"
                        value={item.badge.fr}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            badge: { ...cur.badge, fr: e.target.value },
                          }))
                        }
                        placeholder="DIMANCHE 20 DÉCEMBRE 2026 · 09H30"
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('badgeEnLabel')}
                      </label>
                      <input
                        type="text"
                        value={item.badge.en}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            badge: { ...cur.badge, en: e.target.value },
                          }))
                        }
                        placeholder="SUNDAY, DECEMBER 20, 2026 · 9:30 AM"
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('titleFrLabel')} *
                      </label>
                      <input
                        type="text"
                        required
                        value={item.title.fr}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            title: { ...cur.title, fr: e.target.value },
                          }))
                        }
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('titleEnLabel')}
                      </label>
                      <input
                        type="text"
                        value={item.title.en}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            title: { ...cur.title, en: e.target.value },
                          }))
                        }
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('descFrLabel')}
                      </label>
                      <textarea
                        rows={3}
                        value={item.description.fr}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            description: {
                              ...cur.description,
                              fr: e.target.value,
                            },
                          }))
                        }
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('descEnLabel')}
                      </label>
                      <textarea
                        rows={3}
                        value={item.description.en}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            description: {
                              ...cur.description,
                              en: e.target.value,
                            },
                          }))
                        }
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('scriptureFrLabel')}
                      </label>
                      <input
                        type="text"
                        value={item.scripture.fr}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            scripture: { ...cur.scripture, fr: e.target.value },
                          }))
                        }
                        placeholder="« Voici, je vais faire une chose nouvelle… » — Ésaïe 43:19"
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('scriptureEnLabel')}
                      </label>
                      <input
                        type="text"
                        value={item.scripture.en}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            scripture: { ...cur.scripture, en: e.target.value },
                          }))
                        }
                        placeholder="“See, I am doing a new thing…” — Isaiah 43:19"
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        <MapPin
                          className="h-3.5 w-3.5 text-amber-700"
                          aria-hidden="true"
                        />
                        <span>{t('locationLabel')}</span>
                      </label>
                      <input
                        type="text"
                        value={item.location}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            location: e.target.value,
                          }))
                        }
                        placeholder={t('locationPlaceholder')}
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        {t('locationHint')}
                      </p>
                    </div>
                  </div>

                  {/* Schedule & Auto-Expiration (America/Toronto) */}
                  <div className="grid grid-cols-1 gap-4 border-t border-stone-200 pt-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('startDateTimeLabel')}
                      </label>
                      <input
                        type="datetime-local"
                        value={toTorontoDatetimeLocalValue(item.startDateTime)}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            startDateTime: fromTorontoDatetimeLocalValue(
                              e.target.value,
                            ),
                          }))
                        }
                        className="w-full rounded-sm border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        {t('startDateTimeHint')}
                      </p>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('endDateTimeLabel')}
                      </label>
                      <input
                        type="datetime-local"
                        value={toTorontoDatetimeLocalValue(item.endDateTime)}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            endDateTime: fromTorontoDatetimeLocalValue(
                              e.target.value,
                            ),
                          }))
                        }
                        className="w-full rounded-sm border border-stone-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-amber-800 uppercase mb-1">
                        {t('expiresAtLabel')} *
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={toTorontoDatetimeLocalValue(item.expiresAt)}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            expiresAt: fromTorontoDatetimeLocalValue(
                              e.target.value,
                            ),
                          }))
                        }
                        className="w-full rounded-sm border border-amber-300 bg-amber-50/30 px-2.5 py-2 font-mono text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        {t('expiresAtHint')}
                      </p>
                    </div>
                  </div>

                  {/* Optional CTA Button */}
                  <div className="grid grid-cols-1 gap-4 border-t border-stone-200 pt-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('ctaLabelFr')}
                      </label>
                      <input
                        type="text"
                        value={item.ctaLabel.fr}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            ctaLabel: { ...cur.ctaLabel, fr: e.target.value },
                          }))
                        }
                        placeholder="Planifier votre venue"
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('ctaLabelEn')}
                      </label>
                      <input
                        type="text"
                        value={item.ctaLabel.en}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            ctaLabel: { ...cur.ctaLabel, en: e.target.value },
                          }))
                        }
                        placeholder="Plan Your Visit"
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1">
                        {t('ctaHrefLabel')}
                      </label>
                      <input
                        type="text"
                        value={item.ctaHref}
                        onChange={(e) =>
                          updateEvent(item._key, (cur) => ({
                            ...cur,
                            ctaHref: e.target.value,
                          }))
                        }
                        placeholder="/nous-visiter"
                        className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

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

      {/* Save Action Bar */}
      <div className="flex flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">{t('timezoneNote')}</p>

        <button
          type="submit"
          disabled={isSaving || uploadingKey !== null}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm bg-slate-950 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{isSaving ? t('savingButton') : t('saveButton')}</span>
        </button>
      </div>
    </form>
  );
}

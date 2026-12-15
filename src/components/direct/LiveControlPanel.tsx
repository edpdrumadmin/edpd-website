'use client';

import { type FormEvent, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  Power,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { useRouter } from '@/i18n/navigation';
import {
  CHURCH_TIMEZONE,
  getEffectiveLivePresets,
  getPresetFallbackDurationHours,
  type LiveServiceResolvedState,
} from '@/lib/liveService';
import type {
  LiveServicePresetItem,
  SiteSettingsLiveService,
} from '@/sanity/lib/types';

interface LiveControlPanelProps {
  initialAuthenticated: boolean;
  initialLiveService: SiteSettingsLiveService | null;
  initialResolved: LiveServiceResolvedState;
  embedded?: boolean;
  onSessionExpired?: () => void;
}

interface LiveControlApiResponse {
  ok?: boolean;
  error?: string;
  authenticated?: boolean;
  liveService?: SiteSettingsLiveService | null;
  resolved?: LiveServiceResolvedState;
}

const WEEKDAYS_FR = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
];
const WEEKDAYS_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function formatMontrealTime(timestampMs: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-CA' : 'fr-CA', {
      timeZone: CHURCH_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestampMs));
  } catch {
    return '';
  }
}

function formatPresetScheduleSummary(
  preset: LiveServicePresetItem,
  locale: string,
): string | null {
  const days = locale === 'en' ? WEEKDAYS_EN : WEEKDAYS_FR;
  const dayLabel =
    typeof preset.dayOfWeek === 'number' && days[preset.dayOfWeek]
      ? days[preset.dayOfWeek]
      : null;

  if (dayLabel && preset.startTime && preset.endTime) {
    return `${dayLabel} ${preset.startTime}–${preset.endTime}`;
  }

  if (preset.startTime && preset.endTime) {
    return `${preset.startTime}–${preset.endTime}`;
  }

  return null;
}

export function LiveControlPanel({
  initialAuthenticated,
  initialLiveService,
  initialResolved,
  embedded = false,
  onSessionExpired,
}: LiveControlPanelProps) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('directPage');

  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [liveService, setLiveService] = useState<SiteSettingsLiveService | null>(
    initialLiveService,
  );
  const [resolved, setResolved] =
    useState<LiveServiceResolvedState>(initialResolved);

  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeActionKey, setActiveActionKey] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  async function handleUnlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setFeedbackMessage(null);

    if (!code.trim()) {
      setErrorMessage(t('errorEmpty'));
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/live-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim(), action: 'auth' }),
      });

      const data = (await response.json()) as LiveControlApiResponse;

      if (!response.ok || !data.ok) {
        setErrorMessage(
          data.error === 'invalid_code'
            ? t('errorInvalid')
            : t('errorGeneric'),
        );
        return;
      }

      setAuthenticated(true);
      setCode('');
      if (data.liveService !== undefined) setLiveService(data.liveService);
      if (data.resolved) setResolved(data.resolved);
    } catch {
      setErrorMessage(t('errorGeneric'));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStartPreset(presetId: string, presetLabel: string) {
    setErrorMessage(null);
    setFeedbackMessage(null);
    setActiveActionKey(`start:${presetId}`);

    try {
      const response = await fetch('/api/live-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start', presetId }),
      });

      const data = (await response.json()) as LiveControlApiResponse;

      if (response.status === 401) {
        setAuthenticated(false);
        setErrorMessage(t('errorSessionExpired'));
        onSessionExpired?.();
        return;
      }

      if (!response.ok || !data.ok) {
        setErrorMessage(
          data.error === 'sanity_write_unconfigured'
            ? t('errorWriteToken')
            : t('errorGeneric'),
        );
        return;
      }

      if (data.liveService !== undefined) setLiveService(data.liveService);
      if (data.resolved) setResolved(data.resolved);

      const formattedEnd =
        data.resolved?.expiresAtMs != null
          ? formatMontrealTime(data.resolved.expiresAtMs, locale)
          : '';

      setFeedbackMessage(
        formattedEnd
          ? t('feedbackPresetStartedAt', {
              title: presetLabel,
              time: formattedEnd,
            })
          : t('feedbackPresetStartedSimple', { title: presetLabel }),
      );
      router.refresh();
    } catch {
      setErrorMessage(t('errorGeneric'));
    } finally {
      setActiveActionKey(null);
    }
  }

  async function handleAction(
    action: 'off' | 'auto' | 'toggle_auto',
    extra?: { autoScheduleEnabled?: boolean },
  ) {
    setErrorMessage(null);
    setFeedbackMessage(null);
    setActiveActionKey(action);

    try {
      const response = await fetch('/api/live-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      });

      const data = (await response.json()) as LiveControlApiResponse;

      if (response.status === 401) {
        setAuthenticated(false);
        setErrorMessage(t('errorSessionExpired'));
        onSessionExpired?.();
        return;
      }

      if (!response.ok || !data.ok) {
        setErrorMessage(
          data.error === 'sanity_write_unconfigured'
            ? t('errorWriteToken')
            : t('errorGeneric'),
        );
        return;
      }

      if (data.liveService !== undefined) setLiveService(data.liveService);
      if (data.resolved) setResolved(data.resolved);

      if (action === 'off') setFeedbackMessage(t('feedbackOff'));
      else if (action === 'auto') setFeedbackMessage(t('feedbackAuto'));
      else setFeedbackMessage(t('feedbackScheduleUpdated'));

      router.refresh();
    } catch {
      setErrorMessage(t('errorGeneric'));
    } finally {
      setActiveActionKey(null);
    }
  }

  async function handleLogout() {
    setErrorMessage(null);
    setFeedbackMessage(null);
    try {
      await fetch('/api/live-control', { method: 'DELETE' });
    } finally {
      setAuthenticated(false);
    }
  }

  if (!authenticated) {
    return (
      <div className="rounded-sm border border-stone-200 bg-white p-7 sm:p-10">
        <div className="text-center">
          <p className="text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
            {t('eyebrow')}
          </p>
          <h1 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            {t('unlockTitle')}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {t('unlockDescription')}
          </p>
        </div>

        <form onSubmit={handleUnlock} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="live-admin-code"
              className="block text-[11px] font-medium tracking-[0.18em] text-slate-600 uppercase"
            >
              {t('codeLabel')}
            </label>
            <div className="relative mt-2">
              <KeyRound
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="live-admin-code"
                type="password"
                autoComplete="off"
                autoFocus
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder={t('codePlaceholder')}
                className="w-full rounded-sm border border-stone-300 bg-[#FAF8F5] py-3 pr-4 pl-10 text-base font-medium tracking-wider text-slate-950 transition placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-sm border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="btn-brand-primary w-full cursor-pointer justify-center py-3 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? t('submitting') : t('unlockSubmit')}
          </button>
        </form>
      </div>
    );
  }

  const presets = getEffectiveLivePresets(liveService);
  const autoScheduleEnabled = liveService?.autoScheduleEnabled !== false;
  const isAnyLive = Boolean(resolved.activeId);
  const activeTitle =
    locale === 'en'
      ? resolved.activeTitleEn || resolved.activeTitleFr
      : resolved.activeTitleFr || resolved.activeTitleEn;
  const expiresTimeLabel =
    resolved.expiresAtMs !== null
      ? formatMontrealTime(resolved.expiresAtMs, locale)
      : null;

  const scheduledPresets = presets
    .map((preset) => {
      const summary = formatPresetScheduleSummary(preset, locale);
      if (!summary) return null;
      const label =
        (locale === 'en'
          ? preset.title?.en?.trim() || preset.title?.fr?.trim()
          : preset.title?.fr?.trim() || preset.title?.en?.trim()) || preset.id;
      return `${summary} : ${label}`;
    })
    .filter((line): line is string => Boolean(line));

  return (
    <div className="space-y-6">
      {/* Live Status Summary Card */}
      <div className="rounded-sm border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  isAnyLive ? 'animate-pulse bg-red-500' : 'bg-stone-300'
                }`}
                aria-hidden="true"
              />
              <p className="text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
                {isAnyLive ? t('statusLiveEyebrow') : t('statusOffEyebrow')}
              </p>
            </div>
            <h1 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {isAnyLive && activeTitle ? activeTitle : t('statusInactive')}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {resolved.source === 'manual' && expiresTimeLabel
                ? t('statusSourceManual', { time: expiresTimeLabel })
                : resolved.source === 'studio_preset' && expiresTimeLabel
                  ? t('statusSourceStudioPreset', { time: expiresTimeLabel })
                  : resolved.source === 'schedule' && expiresTimeLabel
                    ? t('statusSourceScheduleWithTime', {
                        time: expiresTimeLabel,
                      })
                    : resolved.source === 'schedule'
                      ? t('statusSourceSchedule')
                      : resolved.expiresAtMs !== null && expiresTimeLabel
                        ? t('statusSourceManualOff', { time: expiresTimeLabel })
                        : t('statusSourceAutoIdle')}
            </p>
          </div>

          {!embedded && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-900 hover:text-slate-950"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('logout')}</span>
            </button>
          )}
        </div>

        {/* Dynamic One-Click Preset Launch Buttons */}
        <div className="mt-6">
          <p className="text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
            {t('manualControlsLabel')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {t('manualControlsHint')}
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {presets.map((preset) => {
              const presetLabel =
                (locale === 'en'
                  ? preset.title?.en?.trim() || preset.title?.fr?.trim()
                  : preset.title?.fr?.trim() || preset.title?.en?.trim()) ||
                preset.id;
              const scheduleSummary = formatPresetScheduleSummary(
                preset,
                locale,
              );
              const fallbackHours = getPresetFallbackDurationHours(preset);
              const isThisActive =
                resolved.activeId === preset.id &&
                (resolved.source === 'manual' ||
                  resolved.source === 'studio_preset');
              const isPending = activeActionKey === `start:${preset.id}`;

              return (
                <button
                  key={preset._key || preset.id}
                  type="button"
                  disabled={activeActionKey !== null}
                  onClick={() => handleStartPreset(preset.id, presetLabel)}
                  className={`flex min-h-[60px] cursor-pointer flex-col items-start justify-center rounded-sm border px-5 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    isThisActive
                      ? 'border-amber-500 bg-[#14122E] text-white'
                      : 'border-[#1E1B4B] bg-[#1E1B4B] text-white hover:bg-[#312E81]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 text-sm font-medium">
                    <Radio className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isPending ? t('updating') : presetLabel}</span>
                  </span>
                  <span className="mt-0.5 pl-6 text-[11px] text-slate-300">
                    {scheduleSummary
                      ? scheduleSummary
                      : `${fallbackHours} h`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-stone-200 pt-4 sm:grid-cols-2">
            <button
              type="button"
              disabled={activeActionKey !== null}
              onClick={() => handleAction('off')}
              className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-sm border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition hover:border-red-400 hover:bg-red-50 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Power className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {activeActionKey === 'off' ? t('updating') : t('turnOffCta')}
              </span>
            </button>

            <button
              type="button"
              disabled={activeActionKey !== null}
              onClick={() => handleAction('auto')}
              className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-sm border border-stone-300 bg-[#FAF8F5] px-5 py-2.5 text-sm font-medium text-slate-800 transition hover:border-[#1E1B4B] hover:text-[#1E1B4B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {activeActionKey === 'auto'
                  ? t('updating')
                  : t('returnAutoCta')}
              </span>
            </button>
          </div>
        </div>

        {feedbackMessage && (
          <p
            role="status"
            className="mt-5 flex items-center gap-2 rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedbackMessage}</span>
          </p>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="mt-5 rounded-sm border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
          >
            {errorMessage}
          </p>
        )}
      </div>

      {/* Automatic Weekly Schedule Info & Toggle */}
      <div className="rounded-sm border border-stone-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.18em] text-amber-700 uppercase">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('autoScheduleTitle')}</span>
            </p>
            <p className="text-sm text-slate-700">
              {scheduledPresets.length > 0
                ? scheduledPresets.join(' · ')
                : t('autoScheduleDetails')}
            </p>
          </div>

          <button
            type="button"
            disabled={activeActionKey !== null}
            onClick={() =>
              handleAction('toggle_auto', {
                autoScheduleEnabled: !autoScheduleEnabled,
              })
            }
            className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-sm border px-4 py-2 text-xs font-medium tracking-wide whitespace-nowrap uppercase transition disabled:cursor-not-allowed disabled:opacity-60 ${
              autoScheduleEnabled
                ? 'border-emerald-700 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                : 'border-stone-300 bg-stone-100 text-slate-600 hover:border-slate-500'
            }`}
          >
            {autoScheduleEnabled
              ? t('autoScheduleEnabledLabel')
              : t('autoScheduleDisabledLabel')}
          </button>
        </div>
      </div>
    </div>
  );
}

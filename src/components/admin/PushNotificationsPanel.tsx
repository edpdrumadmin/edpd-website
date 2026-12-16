'use client';

import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Bell,
  CalendarRange,
  CheckCircle2,
  Music,
  Radio,
  RefreshCw,
  Send,
  Smartphone,
} from 'lucide-react';

interface PushStatsResponse {
  ok?: boolean;
  error?: string;
  activeCount?: number;
  iosCount?: number;
  androidCount?: number;
}

interface PushSendResponse {
  ok?: boolean;
  error?: string;
  sentCount?: number;
  totalDevices?: number;
}

interface PushNotificationsPanelProps {
  onSessionExpired?: () => void;
}

interface QuickPushShortcutBarProps {
  preset: 'live' | 'worship';
  onSessionExpired?: () => void;
}

type PushPresetKey = 'live' | 'worship' | 'event';

interface PresetConfig {
  key: PushPresetKey;
  route: string;
}

const PRESET_ROUTES: Record<PushPresetKey, string> = {
  live: '/',
  worship: '/culte',
  event: '/',
};

const DESTINATION_ROUTES = [
  { value: '/', labelKey: 'routeHome' },
  { value: '/culte', labelKey: 'routeCulte' },
  { value: '/programme', labelKey: 'routeProgram' },
] as const;

export function QuickPushShortcutBar({
  preset,
  onSessionExpired,
}: QuickPushShortcutBarProps) {
  const t = useTranslations('adminPage.pushNotifications');

  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchCount() {
      try {
        const res = await fetch('/api/push', { cache: 'no-store' });
        if (cancelled) return;
        if (res.status === 401) {
          onSessionExpired?.();
          return;
        }
        const data = (await res.json()) as PushStatsResponse;
        if (!cancelled && res.ok && data.ok) {
          setActiveCount(data.activeCount ?? 0);
        }
      } catch {
        // Non-blocking shortcut counter
      }
    }

    void fetchCount();
    return () => {
      cancelled = true;
    };
  }, [onSessionExpired]);

  async function handleQuickSend() {
    setIsSending(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const title =
      preset === 'live'
        ? t('presets.live.pushTitle')
        : t('presets.worship.pushTitle');
    const body =
      preset === 'live'
        ? t('presets.live.pushBody')
        : t('presets.worship.pushBody');
    const route = PRESET_ROUTES[preset];

    try {
      const res = await fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body, route }),
      });

      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await res.json()) as PushSendResponse;
      if (!res.ok || !data.ok) {
        setErrorMessage(t('errorSend'));
        return;
      }

      const sent = data.sentCount ?? 0;
      if (typeof data.totalDevices === 'number') {
        setActiveCount(data.totalDevices);
      }
      setStatusMessage(
        sent === 0 ? t('sentNone') : t('sentSuccess', { count: sent }),
      );
    } catch {
      setErrorMessage(t('errorSend'));
    } finally {
      setIsSending(false);
    }
  }

  const buttonLabel =
    preset === 'live'
      ? t('presets.live.label')
      : t('presets.worship.label');

  return (
    <div className="mb-5 rounded-sm border border-stone-200 bg-white px-4 py-3.5 sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <Bell className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
            <p className="text-[11px] font-medium tracking-[0.18em] text-amber-800 uppercase">
              {t('shortcutEyebrow')}
            </p>
            {activeCount !== null && (
              <>
                <span className="text-stone-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-[11px] font-medium text-slate-600 tabular-nums">
                  {t('deviceCountShort', { count: activeCount })}
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-600">
            {preset === 'live'
              ? t('shortcutLiveHint')
              : t('shortcutWorshipHint')}
          </p>
        </div>

        <button
          type="button"
          disabled={isSending}
          onClick={() => void handleQuickSend()}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 self-start rounded-sm border border-[#1E1B4B] bg-[#1E1B4B] px-3.5 py-2 text-xs font-semibold tracking-wide text-white transition hover:bg-[#312E81] disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
        >
          <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{isSending ? t('sending') : buttonLabel}</span>
        </button>
      </div>

      {statusMessage && (
        <p
          role="status"
          className="mt-2.5 flex items-center gap-1.5 border-t border-stone-200/80 pt-2 text-xs font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="mt-2.5 border-t border-stone-200/80 pt-2 text-xs font-medium text-red-700"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}

export function PushNotificationsPanel({
  onSessionExpired,
}: PushNotificationsPanelProps) {
  const t = useTranslations('adminPage.pushNotifications');

  const [activeCount, setActiveCount] = useState<number>(0);
  const [iosCount, setIosCount] = useState<number>(0);
  const [androidCount, setAndroidCount] = useState<number>(0);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  const [sendingPreset, setSendingPreset] = useState<PushPresetKey | null>(null);
  const [isSendingCustom, setIsSendingCustom] = useState(false);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [route, setRoute] = useState('/');

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setIsLoadingStats(true);
    try {
      const response = await fetch('/api/push', { cache: 'no-store' });
      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }
      const data = (await response.json()) as PushStatsResponse;
      if (response.ok && data.ok) {
        setActiveCount(data.activeCount ?? 0);
        setIosCount(data.iosCount ?? 0);
        setAndroidCount(data.androidCount ?? 0);
      }
    } catch {
      // Keep previous stats on transient failure
    } finally {
      setIsLoadingStats(false);
    }
  }, [onSessionExpired]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  async function dispatchPush(payload: {
    title: string;
    body: string;
    route: string;
  }): Promise<boolean> {
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return false;
      }

      const data = (await response.json()) as PushSendResponse;
      if (!response.ok || !data.ok) {
        setErrorMessage(
          data.error === 'missing_title_or_body'
            ? t('errorMissingFields')
            : t('errorSend'),
        );
        return false;
      }

      const sent = data.sentCount ?? 0;
      if (typeof data.totalDevices === 'number') {
        setActiveCount(data.totalDevices);
      }
      setSuccessMessage(
        sent === 0 ? t('sentNone') : t('sentSuccess', { count: sent }),
      );
      void loadStats();
      return true;
    } catch {
      setErrorMessage(t('errorSend'));
      return false;
    }
  }

  async function handlePresetSend(config: PresetConfig) {
    setSendingPreset(config.key);
    try {
      await dispatchPush({
        title: t(`presets.${config.key}.pushTitle`),
        body: t(`presets.${config.key}.pushBody`),
        route: config.route,
      });
    } finally {
      setSendingPreset(null);
    }
  }

  async function handleCustomSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    if (!trimmedTitle || !trimmedBody) {
      setErrorMessage(t('errorMissingFields'));
      return;
    }

    setIsSendingCustom(true);
    try {
      const ok = await dispatchPush({
        title: trimmedTitle,
        body: trimmedBody,
        route,
      });
      if (ok) {
        setTitle('');
        setBody('');
      }
    } finally {
      setIsSendingCustom(false);
    }
  }

  const presets: PresetConfig[] = [
    { key: 'live', route: PRESET_ROUTES.live },
    { key: 'worship', route: PRESET_ROUTES.worship },
    { key: 'event', route: PRESET_ROUTES.event },
  ];

  const isBusy = sendingPreset !== null || isSendingCustom;

  return (
    <div className="space-y-6">
      {/* Header & Registered Devices Counter */}
      <div className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-amber-800 uppercase">
              {t('eyebrow')}
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-950">
              {t('title')}
            </h2>
            <p className="mt-1 text-xs text-slate-600">{t('description')}</p>
          </div>

          <div className="flex items-center gap-3 self-start rounded-sm border border-stone-200 bg-[#FAF8F5] px-4 py-2.5">
            <Smartphone
              className="h-4 w-4 shrink-0 text-[#1E1B4B]"
              aria-hidden="true"
            />
            <div>
              <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                {t('registeredDevicesLabel')}
              </p>
              <p className="font-serif text-lg font-bold leading-tight text-slate-950 tabular-nums">
                {isLoadingStats ? '…' : activeCount}
                <span className="ml-2 font-sans text-[11px] font-normal text-slate-500">
                  ({iosCount} iOS · {androidCount} Android)
                </span>
              </p>
            </div>
            <button
              type="button"
              disabled={isLoadingStats}
              onClick={() => void loadStats()}
              aria-label={t('refreshStatsAria')}
              className="ml-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-600 transition hover:border-slate-900 hover:text-slate-950 disabled:opacity-40"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoadingStats ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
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

      {/* 1-Click Quick Templates */}
      <section className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
        <div className="border-b border-stone-200 pb-3">
          <p className="text-[11px] font-medium tracking-[0.18em] text-amber-800 uppercase">
            {t('quickTemplatesEyebrow')}
          </p>
          <h3 className="mt-1 font-serif text-lg font-semibold text-slate-950">
            {t('quickTemplatesTitle')}
          </h3>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {presets.map((preset) => {
            const Icon =
              preset.key === 'live'
                ? Radio
                : preset.key === 'worship'
                  ? Music
                  : CalendarRange;
            const isSendingThis = sendingPreset === preset.key;

            return (
              <div
                key={preset.key}
                className="flex flex-col justify-between rounded-sm border border-stone-200 bg-[#FAF8F5] p-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[#1E1B4B]">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <p className="text-sm font-semibold text-slate-950">
                      {t(`presets.${preset.key}.label`)}
                    </p>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {t(`presets.${preset.key}.pushBody`)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handlePresetSend(preset)}
                  className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-slate-950 bg-slate-950 px-3 py-2 text-xs font-semibold tracking-wide text-white uppercase transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isSendingThis ? t('sending') : t('sendOneClickButton')}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Freeform Custom Notification Form */}
      <form
        onSubmit={handleCustomSubmit}
        className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="border-b border-stone-200 pb-3">
          <p className="text-[11px] font-medium tracking-[0.18em] text-amber-800 uppercase">
            {t('customFormEyebrow')}
          </p>
          <h3 className="mt-1 font-serif text-lg font-semibold text-slate-950">
            {t('customFormTitle')}
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="push-custom-title"
              className="mb-1 block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
            >
              {t('fieldTitleLabel')} *
            </label>
            <input
              id="push-custom-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('fieldTitlePlaceholder')}
              className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="push-custom-route"
              className="mb-1 block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
            >
              {t('fieldRouteLabel')}
            </label>
            <select
              id="push-custom-route"
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-slate-900 focus:outline-none"
            >
              {DESTINATION_ROUTES.map((item) => (
                <option key={item.value} value={item.value}>
                  {t(item.labelKey)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="push-custom-body"
            className="mb-1 block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase"
          >
            {t('fieldBodyLabel')} *
          </label>
          <textarea
            id="push-custom-body"
            rows={3}
            required
            maxLength={500}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t('fieldBodyPlaceholder')}
            className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-950 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">{t('customFormHint')}</p>
          <button
            type="submit"
            disabled={isBusy}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isSendingCustom ? t('sending') : t('sendCustomButton')}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}

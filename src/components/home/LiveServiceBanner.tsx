'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, Phone, Video } from 'lucide-react';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import {
  DEFAULT_LIVE_MEETING_ID,
  DEFAULT_LIVE_MEETING_URL,
  DEFAULT_LIVE_PHONE_NUMBER,
  resolveLiveServiceState,
  type LiveServiceResolvedState,
} from '@/lib/liveService';
import type { SiteSettingsLiveService } from '@/sanity/lib/types';

interface LiveServiceBannerProps {
  liveService?: SiteSettingsLiveService | null;
  initialResolved: LiveServiceResolvedState;
}

const STATUS_POLL_INTERVAL_MS = 30_000;

function buildStandardTelHref(phoneNumber: string): string | null {
  const trimmedPhone = phoneNumber.trim();
  if (!trimmedPhone) return null;

  const cleanPhone = trimmedPhone.replace(/(?!^\+)[^\d]/g, '');
  if (!cleanPhone) return null;

  return `tel:${cleanPhone}`;
}

export function LiveServiceBanner({
  liveService,
  initialResolved,
}: LiveServiceBannerProps) {
  const locale = useLocale();
  const t = useTranslations('home.liveService');
  const [resolved, setResolved] =
    useState<LiveServiceResolvedState>(initialResolved);

  // Sync with fresh server prop after router.refresh() or navigation
  const [prevSignature, setPrevSignature] = useState(
    `${initialResolved.activeId ?? ''}|${initialResolved.source}|${initialResolved.expiresAtMs ?? ''}`,
  );
  const nextSignature = `${initialResolved.activeId ?? ''}|${initialResolved.source}|${initialResolved.expiresAtMs ?? ''}`;
  if (nextSignature !== prevSignature) {
    setPrevSignature(nextSignature);
    setResolved(initialResolved);
  }

  useEffect(() => {
    const syncState = () => {
      setResolved(resolveLiveServiceState(liveService, Date.now()));
    };

    const intervalId = window.setInterval(syncState, STATUS_POLL_INTERVAL_MS);

    let expiryTimeoutId: number | null = null;
    if (resolved.expiresAtMs !== null) {
      const remainingMs = resolved.expiresAtMs - Date.now();
      if (remainingMs > 0) {
        expiryTimeoutId = window.setTimeout(
          syncState,
          Math.min(remainingMs + 250, 2_147_483_647),
        );
      }
    }

    return () => {
      window.clearInterval(intervalId);
      if (expiryTimeoutId !== null) {
        window.clearTimeout(expiryTimeoutId);
      }
    };
  }, [liveService, resolved.expiresAtMs]);

  if (!resolved.activeId) {
    return null;
  }

  const title =
    (locale === 'en'
      ? resolved.activeTitleEn || resolved.activeTitleFr
      : resolved.activeTitleFr || resolved.activeTitleEn) ||
    t('presets.fasting');
  const meetingUrl =
    liveService?.meetingUrl?.trim() || DEFAULT_LIVE_MEETING_URL;
  const meetingId = liveService?.meetingId?.trim() || DEFAULT_LIVE_MEETING_ID;
  const phoneNumber =
    liveService?.phoneNumber?.trim() || DEFAULT_LIVE_PHONE_NUMBER;
  const telHref = buildStandardTelHref(phoneNumber);

  return (
    <section
      aria-label={t('ariaLabel')}
      className="border-b border-white/15 bg-[#14122E] text-white print:hidden"
    >
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          {/* Editorial Live Indicator & Service Title */}
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span
                className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-red-500"
                aria-hidden="true"
              />
              <p className="text-[11px] font-medium tracking-[0.22em] text-amber-300 uppercase">
                {t('eyebrow')}
              </p>
            </div>

            <h2 className="mt-1.5 font-serif text-xl leading-snug font-semibold tracking-tight text-white sm:text-2xl">
              {title}
            </h2>
          </div>

          {/* 2 Editorial Action Buttons + Discreet Dial-In Code */}
          <div className="flex shrink-0 flex-col gap-2 lg:items-end">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <a
                href={meetingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-[42px] items-center justify-center gap-2 rounded-sm border border-white bg-white px-5 py-2.5 text-sm font-medium tracking-wide whitespace-nowrap text-[#14122E] transition-colors duration-200 hover:bg-stone-100"
              >
                <Video className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('joinVideoCta')}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>

              {telHref && (
                <a
                  href={telHref}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-sm border border-white/35 bg-transparent px-5 py-2.5 text-sm font-medium tracking-wide whitespace-nowrap text-white transition-colors duration-200 hover:border-amber-300 hover:bg-white/10"
                >
                  <Phone
                    className="h-4 w-4 shrink-0 text-amber-300"
                    aria-hidden="true"
                  />
                  <span>{t('joinPhoneCta')}</span>
                </a>
              )}
            </div>

            {telHref && meetingId && (
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-300 sm:justify-start lg:justify-end">
                <span className="text-slate-400">{t('accessCodeLabel')}</span>
                <span className="font-mono font-semibold text-white">
                  {meetingId} #
                </span>
                <CopyValueButton
                  value={meetingId}
                  variant="dark"
                  showCopiedLabel
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

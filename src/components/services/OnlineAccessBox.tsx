'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Copy, ExternalLink, Phone, Video } from 'lucide-react';
import { GoToLogo } from '@/components/services/GoToLogo';
import type { OnlinePlatform } from '@/sanity/lib/types';

interface OnlineAccessBoxProps {
  onlinePlatform?: OnlinePlatform | string | null;
  meetingUrl?: string | null;
  meetingId?: string | null;
  accessCode?: string | null;
  dialInPhone?: string | null;
  iosAppUrl?: string | null;
  androidAppUrl?: string | null;
  variant?: 'light' | 'dark';
  compact?: boolean;
}

const DEFAULT_APP_LINKS: Record<
  'gotomeeting' | 'zoom',
  { ios: string; android: string }
> = {
  gotomeeting: {
    ios: 'https://apps.apple.com/app/goto/id1239774423',
    android:
      'https://play.google.com/store/apps/details?id=com.gotomeeting',
  },
  zoom: {
    ios: 'https://apps.apple.com/app/zoom-one-platform-to-connect/id546505307',
    android:
      'https://play.google.com/store/apps/details?id=us.zoom.videomeetings',
  },
};

const PLATFORM_NAMES: Record<string, string> = {
  gotomeeting: 'GoToMeeting',
  zoom: 'Zoom',
  meet: 'Google Meet',
};

function AppleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.08-.52 2.72-1.3" />
    </svg>
  );
}

function GooglePlayIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M3.609 1.814 13.792 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.334V3.148c0-.517.224-.993.609-1.334Zm11.304 11.304 2.852 2.852-11.27 6.453 8.418-9.305Zm3.822-2.189 2.212 1.267c.734.42.734 1.188 0 1.608l-2.212 1.267-3.098-3.071 3.098-3.071ZM6.495 1.577l11.27 6.453-2.852 2.852L6.495 1.577Z" />
    </svg>
  );
}

type CopyField = 'id' | 'code' | 'phone';

export function OnlineAccessBox({
  onlinePlatform,
  meetingUrl,
  meetingId,
  accessCode,
  dialInPhone,
  iosAppUrl,
  androidAppUrl,
  variant = 'light',
  compact = false,
}: OnlineAccessBoxProps) {
  const t = useTranslations('services');
  const [copiedField, setCopiedField] = useState<CopyField | null>(null);

  const cleanUrl = meetingUrl?.trim() || null;
  const cleanId = meetingId?.trim() || null;
  const cleanCode = accessCode?.trim() || null;
  const cleanPhone = dialInPhone?.trim() || null;

  const platformDefaults =
    onlinePlatform === 'gotomeeting' || onlinePlatform === 'zoom'
      ? DEFAULT_APP_LINKS[onlinePlatform]
      : null;

  const resolvedIosUrl = iosAppUrl?.trim() || platformDefaults?.ios || null;
  const resolvedAndroidUrl =
    androidAppUrl?.trim() || platformDefaults?.android || null;

  const hasCredentials = Boolean(cleanId || cleanCode || cleanPhone);
  const hasAppLinks = Boolean(resolvedIosUrl || resolvedAndroidUrl);

  if (!cleanUrl && !hasCredentials && !hasAppLinks) {
    return null;
  }

  const platformLabel = onlinePlatform
    ? PLATFORM_NAMES[onlinePlatform] ?? null
    : null;
  const joinLabel = platformLabel
    ? t('joinOnPlatform', { platform: platformLabel })
    : t('joinOnline');

  const telHref = cleanPhone
    ? `tel:${cleanPhone.replace(/[^\d+]/g, '')}`
    : null;

  async function handleCopy(field: CopyField, value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopiedField(field);
    window.setTimeout(() => {
      setCopiedField((current) => (current === field ? null : current));
    }, 2000);
  }

  const isDark = variant === 'dark';
  const showGoToLogo =
    !onlinePlatform || onlinePlatform === 'gotomeeting';

  /* Condensed horizontal mode for modern list rows */
  if (compact) {
    const chipClass = isDark
      ? 'inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white transition hover:bg-white/20'
      : 'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-800 transition hover:border-indigo-200 hover:bg-indigo-50/40';

    const appPillClass = isDark
      ? 'inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20'
      : 'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-900 hover:text-white';

    return (
      <div className="flex flex-col items-start gap-2.5 lg:items-end">
        {showGoToLogo && (
          <GoToLogo variant={isDark ? 'dark' : 'light'} size="sm" />
        )}

        {/* Inline copyable credentials chips */}
        {hasCredentials && (
          <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
            {cleanId && (
              <button
                type="button"
                onClick={() => handleCopy('id', cleanId)}
                title={`${t('meetingIdLabel')} — ${t('copyValue')}`}
                className={chipClass}
              >
                <span
                  className={
                    isDark
                      ? 'text-[10px] font-bold tracking-wider text-indigo-200 uppercase'
                      : 'text-[10px] font-bold tracking-wider text-slate-500 uppercase'
                  }
                >
                  ID
                </span>
                <span className="font-mono font-bold">{cleanId}</span>
                {copiedField === 'id' ? (
                  <Check
                    className="h-3.5 w-3.5 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy
                    className={
                      isDark
                        ? 'h-3 w-3 text-indigo-200'
                        : 'h-3 w-3 text-slate-400'
                    }
                    aria-hidden="true"
                  />
                )}
              </button>
            )}

            {cleanCode && (
              <button
                type="button"
                onClick={() => handleCopy('code', cleanCode)}
                title={`${t('accessCodeLabel')} — ${t('copyValue')}`}
                className={chipClass}
              >
                <span
                  className={
                    isDark
                      ? 'text-[10px] font-bold tracking-wider text-indigo-200 uppercase'
                      : 'text-[10px] font-bold tracking-wider text-slate-500 uppercase'
                  }
                >
                  Code
                </span>
                <span className="font-mono font-bold">{cleanCode}</span>
                {copiedField === 'code' ? (
                  <Check
                    className="h-3.5 w-3.5 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy
                    className={
                      isDark
                        ? 'h-3 w-3 text-indigo-200'
                        : 'h-3 w-3 text-slate-400'
                    }
                    aria-hidden="true"
                  />
                )}
              </button>
            )}

            {cleanPhone && (
              <div className={chipClass}>
                <Phone
                  className={
                    isDark
                      ? 'h-3 w-3 text-amber-300'
                      : 'h-3 w-3 text-[#312E81]'
                  }
                  aria-hidden="true"
                />
                {telHref ? (
                  <a
                    href={telHref}
                    className="font-mono font-bold underline-offset-2 hover:underline"
                  >
                    {cleanPhone}
                  </a>
                ) : (
                  <span className="font-mono font-bold">{cleanPhone}</span>
                )}
                <button
                  type="button"
                  onClick={() => handleCopy('phone', cleanPhone)}
                  aria-label={`${t('copyValue')} ${cleanPhone}`}
                  className="ml-0.5 inline-flex items-center"
                >
                  {copiedField === 'phone' ? (
                    <Check
                      className="h-3.5 w-3.5 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy
                      className={
                        isDark
                          ? 'h-3 w-3 text-indigo-200'
                          : 'h-3 w-3 text-slate-400'
                      }
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Single-line Join CTA + compact App Store / Google Play buttons */}
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          {cleanUrl && (
            <a
              href={cleanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={
                isDark
                  ? 'inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#312E81] shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-50'
                  : 'inline-flex items-center gap-2 rounded-full bg-[#312E81] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#3730A3]'
              }
            >
              <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{joinLabel}</span>
              <ExternalLink
                className="h-3 w-3 shrink-0 opacity-80"
                aria-hidden="true"
              />
            </a>
          )}

          {resolvedIosUrl && (
            <a
              href={resolvedIosUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={t('appStore')}
              className={appPillClass}
            >
              <AppleIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{t('appStore')}</span>
            </a>
          )}

          {resolvedAndroidUrl && (
            <a
              href={resolvedAndroidUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={t('googlePlay')}
              className={appPillClass}
            >
              <GooglePlayIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{t('googlePlay')}</span>
            </a>
          )}
        </div>
      </div>
    );
  }

  const copyBtnClass = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
      active
        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
        : isDark
          ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:text-[#312E81]'
    }`;

  return (
    <div
      className={`mt-5 space-y-3.5 rounded-2xl border p-4 ${
        isDark
          ? 'border-white/15 bg-white/10 backdrop-blur-md'
          : 'border-slate-200/80 bg-slate-50'
      }`}
    >
      {showGoToLogo && (
        <div className="flex items-center justify-between">
          <GoToLogo variant={isDark ? 'dark' : 'light'} size="md" />
        </div>
      )}

      {hasCredentials && (
        <div
          className={`grid grid-cols-1 gap-2.5 ${
            cleanId && cleanCode ? 'sm:grid-cols-2' : ''
          }`}
        >
          {cleanId && (
            <div
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                isDark
                  ? 'border-white/15 bg-white/8'
                  : 'border-slate-200/80 bg-white'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-[10px] font-bold tracking-wider uppercase ${
                    isDark ? 'text-indigo-200' : 'text-slate-500'
                  }`}
                >
                  {t('meetingIdLabel')}
                </p>
                <p
                  className={`truncate font-mono text-sm font-bold ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {cleanId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('id', cleanId)}
                className={copyBtnClass(copiedField === 'id')}
              >
                {copiedField === 'id' ? (
                  <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                <span>
                  {copiedField === 'id' ? t('copiedValue') : t('copyValue')}
                </span>
              </button>
            </div>
          )}

          {cleanCode && (
            <div
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                isDark
                  ? 'border-white/15 bg-white/8'
                  : 'border-slate-200/80 bg-white'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-[10px] font-bold tracking-wider uppercase ${
                    isDark ? 'text-indigo-200' : 'text-slate-500'
                  }`}
                >
                  {t('accessCodeLabel')}
                </p>
                <p
                  className={`truncate font-mono text-sm font-bold ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {cleanCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('code', cleanCode)}
                className={copyBtnClass(copiedField === 'code')}
              >
                {copiedField === 'code' ? (
                  <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                <span>
                  {copiedField === 'code' ? t('copiedValue') : t('copyValue')}
                </span>
              </button>
            </div>
          )}

          {cleanPhone && (
            <div
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 sm:col-span-2 ${
                isDark
                  ? 'border-white/15 bg-white/8'
                  : 'border-slate-200/80 bg-white'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-[10px] font-bold tracking-wider uppercase ${
                    isDark ? 'text-indigo-200' : 'text-slate-500'
                  }`}
                >
                  {t('dialInLabel')}
                </p>
                {telHref ? (
                  <a
                    href={telHref}
                    className={`inline-flex max-w-full items-center gap-1.5 truncate font-mono text-sm font-bold underline-offset-4 hover:underline ${
                      isDark ? 'text-white' : 'text-[#312E81]'
                    }`}
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{cleanPhone}</span>
                  </a>
                ) : (
                  <p
                    className={`truncate font-mono text-sm font-bold ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {cleanPhone}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopy('phone', cleanPhone)}
                className={copyBtnClass(copiedField === 'phone')}
              >
                {copiedField === 'phone' ? (
                  <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                <span>
                  {copiedField === 'phone' ? t('copiedValue') : t('copyValue')}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {cleanUrl && (
        <a
          href={cleanUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={
            isDark
              ? 'btn-brand-hero-glass group/btn w-full'
              : 'btn-brand-primary group/btn w-full'
          }
        >
          <Video
            className={`h-4 w-4 shrink-0 ${isDark ? 'text-amber-300' : ''}`}
            aria-hidden="true"
          />
          <span>{joinLabel}</span>
          <ExternalLink
            className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover/btn:translate-x-0.5"
            aria-hidden="true"
          />
        </a>
      )}

      {hasAppLinks && (
        <div
          className={`space-y-2 ${
            hasCredentials || cleanUrl
              ? isDark
                ? 'border-t border-white/15 pt-3'
                : 'border-t border-slate-200/80 pt-3'
              : ''
          }`}
        >
          <p
            className={`text-xs font-medium ${
              isDark ? 'text-indigo-100/80' : 'text-slate-500'
            }`}
          >
            {t('noAppYet')}
          </p>
          <div className="flex flex-wrap gap-2">
            {resolvedIosUrl && (
              <a
                href={resolvedIosUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition hover:-translate-y-0.5 ${
                  isDark
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                    : 'border-slate-200 bg-white text-slate-800 shadow-2xs hover:border-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <AppleIcon className="h-4 w-4 shrink-0" />
                <span>{t('appStore')}</span>
              </a>
            )}
            {resolvedAndroidUrl && (
              <a
                href={resolvedAndroidUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition hover:-translate-y-0.5 ${
                  isDark
                    ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                    : 'border-slate-200 bg-white text-slate-800 shadow-2xs hover:border-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <GooglePlayIcon className="h-4 w-4 shrink-0" />
                <span>{t('googlePlay')}</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

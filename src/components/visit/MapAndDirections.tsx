'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  ArrowRight,
  Baby,
  Car,
  Check,
  Clock,
  Info,
  MapPin,
  Navigation,
  Share2,
} from 'lucide-react';
import type { VisitServiceTime } from '@/sanity/lib/types';

interface MapAndDirectionsProps {
  venueName?: string | null;
  address: string;
  accessNote?: string | null;
  serviceTimes: VisitServiceTime[];
  mapsUrl: string;
  embedUrl: string;
}

export function MapAndDirections({
  venueName,
  address,
  accessNote,
  serviceTimes,
  mapsUrl,
  embedUrl,
}: MapAndDirectionsProps) {
  const t = useTranslations('visit');
  const [copied, setCopied] = useState(false);

  async function copyAddressFallback(shareText: string) {
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 2600);
  }

  async function handleShareAddress() {
    const title = venueName || t('defaultVenueName');
    const textLines = [venueName, address].filter(Boolean).join('\n');
    const fullCopyText = `${textLines}\n${mapsUrl}`;

    const canNativeShare =
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (canNativeShare) {
      try {
        await navigator.share({
          title,
          text: textLines,
          url: mapsUrl,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }
    }

    await copyAddressFallback(fullCopyText);
  }

  return (
    <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
      <div className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-7 lg:col-span-5">
        <div className="space-y-5">
          <div className="flex items-start gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#312E81] ring-1 ring-indigo-100">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                {t('addressLabel')}
              </p>
              {venueName && (
                <p className="mt-1 break-words text-base font-bold text-slate-900">
                  {venueName}
                </p>
              )}
              <p className="mt-0.5 break-words text-sm leading-relaxed text-slate-700">
                {address}
              </p>
            </div>
          </div>

          {serviceTimes.length > 0 && (
            <div className="flex items-start gap-3.5 border-t border-slate-100 pt-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-[#D97706] ring-1 ring-amber-200/70">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold tracking-[0.16em] text-slate-500 uppercase">
                  {t('scheduleLabel')}
                </p>
                <ul className="mt-2 space-y-2">
                  {serviceTimes.map((slot, index) => (
                    <li
                      key={slot._key || `${slot.day}-${slot.time}-${index}`}
                      className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm"
                    >
                      <span className="font-semibold text-slate-900">
                        {slot.label}
                      </span>
                      <span className="text-slate-600">
                        {[slot.day, slot.time].filter(Boolean).join(' • ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Practical highlights: Parking & Children's Service 2-13 */}
          <div className="grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-5">
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5">
              <Baby
                className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">
                  {t('kidsCardTitle')}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                  {t('kidsCardNote')}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5">
              <Car
                className="mt-0.5 h-4 w-4 shrink-0 text-[#312E81]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">
                  {t('parkingCardTitle')}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {t('parkingCardNote')}
                </p>
              </div>
            </div>
          </div>

          {accessNote && (
            <div className="rounded-2xl border border-indigo-100/80 bg-indigo-50/40 p-4">
              <div className="flex items-start gap-2.5">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#312E81]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-[0.14em] text-[#312E81] uppercase">
                    {t('accessNoteLabel')}
                  </p>
                  <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">
                    {accessNote}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-brand-primary group flex-1 px-5"
          >
            <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('openInMaps')}</span>
            <ArrowRight
              className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </a>

          <button
            type="button"
            onClick={handleShareAddress}
            className={
              copied
                ? 'inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-semibold text-emerald-800 shadow-xs transition-all duration-200'
                : 'btn-brand-secondary flex-1 px-5'
            }
          >
            {copied ? (
              <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <Share2 className="h-4 w-4 shrink-0 text-[#312E81]" aria-hidden="true" />
            )}
            <span>{copied ? t('addressCopied') : t('shareAddress')}</span>
          </button>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="h-[320px] w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-100 shadow-xs sm:h-[380px] lg:h-full lg:min-h-[420px]">
          <iframe
            src={embedUrl}
            title={t('mapIframeTitle', { address })}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}

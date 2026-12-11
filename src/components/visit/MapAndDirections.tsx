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
  Mail,
  MapPin,
  Navigation,
  Phone,
  Share2,
} from 'lucide-react';
import type { VisitServiceTime } from '@/sanity/lib/types';

interface MapAndDirectionsProps {
  venueName?: string | null;
  address: string;
  accessNote?: string | null;
  parkingNote?: string | null;
  kidsInfoLabel?: string | null;
  kidsInfoDescription?: string | null;
  phone?: string | null;
  email?: string | null;
  serviceTimes: VisitServiceTime[];
  mapsUrl: string;
  embedUrl: string;
}

export function MapAndDirections({
  venueName,
  address,
  accessNote,
  parkingNote,
  kidsInfoLabel,
  kidsInfoDescription,
  phone,
  email,
  serviceTimes,
  mapsUrl,
  embedUrl,
}: MapAndDirectionsProps) {
  const t = useTranslations('visit');
  const [copied, setCopied] = useState(false);

  const cleanPhone = phone?.trim() || null;
  const telHref = cleanPhone
    ? `tel:${cleanPhone.replace(/[^\d+]/g, '')}`
    : null;
  const cleanEmail = email?.trim() || null;
  const resolvedParkingNote =
    parkingNote?.trim() || t('parkingInfoDescription');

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
    <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
      {/* Left: Open Editorial Practical Info */}
      <div className="flex flex-col justify-between lg:col-span-5">
        <div className="divide-y divide-stone-200 border-t border-stone-200">
          {/* Address */}
          <div className="flex items-start gap-4 py-5">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                {t('addressLabel')}
              </p>
              {venueName && (
                <p className="mt-1.5 font-serif text-base font-semibold tracking-tight break-words text-slate-950">
                  {venueName}
                </p>
              )}
              <p className="mt-1 text-sm leading-relaxed break-words text-slate-600 sm:text-[15px]">
                {address}
              </p>
            </div>
          </div>

          {/* Service Times */}
          {serviceTimes.length > 0 && (
            <div className="flex items-start gap-4 py-5">
              <Clock
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                  {t('scheduleLabel')}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {serviceTimes.map((slot, index) => (
                    <li
                      key={slot._key || `${slot.day}-${slot.time}-${index}`}
                      className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm sm:text-[15px]"
                    >
                      <span className="font-medium text-slate-900">
                        {slot.label}
                      </span>
                      <span className="text-slate-600">
                        {[slot.day, slot.time].filter(Boolean).join(' · ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Free Parking */}
          <div className="flex items-start gap-4 py-5">
            <Car
              className="mt-0.5 h-4 w-4 shrink-0 text-[#1E1B4B]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
                {t('parkingInfoLabel')}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                {resolvedParkingNote}
              </p>
            </div>
          </div>

          {/* Children's Church (Ages 2 to 13) */}
          {(kidsInfoLabel || kidsInfoDescription) && (
            <div className="flex items-start gap-4 py-5">
              <Baby
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="min-w-0">
                {kidsInfoLabel && (
                  <p className="text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
                    {kidsInfoLabel}
                  </p>
                )}
                {kidsInfoDescription && (
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                    {kidsInfoDescription}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Direct Contact */}
          {(cleanPhone || cleanEmail) && (
            <div className="flex items-start gap-4 py-5">
              <Phone
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1E1B4B]"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1.5">
                <p className="text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
                  Contact
                </p>
                <div className="flex flex-col gap-1 text-sm sm:text-[15px]">
                  {cleanPhone &&
                    (telHref ? (
                      <a
                        href={telHref}
                        className="inline-flex items-center gap-2 font-medium text-slate-900 underline-offset-4 transition hover:text-[#1E1B4B] hover:underline"
                      >
                        <span>{cleanPhone}</span>
                      </a>
                    ) : (
                      <span className="font-medium text-slate-900">
                        {cleanPhone}
                      </span>
                    ))}
                  {cleanEmail && (
                    <a
                      href={`mailto:${cleanEmail}`}
                      className="inline-flex items-center gap-2 text-slate-600 underline-offset-4 transition hover:text-[#1E1B4B] hover:underline"
                    >
                      <Mail
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      <span>{cleanEmail}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Access & Entrance Note */}
          {accessNote && (
            <div className="flex items-start gap-4 py-5">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1E1B4B]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
                  {t('accessNoteLabel')}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-line text-slate-600 sm:text-[15px]">
                  {accessNote}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Crisp Architectural Actions */}
        <div className="mt-4 flex flex-col gap-3 border-t border-stone-200 pt-6 sm:flex-row">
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
                ? 'inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-sm border border-emerald-300 bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-800 transition-colors'
                : 'btn-brand-secondary flex-1 cursor-pointer px-5'
            }
          >
            {copied ? (
              <Check
                className="h-4 w-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
            ) : (
              <Share2
                className="h-4 w-4 shrink-0 text-[#1E1B4B]"
                aria-hidden="true"
              />
            )}
            <span>{copied ? t('addressCopied') : t('shareAddress')}</span>
          </button>
        </div>
      </div>

      {/* Right: Interactive Google Map */}
      <div className="lg:col-span-7">
        <div className="h-[340px] w-full overflow-hidden rounded-sm border border-stone-200 bg-stone-100 sm:h-[400px] lg:h-full lg:min-h-[460px]">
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

'use client';

import { type ReactNode, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import {
  ArrowRight,
  CalendarPlus,
  Clock,
  MapPin,
  Navigation,
} from 'lucide-react';
import { HeroSlider, type HeroSlideItem } from '@/components/home/HeroSlider';
import { Link } from '@/i18n/navigation';
import {
  buildSpecialEventIcs,
  isSpecialEventExpired,
  parseEventTimestampMs,
  partitionActiveSpecialEvents,
  type ResolvedSpecialEvent,
} from '@/lib/specialEvents';

interface SpecialEventsShowcaseProps {
  events: ResolvedSpecialEvent[];
  location: string;
  nowMsOverride?: number | null;
}

interface HomeHeroAndEventsProps {
  heroSlides: HeroSlideItem[];
  specialEvents: ResolvedSpecialEvent[];
  location: string;
  welcomeBar: ReactNode;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCountdownParts(
  startDateTime: string | null,
  nowMs: number | null,
): CountdownParts | null {
  if (!startDateTime || nowMs === null) return null;
  const startMs = parseEventTimestampMs(startDateTime);
  if (startMs === null || startMs <= nowMs) return null;

  const remainingSec = Math.floor((startMs - nowMs) / 1000);
  const days = Math.floor(remainingSec / 86400);
  const hours = Math.floor((remainingSec % 86400) / 3600);
  const minutes = Math.floor((remainingSec % 3600) / 60);
  const seconds = remainingSec % 60;
  return { days, hours, minutes, seconds };
}

function isGifImage(url: string, isGifFlag?: boolean): boolean {
  return Boolean(isGifFlag) || /\.gif(?:[?#]|$)/i.test(url);
}

function buildGoogleMapsDirectionsUrl(location: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`;
}

function downloadEventIcs(event: ResolvedSpecialEvent, location: string): void {
  const icsContent = buildSpecialEventIcs(event, location);
  if (!icsContent) return;

  const blob = new Blob([icsContent], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  const safeSlug =
    event.title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'evenement-edpd';
  anchor.download = `${safeSlug}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function EventCountdownStrip({
  parts,
  isDarkSurface,
  labels,
  compact = false,
}: {
  parts: CountdownParts;
  isDarkSurface: boolean;
  labels: {
    startsIn: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
  compact?: boolean;
}) {
  const units = [
    { value: String(parts.days).padStart(2, '0'), label: labels.days },
    { value: String(parts.hours).padStart(2, '0'), label: labels.hours },
    { value: String(parts.minutes).padStart(2, '0'), label: labels.minutes },
    { value: String(parts.seconds).padStart(2, '0'), label: labels.seconds },
  ];

  return (
    <div className="space-y-1.5">
      <p
        className={`flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase ${
          isDarkSurface ? 'text-amber-300/95' : 'text-amber-800'
        }`}
      >
        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{labels.startsIn}</span>
      </p>
      <div
        className={`grid grid-cols-4 overflow-hidden rounded-sm border divide-x ${
          compact ? 'max-w-md' : 'max-w-sm'
        } ${
          isDarkSurface
            ? 'border-white/20 bg-slate-950/45 divide-white/15 backdrop-blur-xs'
            : 'border-stone-300 bg-white divide-stone-200'
        }`}
      >
        {units.map((unit) => (
          <div key={unit.label} className="px-2.5 py-2 text-center">
            <p
              className={`font-serif text-lg font-bold tabular-nums leading-none sm:text-xl ${
                isDarkSurface ? 'text-amber-200' : 'text-slate-950'
              }`}
            >
              {unit.value}
            </p>
            <p
              className={`mt-1 text-[10px] font-medium tracking-[0.14em] uppercase ${
                isDarkSurface ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {unit.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function EventActionButtons({
  event,
  location,
  isDarkSurface,
  addToCalendarLabel,
}: {
  event: ResolvedSpecialEvent;
  location: string;
  isDarkSurface: boolean;
  addToCalendarLabel: string;
}) {
  const canDownloadIcs = Boolean(parseEventTimestampMs(event.startDateTime));
  const hasCta = Boolean(event.ctaHref && event.ctaLabel);
  const isInternalCta = Boolean(event.ctaHref?.startsWith('/'));

  if (!hasCta && !canDownloadIcs) return null;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {hasCta &&
        event.ctaHref &&
        event.ctaLabel &&
        (isInternalCta ? (
          <Link
            href={event.ctaHref}
            className={`group inline-flex items-center justify-center gap-2 rounded-sm border px-5 py-2.5 text-xs font-semibold tracking-wide uppercase transition ${
              isDarkSurface
                ? 'border-amber-300 bg-amber-300 text-[#14122E] hover:bg-amber-200'
                : 'border-slate-950 bg-slate-950 text-white hover:bg-slate-800'
            }`}
          >
            <span>{event.ctaLabel}</span>
            <ArrowRight
              className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        ) : (
          <a
            href={event.ctaHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`group inline-flex items-center justify-center gap-2 rounded-sm border px-5 py-2.5 text-xs font-semibold tracking-wide uppercase transition ${
              isDarkSurface
                ? 'border-amber-300 bg-amber-300 text-[#14122E] hover:bg-amber-200'
                : 'border-slate-950 bg-slate-950 text-white hover:bg-slate-800'
            }`}
          >
            <span>{event.ctaLabel}</span>
            <ArrowRight
              className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>
        ))}

      {canDownloadIcs && (
        <button
          type="button"
          onClick={() => downloadEventIcs(event, location)}
          className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border px-4 py-2.5 text-xs font-medium tracking-wide transition ${
            isDarkSurface
              ? 'border-white/30 bg-white/10 text-white hover:border-amber-300 hover:text-amber-200'
              : 'border-stone-300 bg-white text-slate-800 hover:border-slate-950 hover:text-slate-950'
          }`}
        >
          <CalendarPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{addToCalendarLabel}</span>
        </button>
      )}
    </div>
  );
}

/**
 * Full-width editorial Hero Banner temporarily replacing HeroSlider until expiresAt.
 */
function SpecialEventHeroBanner({
  event,
  location,
  nowMs,
}: {
  event: ResolvedSpecialEvent;
  location: string;
  nowMs: number | null;
}) {
  const t = useTranslations('home.specialEvents');
  const isNocturnal = event.theme === 'nocturnal';
  const hasBackgroundPhoto = Boolean(event.imageUrl);
  const isDarkSurface = isNocturnal || hasBackgroundPhoto;
  const countdown = computeCountdownParts(event.startDateTime, nowMs);

  return (
    <section
      aria-label={event.title}
      className={`relative overflow-hidden ${
        isNocturnal
          ? 'bg-[#14122E] text-white'
          : hasBackgroundPhoto
            ? 'bg-slate-950 text-white'
            : 'border-b border-stone-200 bg-[#FAF8F5] text-slate-950'
      }`}
    >
      {/* Optional Full-Bleed Background Image (ambient Ken Burns / GIF) with Editorial Scrim */}
      {event.imageUrl && (() => {
        const isGif = isGifImage(event.imageUrl, event.imageIsGif);
        return (
          <>
            <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
              <Image
                src={event.imageUrl}
                alt={event.title}
                fill
                priority
                unoptimized={isGif}
                sizes="100vw"
                className={`object-cover ${
                  isGif ? '' : 'animate-ken-burns-ambient'
                }`}
                style={{ objectPosition: event.imageObjectPosition }}
              />
            </div>
            <div
              aria-hidden="true"
              className={
                isNocturnal
                  ? 'absolute inset-0 bg-gradient-to-r from-[#14122E]/95 via-[#14122E]/80 to-[#14122E]/50'
                  : 'absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/45'
              }
            />
          </>
        );
      })()}

      {/* Subtle Architectural Gold Top Rule */}
      <div
        aria-hidden="true"
        className={`relative z-10 h-0.5 w-full ${
          isDarkSurface ? 'bg-amber-300/70' : 'bg-amber-700/80'
        }`}
      />

      <div className="relative z-10 mx-auto flex min-h-[460px] max-w-6xl flex-col justify-center px-4 py-14 sm:min-h-[520px] sm:px-6 sm:py-20 lg:min-h-[560px]">
        <div className="max-w-3xl space-y-5">
          {event.badge && (
            <div className="flex items-center gap-3">
              <span
                className={`h-px w-8 shrink-0 ${
                  isDarkSurface ? 'bg-amber-300/80' : 'bg-amber-700/80'
                }`}
                aria-hidden="true"
              />
              <p
                className={`text-[11px] font-semibold tracking-[0.22em] uppercase ${
                  isDarkSurface ? 'text-amber-300' : 'text-amber-800'
                }`}
              >
                {event.badge}
              </p>
            </div>
          )}

          <h1
            className={`font-serif text-3xl leading-[1.08] font-semibold tracking-tight sm:text-5xl lg:text-[54px] ${
              isDarkSurface ? 'text-white' : 'text-slate-950'
            }`}
          >
            {event.title}
          </h1>

          {event.description && (
            <p
              className={`max-w-2xl text-base leading-relaxed sm:text-lg ${
                isDarkSurface ? 'text-slate-200/95' : 'text-slate-700'
              }`}
            >
              {event.description}
            </p>
          )}

          {event.location && (
            <div
              className={`max-w-2xl rounded-sm border px-4 py-3 ${
                isDarkSurface
                  ? 'border-amber-300/35 bg-white/8 text-white backdrop-blur-xs'
                  : 'border-amber-700/30 bg-white text-slate-950'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5 min-w-0">
                  <MapPin
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isDarkSurface ? 'text-amber-300' : 'text-amber-800'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p
                      className={`text-[10px] font-semibold tracking-[0.18em] uppercase ${
                        isDarkSurface ? 'text-amber-300' : 'text-amber-800'
                      }`}
                    >
                      {t('locationLabel')}
                    </p>
                    <p
                      className={`text-sm font-semibold leading-snug sm:text-[15px] ${
                        isDarkSurface ? 'text-white' : 'text-slate-950'
                      }`}
                    >
                      {event.location}
                    </p>
                  </div>
                </div>

                <a
                  href={buildGoogleMapsDirectionsUrl(event.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-sm border px-3 py-1.5 text-xs font-semibold tracking-wide transition sm:self-center ${
                    isDarkSurface
                      ? 'border-amber-300/60 bg-amber-300/15 text-amber-200 hover:border-amber-300 hover:bg-amber-300 hover:text-[#14122E]'
                      : 'border-stone-300 bg-[#FAF8F5] text-slate-900 hover:border-slate-950 hover:bg-slate-950 hover:text-white'
                  }`}
                >
                  <Navigation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('getDirections')}</span>
                </a>
              </div>
            </div>
          )}

          {event.scripture && (
            <blockquote
              className={`max-w-2xl border-l-2 pl-4 font-serif text-sm leading-relaxed italic sm:text-base ${
                isDarkSurface
                  ? 'border-amber-300/70 text-amber-100'
                  : 'border-amber-700/70 text-slate-800'
              }`}
            >
              {event.scripture}
            </blockquote>
          )}

          <div className="pt-2 space-y-5">
            {countdown && (
              <EventCountdownStrip
                parts={countdown}
                isDarkSurface={isDarkSurface}
                compact
                labels={{
                  startsIn: t('startsIn'),
                  days: t('days'),
                  hours: t('hours'),
                  minutes: t('minutes'),
                  seconds: t('seconds'),
                }}
              />
            )}

            <EventActionButtons
              event={event}
              location={location}
              isDarkSurface={isDarkSurface}
              addToCalendarLabel={t('addToCalendar')}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Secondary editorial showcase for active non-expired events not occupying the Hero slot.
 */
export function SpecialEventsShowcase({
  events,
  location,
  nowMsOverride,
}: SpecialEventsShowcaseProps) {
  const t = useTranslations('home.specialEvents');
  const [internalNowMs, setInternalNowMs] = useState<number | null>(null);
  const useExternalTimer = nowMsOverride !== undefined;

  useEffect(() => {
    if (useExternalTimer) return;
    setInternalNowMs(Date.now());
    const interval = window.setInterval(() => {
      setInternalNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [useExternalTimer]);

  const nowMs = useExternalTimer ? nowMsOverride : internalNowMs;

  const visibleEvents = useMemo(() => {
    return events.filter((event) => {
      if (!event.isActive) return false;
      if (nowMs !== null && isSpecialEventExpired(event.expiresAt, nowMs)) {
        return false;
      }
      return true;
    });
  }, [events, nowMs]);

  if (visibleEvents.length === 0) {
    return null;
  }

  const isSingleEvent = visibleEvents.length === 1;

  return (
    <section
      aria-label={t('sectionAria')}
      className="border-b border-stone-200 bg-white py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div
          className={
            isSingleEvent
              ? 'grid grid-cols-1 gap-6'
              : 'grid grid-cols-1 gap-6 lg:grid-cols-2'
          }
        >
          {visibleEvents.map((event) => {
            const isNocturnal = event.theme === 'nocturnal';
            const countdown = computeCountdownParts(event.startDateTime, nowMs);

            return (
              <article
                key={event.id}
                className={`flex flex-col justify-between overflow-hidden rounded-sm border border-t-2 ${
                  isNocturnal
                    ? 'border-amber-300/30 border-t-amber-300 bg-[#14122E] text-white'
                    : 'border-stone-300 border-t-amber-700 bg-[#FAF8F5] text-slate-950'
                }`}
              >
                <div
                  className={
                    isSingleEvent && event.imageUrl
                      ? 'grid grid-cols-1 lg:grid-cols-12 h-full'
                      : 'flex h-full flex-col justify-between'
                  }
                >
                  {event.imageUrl && (() => {
                    const isGif = isGifImage(event.imageUrl, event.imageIsGif);
                    return (
                      <div
                        className={
                          isSingleEvent
                            ? 'relative min-h-[240px] overflow-hidden border-b border-stone-200/30 lg:col-span-5 lg:border-r lg:border-b-0'
                            : 'relative aspect-[16/9] w-full overflow-hidden border-b border-stone-200/40'
                        }
                      >
                        <Image
                          src={event.imageUrl}
                          alt={event.title}
                          fill
                          unoptimized={isGif}
                          sizes={
                            isSingleEvent
                              ? '(max-width: 1024px) 100vw, 45vw'
                              : '(max-width: 1024px) 100vw, 50vw'
                          }
                          className={`object-cover ${
                            isGif ? '' : 'animate-ken-burns-ambient'
                          }`}
                          style={{ objectPosition: event.imageObjectPosition }}
                        />
                      </div>
                    );
                  })()}

                  <div
                    className={`flex flex-1 flex-col justify-between p-6 sm:p-8 ${
                      isSingleEvent && event.imageUrl ? 'lg:col-span-7' : ''
                    }`}
                  >
                    <div className="space-y-4">
                      {event.badge && (
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`h-px w-7 shrink-0 ${
                              isNocturnal ? 'bg-amber-300/70' : 'bg-amber-700/70'
                            }`}
                            aria-hidden="true"
                          />
                          <p
                            className={`text-[11px] font-semibold tracking-[0.2em] uppercase ${
                              isNocturnal ? 'text-amber-300' : 'text-amber-800'
                            }`}
                          >
                            {event.badge}
                          </p>
                        </div>
                      )}

                      <h2
                        className={`font-serif text-2xl leading-[1.15] font-semibold tracking-tight sm:text-3xl ${
                          isNocturnal ? 'text-white' : 'text-slate-950'
                        }`}
                      >
                        {event.title}
                      </h2>

                      {event.description && (
                        <p
                          className={`text-sm leading-relaxed sm:text-[15px] ${
                            isNocturnal ? 'text-slate-200/90' : 'text-slate-700'
                          }`}
                        >
                          {event.description}
                        </p>
                      )}

                      {event.location && (
                        <div
                          className={`rounded-sm border px-3.5 py-2.5 ${
                            isNocturnal
                              ? 'border-amber-300/35 bg-white/6 text-white'
                              : 'border-amber-700/30 bg-white text-slate-950'
                          }`}
                        >
                          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <MapPin
                                className={`mt-0.5 h-4 w-4 shrink-0 ${
                                  isNocturnal
                                    ? 'text-amber-300'
                                    : 'text-amber-800'
                                }`}
                                aria-hidden="true"
                              />
                              <div className="space-y-0.5">
                                <p
                                  className={`text-[10px] font-semibold tracking-[0.18em] uppercase ${
                                    isNocturnal
                                      ? 'text-amber-300'
                                      : 'text-amber-800'
                                  }`}
                                >
                                  {t('locationLabel')}
                                </p>
                                <p
                                  className={`text-xs font-semibold leading-snug sm:text-sm ${
                                    isNocturnal
                                      ? 'text-white'
                                      : 'text-slate-950'
                                  }`}
                                >
                                  {event.location}
                                </p>
                              </div>
                            </div>

                            <a
                              href={buildGoogleMapsDirectionsUrl(event.location)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-sm border px-3 py-1.5 text-xs font-semibold tracking-wide transition sm:self-center ${
                                isNocturnal
                                  ? 'border-amber-300/60 bg-amber-300/15 text-amber-200 hover:border-amber-300 hover:bg-amber-300 hover:text-[#14122E]'
                                  : 'border-stone-300 bg-[#FAF8F5] text-slate-900 hover:border-slate-950 hover:bg-slate-950 hover:text-white'
                              }`}
                            >
                              <Navigation
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{t('getDirections')}</span>
                            </a>
                          </div>
                        </div>
                      )}

                      {event.scripture && (
                        <blockquote
                          className={`border-l-2 pl-3.5 font-serif text-sm leading-relaxed italic ${
                            isNocturnal
                              ? 'border-amber-300/60 text-amber-100/95'
                              : 'border-amber-700/60 text-slate-800'
                          }`}
                        >
                          {event.scripture}
                        </blockquote>
                      )}
                    </div>

                    <div className="mt-6 space-y-4 border-t border-current/10 pt-5">
                      {countdown && (
                        <EventCountdownStrip
                          parts={countdown}
                          isDarkSurface={isNocturnal}
                          labels={{
                            startsIn: t('startsIn'),
                            days: t('days'),
                            hours: t('hours'),
                            minutes: t('minutes'),
                            seconds: t('seconds'),
                          }}
                        />
                      )}

                      <EventActionButtons
                        event={event}
                        location={location}
                        isDarkSurface={isNocturnal}
                        addToCalendarLabel={t('addToCalendar')}
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * Coordinates the homepage Hero slot and secondary events showcase:
 * - Displays the closest active non-expired event with `replaceHeroSlider === true`
 *   in place of HeroSlider until its `expiresAt` passes.
 * - Restores HeroSlider automatically once expired or when no event replaces it.
 * - Displays remaining active non-expired events cleanly below the Welcome Bar.
 */
export function HomeHeroAndEvents({
  heroSlides,
  specialEvents,
  location,
  welcomeBar,
}: HomeHeroAndEventsProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const { heroEvent, secondaryEvents } = useMemo(
    () => partitionActiveSpecialEvents(specialEvents, nowMs),
    [specialEvents, nowMs],
  );

  return (
    <>
      {heroEvent ? (
        <SpecialEventHeroBanner
          event={heroEvent}
          location={location}
          nowMs={nowMs}
        />
      ) : (
        <HeroSlider slides={heroSlides} />
      )}

      {welcomeBar}

      {secondaryEvents.length > 0 && (
        <SpecialEventsShowcase
          events={secondaryEvents}
          location={location}
          nowMsOverride={nowMs}
        />
      )}
    </>
  );
}

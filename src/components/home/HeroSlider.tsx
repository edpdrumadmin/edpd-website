'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import {
  ArrowRight,
  Baby,
  Car,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Music2,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';

export interface HeroSlideItem {
  id: string;
  badge: string;
  title: string;
  subtitle?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  imageUrl?: string | null;
  isGif?: boolean;
  objectPosition?: string;
  fallbackGradient?: string;
}

interface HeroSliderProps {
  slides: HeroSlideItem[];
}

const AUTOPLAY_INTERVAL_MS = 6000;
const SWIPE_THRESHOLD_PX = 45;

const DEFAULT_FALLBACK_GRADIENTS = [
  'from-[#1E1B4B] via-[#312E81] to-[#3730A3]',
  'from-[#0F172A] via-[#312E81] to-[#7F1D1D]',
  'from-[#1E1B4B] via-[#4338CA] to-[#92400E]',
] as const;

export function HeroSlider({ slides }: HeroSliderProps) {
  const t = useTranslations('home');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const slideCount = slides.length;
  const safeIndex = slideCount > 0 ? activeIndex % slideCount : 0;
  const activeSlide = slides[safeIndex];

  const goToNext = useCallback(() => {
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const goToPrev = useCallback(() => {
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  useEffect(() => {
    if (slideCount <= 1 || isPaused) {
      return;
    }

    const timer = window.setInterval(goToNext, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slideCount, isPaused, goToNext]);

  function handleTouchStart(event: React.TouchEvent<HTMLElement>) {
    setIsPaused(true);
    const touch = event.touches[0];
    if (touch) {
      touchStartXRef.current = touch.clientX;
      touchStartYRef.current = touch.clientY;
    }
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLElement>) {
    const touch = event.changedTouches[0];
    if (
      touch &&
      touchStartXRef.current !== null &&
      touchStartYRef.current !== null
    ) {
      const deltaX = touch.clientX - touchStartXRef.current;
      const deltaY = touch.clientY - touchStartYRef.current;

      if (
        Math.abs(deltaX) >= SWIPE_THRESHOLD_PX &&
        Math.abs(deltaX) > Math.abs(deltaY)
      ) {
        if (deltaX < 0) {
          goToNext();
        } else {
          goToPrev();
        }
      }
    }

    touchStartXRef.current = null;
    touchStartYRef.current = null;
    setIsPaused(false);
  }

  if (!activeSlide) {
    return null;
  }

  const primaryHref = activeSlide.ctaHref?.trim() || '/nous-visiter';
  const primaryLabel = activeSlide.ctaLabel?.trim() || t('primaryCta');
  const isExternalCta = /^https?:\/\//i.test(primaryHref);
  const showSecondaryWorshipBtn = primaryHref !== '/plan-adoration';

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('badge')}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex min-h-[72vh] w-full items-center overflow-hidden bg-[#1E1B4B] text-white lg:min-h-[80vh]"
    >
      {/* Background slides layer (crossfade + hotspot object-position + Ken Burns / GIF) */}
      <div className="absolute inset-0" aria-hidden="true">
        {slides.map((slide, index) => {
          const isActive = index === safeIndex;
          const gradient =
            slide.fallbackGradient ||
            DEFAULT_FALLBACK_GRADIENTS[index % DEFAULT_FALLBACK_GRADIENTS.length];

          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isActive ? 'z-10 opacity-100' : 'z-0 opacity-0'
              }`}
            >
              {slide.imageUrl ? (
                <Image
                  src={slide.imageUrl}
                  alt={slide.title}
                  fill
                  priority={index === 0}
                  unoptimized={Boolean(slide.isGif)}
                  sizes="100vw"
                  className={`object-cover ${
                    !slide.isGif && isActive ? 'animate-ken-burns' : ''
                  }`}
                  style={{
                    objectPosition: slide.objectPosition || 'center',
                  }}
                />
              ) : (
                <div
                  className={`h-full w-full bg-gradient-to-br ${gradient}`}
                />
              )}
            </div>
          );
        })}

        {/* Editorial dark veil for reliable text contrast */}
        <div className="absolute inset-0 z-20 bg-gradient-to-tr from-slate-950/90 via-slate-950/60 to-indigo-950/45" />
      </div>

      {/* Desktop prev/next frosted arrows */}
      {slideCount > 1 && (
        <>
          <button
            type="button"
            onClick={goToPrev}
            aria-label={t('slider.prevSlide')}
            className="absolute top-1/2 left-5 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white lg:flex"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={goToNext}
            aria-label={t('slider.nextSlide')}
            className="absolute top-1/2 right-5 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white lg:flex"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </>
      )}

      {/* Foreground Content */}
      <div className="relative z-30 mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-16 lg:py-24">
        <div className="max-w-3xl">
          {/* Active Slide Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] text-amber-200 uppercase backdrop-blur-md">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#DC2626]"
              aria-hidden="true"
            />
            <span>{activeSlide.badge || t('badge')}</span>
          </div>

          {/* Active Slide Title & Subtitle */}
          <h1
            key={`title-${activeSlide.id}`}
            className="mt-4 text-3xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            {activeSlide.title}
          </h1>

          {activeSlide.subtitle && (
            <p
              key={`subtitle-${activeSlide.id}`}
              className="mt-4 max-w-2xl text-base leading-relaxed text-slate-100/90 sm:text-lg"
            >
              {activeSlide.subtitle}
            </p>
          )}

          {/* Always-visible 2 Luminous Highlight Pills */}
          <div className="mt-6 flex flex-wrap gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-300/18 px-4 py-2 text-xs font-semibold text-amber-100 shadow-xs backdrop-blur-md sm:text-sm">
              <Baby
                className="h-4 w-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <span>{t('kidsPill')}</span>
            </span>

            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/14 px-4 py-2 text-xs font-semibold text-white shadow-xs backdrop-blur-md sm:text-sm">
              <Car
                className="h-4 w-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <span>{t('parkingPill')}</span>
            </span>
          </div>

          {/* Pill Action Buttons */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {isExternalCta ? (
              <a
                href={primaryHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-brand-primary group"
              >
                <span>{primaryLabel}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            ) : (
              <Link
                href={primaryHref}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#312E81] shadow-lg shadow-slate-950/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-50 active:scale-[0.98]"
              >
                <MapPin
                  className="h-4 w-4 shrink-0 text-[#DC2626]"
                  aria-hidden="true"
                />
                <span>{primaryLabel}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            )}

            {showSecondaryWorshipBtn && (
              <Link
                href="/plan-adoration"
                className="btn-brand-hero-glass group"
              >
                <Music2
                  className="h-4 w-4 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>{t('secondaryCta')}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Progress Indicators */}
      {slideCount > 1 && (
        <div
          className="absolute right-0 bottom-5 left-0 z-30 flex items-center justify-center gap-2 px-4 sm:bottom-7"
          role="tablist"
          aria-label="Diapositives"
        >
          {slides.map((slide, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={t('slider.goToSlide', { number: index + 1 })}
                onClick={() => setActiveIndex(index)}
                className={`h-2 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isActive
                    ? 'w-10 bg-amber-300 shadow-xs'
                    : 'w-2.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

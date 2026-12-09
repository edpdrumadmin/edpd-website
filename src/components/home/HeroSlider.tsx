'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { SlideVisibility } from '@/sanity/lib/types';

export interface HeroSlideItem {
  id: string;
  badge: string;
  title: string;
  subtitle?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  visibility?: SlideVisibility;
  imageUrl?: string | null;
  isGif?: boolean;
  objectPosition?: string;
  mobileImageUrl?: string | null;
  mobileIsGif?: boolean;
  mobileObjectPosition?: string;
  fallbackGradient?: string;
}

interface HeroSliderProps {
  slides: HeroSlideItem[];
}

const AUTOPLAY_INTERVAL_MS = 6000;
const SWIPE_THRESHOLD_PX = 45;
const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

const DEFAULT_FALLBACK_GRADIENTS = [
  'from-[#1E1B4B] via-[#312E81] to-[#3730A3]',
  'from-[#0F172A] via-[#312E81] to-[#7F1D1D]',
  'from-[#1E1B4B] via-[#4338CA] to-[#92400E]',
] as const;

function subscribeToMobileQuery(callback: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return () => {};
  }

  const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getMobileSnapshot() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

function getServerMobileSnapshot() {
  return false;
}

export function HeroSlider({ slides }: HeroSliderProps) {
  const t = useTranslations('home');
  const isMobile = useSyncExternalStore(
    subscribeToMobileQuery,
    getMobileSnapshot,
    getServerMobileSnapshot,
  );

  const visibleSlides = useMemo(() => {
    const filtered = slides.filter((slide) => {
      const visibility = slide.visibility ?? 'all';
      if (visibility === 'all') return true;
      return isMobile ? visibility === 'mobile' : visibility === 'desktop';
    });
    return filtered.length > 0 ? filtered : slides;
  }, [slides, isMobile]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const slideCount = visibleSlides.length;
  const safeIndex = slideCount > 0 ? activeIndex % slideCount : 0;
  const activeSlide = visibleSlides[safeIndex];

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

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [slideCount, isPaused]);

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

  const ctaHref =
    activeSlide.ctaHref?.trim() || '/nous-visiter#acces-itineraire';
  const ctaLabel = activeSlide.ctaLabel?.trim() || t('primaryCta');
  const isExternalCta = /^https?:\/\//i.test(ctaHref);
  const ctaClassName =
    'group inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-7 py-4 text-sm font-bold text-[#312E81] shadow-xl shadow-slate-950/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-50 active:scale-[0.98] sm:px-8 sm:text-base';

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
      className="relative flex min-h-[76vh] w-full items-center overflow-hidden bg-[#1E1B4B] text-white lg:min-h-[84vh]"
    >
      {/* Background slides layer (crossfade + responsive desktop/mobile image + hotspot + Ken Burns / GIF) */}
      <div className="absolute inset-0" aria-hidden="true">
        {visibleSlides.map((slide, index) => {
          const isActive = index === safeIndex;
          const gradient =
            slide.fallbackGradient ||
            DEFAULT_FALLBACK_GRADIENTS[index % DEFAULT_FALLBACK_GRADIENTS.length];

          const useMobileImage = Boolean(isMobile && slide.mobileImageUrl);
          const resolvedUrl = useMobileImage
            ? slide.mobileImageUrl
            : slide.imageUrl || slide.mobileImageUrl;
          const resolvedIsGif = useMobileImage
            ? Boolean(slide.mobileIsGif)
            : slide.imageUrl
              ? Boolean(slide.isGif)
              : Boolean(slide.mobileIsGif);
          const resolvedPosition = useMobileImage
            ? slide.mobileObjectPosition || 'center'
            : slide.imageUrl
              ? slide.objectPosition || 'center'
              : slide.mobileObjectPosition || 'center';

          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isActive ? 'z-10 opacity-100' : 'z-0 opacity-0'
              }`}
            >
              {resolvedUrl ? (
                <Image
                  src={resolvedUrl}
                  alt={slide.title}
                  fill
                  priority={index === 0}
                  unoptimized={resolvedIsGif}
                  sizes="100vw"
                  className={`object-cover ${
                    !resolvedIsGif && isActive ? 'animate-ken-burns' : ''
                  }`}
                  style={{
                    objectPosition: resolvedPosition,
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
        <div className="absolute inset-0 z-20 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/35" />
      </div>

      {/* Desktop prev/next frosted arrows */}
      {slideCount > 1 && (
        <>
          <button
            type="button"
            onClick={goToPrev}
            aria-label={t('slider.prevSlide')}
            className="absolute top-1/2 left-6 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white lg:flex"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={goToNext}
            aria-label={t('slider.nextSlide')}
            className="absolute top-1/2 right-6 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white lg:flex"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </>
      )}

      {/* Uncluttered Editorial Foreground Content */}
      <div className="relative z-30 mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-16 lg:py-28">
        <div className="max-w-3xl">
          {/* Discreet typographic eyebrow */}
          <p className="text-xs font-bold tracking-[0.24em] text-amber-300 uppercase">
            {activeSlide.badge || t('badge')}
          </p>

          {/* Large editorial display headline */}
          <h1
            key={`title-${activeSlide.id}`}
            className="mt-4 text-4xl leading-[1.03] font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl"
          >
            {activeSlide.title}
          </h1>

          {/* Short editorial subtitle */}
          {activeSlide.subtitle && (
            <p
              key={`subtitle-${activeSlide.id}`}
              className="mt-6 max-w-2xl text-base leading-relaxed text-slate-100/90 sm:text-lg lg:text-xl"
            >
              {activeSlide.subtitle}
            </p>
          )}

          {/* Single prominent primary pill CTA (custom slide CTA or default Visit Us fallback) */}
          <div className="mt-10">
            {isExternalCta ? (
              <a
                href={ctaHref}
                target="_blank"
                rel="noopener noreferrer"
                className={ctaClassName}
              >
                <span>{ctaLabel}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            ) : (
              <Link href={ctaHref} className={ctaClassName}>
                <span>{ctaLabel}</span>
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
          className="absolute right-0 bottom-6 left-0 z-30 flex items-center justify-center gap-2.5 px-4 sm:bottom-8"
          role="tablist"
          aria-label="Diapositives"
        >
          {visibleSlides.map((slide, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={t('slider.goToSlide', { number: index + 1 })}
                onClick={() => setActiveIndex(index)}
                className={`h-1.5 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isActive
                    ? 'w-12 bg-amber-300'
                    : 'w-3 bg-white/35 hover:bg-white/65'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

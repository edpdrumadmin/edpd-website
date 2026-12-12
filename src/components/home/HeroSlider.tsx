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

const AUTOPLAY_INTERVAL_MS = 7500;
const SWIPE_THRESHOLD_PX = 45;
const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

const DEFAULT_FALLBACK_GRADIENTS = [
  'from-[#14122E] via-[#1E1B4B] to-[#312E81]',
  'from-[#0F172A] via-[#1E1B4B] to-[#451A03]',
  'from-[#14122E] via-[#312E81] to-[#1E293B]',
  'from-[#14122E] via-[#1E1B4B] to-[#3B1D0A]',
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

  const rawCtaHref = activeSlide.ctaHref?.trim() || '';
  const isLocalProjectSlide =
    /\/don|#projet-local/i.test(rawCtaHref) ||
    (!rawCtaHref &&
      ((slideCount >= 4 && safeIndex === slideCount - 1) ||
        /projet|local|building|pwoj[eè]/i.test(
          `${activeSlide.title} ${activeSlide.badge}`,
        )));

  const ctaHref =
    rawCtaHref || (isLocalProjectSlide ? '/don#projet-local' : '/nous-visiter');
  const ctaLabel =
    activeSlide.ctaLabel?.trim() ||
    (isLocalProjectSlide ? t('slider.supportProjectCta') : t('primaryCta'));
  const isExternalCta = /^https?:\/\//i.test(ctaHref);

  const primaryCtaClass =
    'group inline-flex items-center justify-center gap-2.5 rounded-sm border border-white bg-white px-6 py-3.5 text-sm font-medium tracking-wide text-[#1E1B4B] transition-colors duration-200 hover:bg-stone-100 active:scale-[0.99] sm:px-7';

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
      className="relative flex min-h-[62vh] w-full items-end overflow-hidden bg-[#14122E] text-white sm:min-h-[68vh] sm:items-center lg:min-h-[74vh]"
    >
      {/* Full-bleed Cinema Background Slides (crossfade + hotspot + 8s Ken Burns / GIF) */}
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
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'z-[5] opacity-100' : 'z-0 opacity-0'
              }`}
            >
              {resolvedUrl ? (
                <Image
                  key={isActive ? `${slide.id}-active` : slide.id}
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

        {/* Asymmetric Cinema Gradient: dark & crisp on left/bottom, luminous on the subject */}
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-slate-950/85 via-slate-950/45 to-slate-950/10" />
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
      </div>

      {/* Minimalist Desktop Hairline Arrows */}
      {slideCount > 1 && (
        <>
          <button
            type="button"
            onClick={goToPrev}
            aria-label={t('slider.prevSlide')}
            className="absolute top-1/2 left-6 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm border border-white/25 bg-slate-950/25 text-white/90 backdrop-blur-xs transition hover:border-white/70 hover:bg-slate-950/50 hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-white lg:flex"
          >
            <ChevronLeft className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={goToNext}
            aria-label={t('slider.nextSlide')}
            className="absolute top-1/2 right-6 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm border border-white/25 bg-slate-950/25 text-white/90 backdrop-blur-xs transition hover:border-white/70 hover:bg-slate-950/50 hover:text-white focus:outline-none focus-visible:ring-1 focus-visible:ring-white lg:flex"
          >
            <ChevronRight className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
          </button>
        </>
      )}

      {/* Pure Editorial Foreground Content (Zero badges or labels above title) */}
      <div className="relative z-20 mx-auto w-full max-w-6xl px-4 pt-20 pb-14 sm:px-6 sm:py-24 lg:px-16">
        <div className="max-w-2xl">
          <h1
            key={`title-${activeSlide.id}`}
            className="font-serif text-4xl leading-[1.06] font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            {activeSlide.title}
          </h1>

          {activeSlide.subtitle && (
            <p
              key={`subtitle-${activeSlide.id}`}
              className="mt-5 line-clamp-2 max-w-xl text-base leading-relaxed font-light text-slate-100/90 sm:text-lg"
            >
              {activeSlide.subtitle}
            </p>
          )}

          <div className="mt-8">
            {isExternalCta ? (
              <a
                href={ctaHref}
                target="_blank"
                rel="noopener noreferrer"
                className={primaryCtaClass}
              >
                <span>{ctaLabel}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            ) : (
              <Link href={ctaHref} className={primaryCtaClass}>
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

      {/* Ultra-thin 2px Editorial Progress Lines */}
      {slideCount > 1 && (
        <div
          className="absolute right-0 bottom-5 left-0 z-20 mx-auto flex max-w-6xl items-center gap-2 px-4 sm:px-6 lg:px-16"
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
                className={`h-[2px] cursor-pointer transition-all duration-300 focus:outline-none ${
                  isActive
                    ? 'w-14 bg-amber-300'
                    : 'w-7 bg-white/35 hover:bg-white/65'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

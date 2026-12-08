'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import type { ResolvedHeroMedia } from '@/sanity/lib/heroImageHelper';

interface HeroBackgroundSlideshowProps {
  images: ResolvedHeroMedia[];
  alt: string;
}

const SLIDE_INTERVAL_MS = 5000;

export function HeroBackgroundSlideshow({
  images,
  alt,
}: HeroBackgroundSlideshowProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const count = images.length;

  useEffect(() => {
    if (count <= 1) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [count]);

  if (count === 0) {
    return null;
  }

  const safeIndex = activeIndex % count;

  return (
    <div className="absolute inset-0 z-0 isolate" aria-hidden="true">
      {images.map((media, index) => {
        const isActive = index === safeIndex;
        return (
          <div
            key={`${media.url}-${index}`}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? 'z-10 opacity-100' : 'z-0 opacity-0'
            }`}
          >
            <Image
              src={media.url}
              alt={alt}
              fill
              priority={index === 0}
              unoptimized={media.isGif}
              sizes="100vw"
              className={`object-cover ${
                !media.isGif && isActive ? 'animate-ken-burns' : ''
              }`}
              style={{ objectPosition: media.objectPosition }}
            />
          </div>
        );
      })}
    </div>
  );
}

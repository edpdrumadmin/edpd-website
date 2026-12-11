import Image from 'next/image';
import type { AppLocale } from '@/i18n/routing';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  locale: AppLocale;
}

export function BrandLogo({ variant = 'light', locale }: BrandLogoProps) {
  const isDark = variant === 'dark';
  const churchName =
    locale === 'en'
      ? 'Church of God of Prophecy'
      : 'Église de Dieu de la Prophétie';

  return (
    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
      <Image
        src="/images/emblem.png"
        alt="EDPD"
        width={2048}
        height={2048}
        sizes="44px"
        priority={variant === 'light'}
        className="h-8 w-auto shrink-0 object-contain sm:h-10"
      />

      {/* Mobile wordmark */}
      <div className="flex flex-col sm:hidden">
        <span
          className={`font-serif text-base leading-none font-bold tracking-tight ${
            isDark ? 'text-white' : 'text-slate-950'
          }`}
        >
          EDPD
        </span>
        <span
          className={`mt-0.5 text-[9.5px] leading-none font-medium tracking-[0.14em] uppercase ${
            isDark ? 'text-amber-300' : 'text-amber-700'
          }`}
        >
          Drummondville
        </span>
      </div>

      {/* Desktop wordmark (pure editorial typography, zero pill badge) */}
      <div className="hidden sm:flex sm:flex-col">
        <div className="flex items-center gap-1.5 text-[10px] leading-none font-medium tracking-[0.2em] uppercase">
          <span className={isDark ? 'text-amber-300' : 'text-amber-700'}>
            EDPD
          </span>
          <span
            aria-hidden="true"
            className={isDark ? 'text-white/30' : 'text-stone-300'}
          >
            ·
          </span>
          <span className={isDark ? 'text-slate-300' : 'text-slate-500'}>
            Drummondville
          </span>
        </div>
        <span
          className={`mt-1 font-serif text-sm leading-tight font-semibold tracking-tight lg:text-base ${
            isDark ? 'text-white' : 'text-slate-950'
          }`}
        >
          {churchName}
        </span>
      </div>
    </div>
  );
}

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
        className="h-8 w-auto shrink-0 object-contain sm:h-11"
      />

      {/* Mobile wordmark */}
      <div className="flex flex-col sm:hidden">
        <span
          className={`text-base leading-none font-black tracking-tight sm:text-xl ${
            isDark ? 'text-white' : 'text-slate-950'
          }`}
        >
          EDPD
        </span>
        <span
          className={`mt-0.5 text-[9.5px] leading-none font-semibold tracking-[0.1em] uppercase ${
            isDark ? 'text-amber-400' : 'text-[#DC2626]'
          }`}
        >
          Drummondville
        </span>
      </div>

      {/* Desktop wordmark */}
      <div className="hidden sm:flex sm:flex-col">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-extrabold tracking-wider ${
              isDark
                ? 'bg-white/15 text-amber-300'
                : 'bg-[#312E81] text-white'
            }`}
          >
            EDPD
          </span>
          <span
            className={`text-xs font-semibold tracking-[0.14em] uppercase ${
              isDark ? 'text-amber-400' : 'text-[#DC2626]'
            }`}
          >
            Drummondville
          </span>
        </div>
        <span
          className={`mt-0.5 text-sm leading-tight font-bold tracking-tight lg:text-base ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}
        >
          {churchName}
        </span>
      </div>
    </div>
  );
}

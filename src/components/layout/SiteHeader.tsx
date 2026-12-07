'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Globe, Music2 } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

function LanguageSwitchLink() {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('nav');

  const nextLocale: AppLocale = locale === 'fr' ? 'en' : 'fr';
  const queryString = searchParams.toString();
  const href = queryString ? `${pathname}?${queryString}` : pathname;

  return (
    <Link
      href={href}
      locale={nextLocale}
      aria-label={t('switchLanguageAria')}
      className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-amber-300 hover:bg-amber-50/70 hover:text-slate-900"
    >
      <Globe className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
      <span>{t('switchLanguage')}</span>
    </Link>
  );
}

function LanguageSwitchFallback() {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const t = useTranslations('nav');
  const nextLocale: AppLocale = locale === 'fr' ? 'en' : 'fr';

  return (
    <Link
      href={pathname}
      locale={nextLocale}
      aria-label={t('switchLanguageAria')}
      className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-amber-300 hover:bg-amber-50/70 hover:text-slate-900"
    >
      <Globe className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
      <span>{t('switchLanguage')}</span>
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const t = useTranslations('nav');

  const isWorshipActive = pathname.startsWith('/plan-adoration');

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#faf9f6]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f2544] text-xs font-bold tracking-wider text-amber-300 shadow-xs transition group-hover:bg-[#16345e]">
            {t('churchShort')}
          </span>
          <span className="hidden truncate text-sm font-semibold text-slate-900 sm:inline">
            {t('churchFull')}
          </span>
        </Link>

        <nav
          aria-label="Navigation principale"
          className="flex items-center gap-1.5 sm:gap-2"
        >
          <Link
            href="/"
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
              pathname === '/'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-stone-200/70 hover:text-slate-900'
            }`}
          >
            {t('home')}
          </Link>
          <Link
            href="/plan-adoration"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
              isWorshipActive
                ? 'bg-[#0f2544] text-white shadow-xs'
                : 'text-slate-600 hover:bg-stone-200/70 hover:text-slate-900'
            }`}
          >
            <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('worshipPlan')}</span>
          </Link>

          <Suspense fallback={<LanguageSwitchFallback />}>
            <LanguageSwitchLink />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

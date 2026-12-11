'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { BookOpen, ChevronDown, Lock, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { Link, usePathname } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

function CanadianFlagIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      width="16"
      height="11"
      className={className}
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#FFFFFF" />
      <rect width="6" height="16" x="0" y="0" fill="#D80621" />
      <rect width="6" height="16" x="18" y="0" fill="#D80621" />
      <path
        fill="#D80621"
        d="M12 2.4 10.95 4.8l-1.05-.5.45 2.45-1.5-.9-.25.95-1.65-.25.7 1.45-.75.55 2.05 1.35-.35.85 2.15-.25-.1 2.5h.7l-.1-2.5 2.15.25-.35-.85 2.05-1.35-.75-.55.7-1.45-1.65.25-.25-.95-1.5.9.45-2.45-1.05.5L12 2.4Z"
      />
    </svg>
  );
}

function LocalePillSwitcher({ preserveRoute }: { preserveRoute: boolean }) {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('nav');

  const queryString = preserveRoute ? searchParams.toString() : '';
  const targetPath = preserveRoute ? pathname : '/';
  const href = queryString ? `${targetPath}?${queryString}` : targetPath;

  return (
    <div
      role="group"
      aria-label={t('switchLanguageAria')}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-sm border border-stone-200 bg-[#FAF8F5] p-0.5 pl-1.5 sm:gap-1 sm:pl-2"
    >
      <CanadianFlagIcon className="h-[10px] w-3.5 shrink-0 rounded-[1px] ring-1 ring-slate-900/10 sm:h-[11px] sm:w-4" />
      <Link
        href={href}
        locale="fr"
        aria-current={locale === 'fr' ? 'true' : undefined}
        className={`rounded-sm px-1.5 py-1 text-[11px] font-semibold tracking-wider transition-colors sm:px-2 ${
          locale === 'fr'
            ? 'bg-[#1E1B4B] text-white'
            : 'text-slate-600 hover:text-slate-950'
        }`}
      >
        FR
      </Link>
      <Link
        href={href}
        locale="en"
        aria-current={locale === 'en' ? 'true' : undefined}
        className={`rounded-sm px-1.5 py-1 text-[11px] font-semibold tracking-wider transition-colors sm:px-2 ${
          locale === 'en'
            ? 'bg-[#1E1B4B] text-white'
            : 'text-slate-600 hover:text-slate-950'
        }`}
      >
        EN
      </Link>
    </div>
  );
}

function StaticLocalePillSwitcher() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('nav');

  return (
    <div
      role="group"
      aria-label={t('switchLanguageAria')}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-sm border border-stone-200 bg-[#FAF8F5] p-0.5 pl-1.5 sm:gap-1 sm:pl-2"
    >
      <CanadianFlagIcon className="h-[10px] w-3.5 shrink-0 rounded-[1px] ring-1 ring-slate-900/10 sm:h-[11px] sm:w-4" />
      <Link
        href="/"
        locale="fr"
        className={`rounded-sm px-1.5 py-1 text-[11px] font-semibold tracking-wider transition-colors sm:px-2 ${
          locale === 'fr'
            ? 'bg-[#1E1B4B] text-white'
            : 'text-slate-600 hover:text-slate-950'
        }`}
      >
        FR
      </Link>
      <Link
        href="/"
        locale="en"
        className={`rounded-sm px-1.5 py-1 text-[11px] font-semibold tracking-wider transition-colors sm:px-2 ${
          locale === 'en'
            ? 'bg-[#1E1B4B] text-white'
            : 'text-slate-600 hover:text-slate-950'
        }`}
      >
        EN
      </Link>
    </div>
  );
}

function DesktopWorshipDropdown({
  activePath,
  isMemberVerified,
}: {
  activePath?: string;
  isMemberVerified: boolean;
}) {
  const t = useTranslations('nav');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isWorshipPlanActive = Boolean(activePath?.startsWith('/plan-adoration'));
  const isProgramActive = Boolean(activePath?.startsWith('/programme'));
  const isCulteActive = isWorshipPlanActive || isProgramActive;

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-1 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
          isCulteActive
            ? 'border-[#1E1B4B] text-[#1E1B4B]'
            : open
              ? 'border-amber-700/50 text-slate-950'
              : 'border-transparent text-slate-600 hover:border-stone-300 hover:text-slate-950'
        }`}
      >
        {!isMemberVerified && (
          <Lock className="h-3 w-3 shrink-0 text-amber-700/80" aria-hidden="true" />
        )}
        <span>{t('worshipMenu')}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Hover bridge + crisp editorial dropdown */}
      <div
        className={`absolute top-full left-1/2 z-50 w-64 min-w-[240px] -translate-x-1/2 pt-2.5 transition-all duration-150 ${
          open
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-1 opacity-0'
        }`}
      >
        <div
          role="menu"
          className="divide-y divide-stone-100 rounded-sm border border-stone-200 bg-white/98 p-1 shadow-lg shadow-slate-950/8 backdrop-blur-md"
        >
          <Link
            href="/plan-adoration"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`block rounded-sm px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isWorshipPlanActive
                ? 'bg-[#FAF8F5] text-[#1E1B4B]'
                : 'text-slate-800 hover:bg-[#FAF8F5] hover:text-[#1E1B4B]'
            }`}
          >
            {t('worshipPlan')}
          </Link>

          <Link
            href="/programme"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`block rounded-sm px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isProgramActive
                ? 'bg-[#FAF8F5] text-[#1E1B4B]'
                : 'text-slate-800 hover:bg-[#FAF8F5] hover:text-[#1E1B4B]'
            }`}
          >
            {t('sundayProgram')}
          </Link>
        </div>
      </div>
    </div>
  );
}

function DesktopNavItems({
  activePath,
  isMemberVerified,
}: {
  activePath?: string;
  isMemberVerified: boolean;
}) {
  const t = useTranslations('nav');
  const isHomeActive = activePath === '/';
  const isServicesActive = Boolean(activePath?.startsWith('/nos-services'));
  const isVisitActive = Boolean(activePath?.startsWith('/nous-visiter'));

  return (
    <div className="hidden items-center gap-5 md:flex lg:gap-6">
      <Link
        href="/"
        className={`border-b-2 px-1 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
          isHomeActive
            ? 'border-[#1E1B4B] text-[#1E1B4B]'
            : 'border-transparent text-slate-600 hover:border-stone-300 hover:text-slate-950'
        }`}
      >
        {t('home')}
      </Link>

      <Link
        href="/nos-services"
        className={`border-b-2 px-1 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
          isServicesActive
            ? 'border-[#1E1B4B] text-[#1E1B4B]'
            : 'border-transparent text-slate-600 hover:border-stone-300 hover:text-slate-950'
        }`}
      >
        {t('services')}
      </Link>

      <DesktopWorshipDropdown
        activePath={activePath}
        isMemberVerified={isMemberVerified}
      />

      <Link
        href="/nous-visiter"
        className={`border-b-2 px-1 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
          isVisitActive
            ? 'border-[#1E1B4B] text-[#1E1B4B]'
            : 'border-transparent text-slate-600 hover:border-stone-300 hover:text-slate-950'
        }`}
      >
        {t('visit')}
      </Link>
    </div>
  );
}

function DynamicDesktopNavItems({
  isMemberVerified,
}: {
  isMemberVerified: boolean;
}) {
  const pathname = usePathname();
  return (
    <DesktopNavItems
      activePath={pathname}
      isMemberVerified={isMemberVerified}
    />
  );
}

function MobileMenuLinks({
  activePath,
  isMemberVerified,
  onNavigate,
}: {
  activePath?: string;
  isMemberVerified: boolean;
  onNavigate: () => void;
}) {
  const t = useTranslations('nav');
  const isHomeActive = activePath === '/';
  const isServicesActive = Boolean(activePath?.startsWith('/nos-services'));
  const isChantsActive = Boolean(activePath?.startsWith('/chants'));
  const isWorshipPlanActive = Boolean(activePath?.startsWith('/plan-adoration'));
  const isProgramActive = Boolean(activePath?.startsWith('/programme'));
  const isVisitActive = Boolean(activePath?.startsWith('/nous-visiter'));

  return (
    <div className="divide-y divide-stone-100 px-4 py-2">
      <Link
        href="/"
        onClick={onNavigate}
        className={`block py-3 text-sm font-medium transition-colors ${
          isHomeActive ? 'text-[#1E1B4B] font-semibold' : 'text-slate-700'
        }`}
      >
        {t('home')}
      </Link>

      <Link
        href="/nos-services"
        onClick={onNavigate}
        className={`block py-3 text-sm font-medium transition-colors ${
          isServicesActive ? 'text-[#1E1B4B] font-semibold' : 'text-slate-700'
        }`}
      >
        {t('services')}
      </Link>

      <Link
        href="/chants"
        onClick={onNavigate}
        className={`flex items-center gap-2 py-3 text-sm font-medium transition-colors ${
          isChantsActive ? 'text-[#1E1B4B] font-semibold' : 'text-slate-700'
        }`}
      >
        <BookOpen className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <span>{t('chantsFull')}</span>
      </Link>

      {/* Indented Mobile "Culte" Section */}
      <div className="py-3">
        <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
          {!isMemberVerified && (
            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
          )}
          <span>{t('worshipMenu')}</span>
        </p>
        <div className="mt-2 ml-1 space-y-1 border-l border-stone-200 pl-4">
          <Link
            href="/plan-adoration"
            onClick={onNavigate}
            className={`block py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              isWorshipPlanActive
                ? 'text-[#1E1B4B] font-semibold'
                : 'text-slate-700'
            }`}
          >
            {t('worshipPlan')}
          </Link>

          <Link
            href="/programme"
            onClick={onNavigate}
            className={`block py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              isProgramActive
                ? 'text-[#1E1B4B] font-semibold'
                : 'text-slate-700'
            }`}
          >
            {t('sundayProgram')}
          </Link>
        </div>
      </div>

      <Link
        href="/nous-visiter"
        onClick={onNavigate}
        className={`block py-3 text-sm font-medium transition-colors ${
          isVisitActive ? 'text-[#1E1B4B] font-semibold' : 'text-slate-700'
        }`}
      >
        {t('visit')}
      </Link>
    </div>
  );
}

function DynamicMobileMenuLinks({
  isMemberVerified,
  onNavigate,
}: {
  isMemberVerified: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  return (
    <MobileMenuLinks
      activePath={pathname}
      isMemberVerified={isMemberVerified}
      onNavigate={onNavigate}
    />
  );
}

export function SiteHeader({
  isMemberVerified = false,
}: {
  isMemberVerified?: boolean;
}) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('nav');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/90 bg-white/95 backdrop-blur-md print:hidden">
      <div className="mx-auto flex min-w-0 max-w-6xl items-center justify-between gap-1.5 px-2.5 py-2.5 sm:gap-3 sm:px-6">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex shrink-0 items-center transition-opacity hover:opacity-85"
        >
          <BrandLogo variant="light" locale={locale} />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="flex shrink-0 items-center gap-1.5 sm:gap-3 lg:gap-4"
        >
          <Suspense
            fallback={<DesktopNavItems isMemberVerified={isMemberVerified} />}
          >
            <DynamicDesktopNavItems isMemberVerified={isMemberVerified} />
          </Suspense>

          <Link
            href="/chants"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t('chantsFull')}
            title={t('chantsFull')}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-sm border border-stone-200 bg-[#FAF8F5] p-1.5 text-slate-700 transition-colors hover:border-stone-400 hover:text-slate-950 sm:px-3 sm:py-1.5 sm:text-xs sm:font-medium sm:tracking-wider sm:uppercase"
          >
            <BookOpen className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline">
              {t('chantsShort')}
            </span>
          </Link>

          <Link
            href="/don"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex shrink-0 items-center justify-center rounded-sm border border-[#1E1B4B] bg-[#1E1B4B] px-2.5 py-1.5 text-xs font-medium tracking-wide whitespace-nowrap text-white transition-colors hover:border-[#312E81] hover:bg-[#312E81] sm:px-4 sm:py-2 sm:text-sm"
          >
            <span className="sm:hidden">{t('giveShort')}</span>
            <span className="hidden sm:inline">{t('give')}</span>
          </Link>

          <Suspense fallback={<StaticLocalePillSwitcher />}>
            <LocalePillSwitcher preserveRoute />
          </Suspense>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t('menuClose') : t('menuOpen')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-700 transition hover:border-stone-400 hover:text-slate-950 sm:h-9 sm:w-9 md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-stone-200 bg-white md:hidden">
          <Suspense
            fallback={
              <MobileMenuLinks
                isMemberVerified={isMemberVerified}
                onNavigate={() => setMobileMenuOpen(false)}
              />
            }
          >
            <DynamicMobileMenuLinks
              isMemberVerified={isMemberVerified}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </Suspense>
        </div>
      )}
    </header>
  );
}

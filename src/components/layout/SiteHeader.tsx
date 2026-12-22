'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, BookOpen, ChevronDown, Lock, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Link, usePathname } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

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
  const isRecueilActive = Boolean(activePath?.startsWith('/recueil'));
  const isCulteActive =
    isWorshipPlanActive || isProgramActive || isRecueilActive;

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
          <Lock
            className="h-3 w-3 shrink-0 text-amber-700/80"
            aria-hidden="true"
          />
        )}
        <span>{t('worshipMenu')}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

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

          <Link
            href="/recueil"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`block rounded-sm px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isRecueilActive
                ? 'bg-[#FAF8F5] text-[#1E1B4B]'
                : 'text-slate-800 hover:bg-[#FAF8F5] hover:text-[#1E1B4B]'
            }`}
          >
            {t('hymnal')}
          </Link>
        </div>
      </div>
    </div>
  );
}

function DesktopChurchDropdown({ activePath }: { activePath?: string }) {
  const t = useTranslations('nav');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isDoctrineActive = Boolean(
    activePath?.startsWith('/notre-eglise/foi-et-principes'),
  );
  const isLeadershipActive = Boolean(
    activePath?.startsWith('/notre-eglise/cadres'),
  );
  const isAffiliationActive = Boolean(
    activePath?.startsWith('/notre-eglise/affiliation'),
  );
  const isContactActive = Boolean(activePath?.startsWith('/nous-contacter'));
  const isChurchActive =
    isDoctrineActive ||
    isLeadershipActive ||
    isAffiliationActive ||
    isContactActive;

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
          isChurchActive
            ? 'border-[#1E1B4B] text-[#1E1B4B]'
            : open
              ? 'border-amber-700/50 text-slate-950'
              : 'border-transparent text-slate-600 hover:border-stone-300 hover:text-slate-950'
        }`}
      >
        <span>{t('ourChurchMenu')}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <div
        className={`absolute top-full left-1/2 z-50 w-68 min-w-[260px] -translate-x-1/2 pt-2.5 transition-all duration-150 ${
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
            href="/notre-eglise/foi-et-principes"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`block rounded-sm px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isDoctrineActive
                ? 'bg-[#FAF8F5] text-[#1E1B4B]'
                : 'text-slate-800 hover:bg-[#FAF8F5] hover:text-[#1E1B4B]'
            }`}
          >
            {t('ourFaith')}
          </Link>

          <Link
            href="/notre-eglise/cadres"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`block rounded-sm px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isLeadershipActive
                ? 'bg-[#FAF8F5] text-[#1E1B4B]'
                : 'text-slate-800 hover:bg-[#FAF8F5] hover:text-[#1E1B4B]'
            }`}
          >
            {t('leadership')}
          </Link>

          <Link
            href="/notre-eglise/affiliation"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`block rounded-sm px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isAffiliationActive
                ? 'bg-[#FAF8F5] text-[#1E1B4B]'
                : 'text-slate-800 hover:bg-[#FAF8F5] hover:text-[#1E1B4B]'
            }`}
          >
            {t('affiliation')}
          </Link>

          <Link
            href="/nous-contacter"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`block rounded-sm px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isContactActive
                ? 'bg-[#FAF8F5] text-[#1E1B4B]'
                : 'text-slate-800 hover:bg-[#FAF8F5] hover:text-[#1E1B4B]'
            }`}
          >
            {t('contact')}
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
    <div className="hidden items-center gap-4 lg:flex xl:gap-6">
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

      <DesktopChurchDropdown activePath={activePath} />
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
  const isDoctrineActive = Boolean(
    activePath?.startsWith('/notre-eglise/foi-et-principes'),
  );
  const isLeadershipActive = Boolean(
    activePath?.startsWith('/notre-eglise/cadres'),
  );
  const isAffiliationActive = Boolean(
    activePath?.startsWith('/notre-eglise/affiliation'),
  );
  const isWorshipPlanActive = Boolean(activePath?.startsWith('/plan-adoration'));
  const isProgramActive = Boolean(activePath?.startsWith('/programme'));
  const isRecueilActive = Boolean(activePath?.startsWith('/recueil'));
  const isVisitActive = Boolean(activePath?.startsWith('/nous-visiter'));
  const isContactActive = Boolean(activePath?.startsWith('/nous-contacter'));

  return (
    <div>
      {/* Promoted First Item: Chants du dimanche */}
      <Link
        href="/chants"
        onClick={onNavigate}
        className={`flex items-center justify-between gap-3 border-b border-stone-200 bg-[#FAF8F5] px-4 py-3.5 text-sm font-semibold transition-colors ${
          isChantsActive
            ? 'text-[#1E1B4B]'
            : 'text-slate-900 hover:text-[#1E1B4B]'
        }`}
      >
        <span className="inline-flex items-center gap-2.5">
          <BookOpen className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{t('chantsFull')}</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
      </Link>

      <div className="divide-y divide-stone-100 px-4 py-2">
        <Link
          href="/"
          onClick={onNavigate}
          className={`block py-3.5 text-sm font-medium transition-colors ${
            isHomeActive ? 'font-semibold text-[#1E1B4B]' : 'text-slate-700'
          }`}
        >
          {t('home')}
        </Link>

        <Link
          href="/nos-services"
          onClick={onNavigate}
          className={`block py-3.5 text-sm font-medium transition-colors ${
            isServicesActive ? 'font-semibold text-[#1E1B4B]' : 'text-slate-700'
          }`}
        >
          {t('services')}
        </Link>

        {/* Indented Mobile "Culte" Section (Members) */}
        <div className="py-3.5">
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
                  ? 'font-semibold text-[#1E1B4B]'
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
                  ? 'font-semibold text-[#1E1B4B]'
                  : 'text-slate-700'
              }`}
            >
              {t('sundayProgram')}
            </Link>

            <Link
              href="/recueil"
              onClick={onNavigate}
              className={`block py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                isRecueilActive
                  ? 'font-semibold text-[#1E1B4B]'
                  : 'text-slate-700'
              }`}
            >
              {t('hymnal')}
            </Link>
          </div>
        </div>

        <Link
          href="/nous-visiter"
          onClick={onNavigate}
          className={`block py-3.5 text-sm font-medium transition-colors ${
            isVisitActive ? 'font-semibold text-[#1E1B4B]' : 'text-slate-700'
          }`}
        >
          {t('visit')}
        </Link>

        {/* Indented Mobile "Notre Église" Section */}
        <div className="py-3.5">
          <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
            {t('ourChurchMenu')}
          </p>
          <div className="mt-2 ml-1 space-y-1 border-l border-stone-200 pl-4">
            <Link
              href="/notre-eglise/foi-et-principes"
              onClick={onNavigate}
              className={`block py-2 text-sm font-medium transition-colors ${
                isDoctrineActive
                  ? 'font-semibold text-[#1E1B4B]'
                  : 'text-slate-700'
              }`}
            >
              {t('ourFaith')}
            </Link>

            <Link
              href="/notre-eglise/cadres"
              onClick={onNavigate}
              className={`block py-2 text-sm font-medium transition-colors ${
                isLeadershipActive
                  ? 'font-semibold text-[#1E1B4B]'
                  : 'text-slate-700'
              }`}
            >
              {t('leadership')}
            </Link>

            <Link
              href="/notre-eglise/affiliation"
              onClick={onNavigate}
              className={`block py-2 text-sm font-medium transition-colors ${
                isAffiliationActive
                  ? 'font-semibold text-[#1E1B4B]'
                  : 'text-slate-700'
              }`}
            >
              {t('affiliation')}
            </Link>

            <Link
              href="/nous-contacter"
              onClick={onNavigate}
              className={`block py-2 text-sm font-medium transition-colors ${
                isContactActive
                  ? 'font-semibold text-[#1E1B4B]'
                  : 'text-slate-700'
              }`}
            >
              {t('contact')}
            </Link>
          </div>
        </div>
      </div>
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
    <header className="sticky top-0 z-50 border-b border-stone-200/90 bg-white/95 backdrop-blur-md print:hidden">
      <div className="mx-auto flex min-w-0 max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
        {/* Left: Emblem + EDPD Brand */}
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex shrink-0 items-center transition-opacity hover:opacity-85"
        >
          <BrandLogo variant="light" locale={locale} />
        </Link>

        {/* Center: Desktop Navigation */}
        <nav aria-label="Navigation principale" className="hidden lg:block">
          <Suspense
            fallback={<DesktopNavItems isMemberVerified={isMemberVerified} />}
          >
            <DynamicDesktopNavItems isMemberVerified={isMemberVerified} />
          </Suspense>
        </nav>

        {/* Right: Actions (Chants, Give, Language Switcher, Mobile Menu) */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5 lg:gap-3">
          <Link
            href="/chants"
            onClick={() => setMobileMenuOpen(false)}
            aria-label={t('chantsFull')}
            title={t('chantsFull')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-stone-300 bg-[#FAF8F5] text-slate-800 transition-colors hover:border-stone-500 hover:text-slate-950 sm:min-h-[40px] sm:w-auto sm:gap-1.5 sm:px-3"
          >
            <BookOpen
              className="h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span className="hidden text-xs font-medium tracking-wider whitespace-nowrap uppercase sm:inline">
              {t('chantsShort')}
            </span>
          </Link>

          <Link
            href="/don"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-sm border border-[#1E1B4B] bg-[#1E1B4B] px-2.5 text-xs font-medium tracking-wide whitespace-nowrap text-white transition-colors hover:border-[#312E81] hover:bg-[#312E81] sm:min-h-[40px] sm:px-4 sm:text-sm"
          >
            <span className="sm:hidden">{t('giveShort')}</span>
            <span className="hidden sm:inline">{t('give')}</span>
          </Link>

          <LanguageSwitcher preserveRoute />

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t('menuClose') : t('menuOpen')}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-700 transition hover:border-stone-400 hover:text-slate-950 sm:h-10 sm:w-10 lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-stone-200 bg-white lg:hidden">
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

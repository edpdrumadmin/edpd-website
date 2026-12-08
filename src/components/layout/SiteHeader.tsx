'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { BookOpen, Clock, MapPin, Menu, Music2, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { Link, usePathname } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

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
      className="inline-flex shrink-0 items-center rounded-full border border-slate-200/90 bg-slate-100/80 p-0.5 shadow-2xs"
    >
      <Link
        href={href}
        locale="fr"
        aria-current={locale === 'fr' ? 'true' : undefined}
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
          locale === 'fr'
            ? 'bg-[#312E81] text-white shadow-xs'
            : 'text-slate-600 hover:text-[#312E81]'
        }`}
      >
        FR
      </Link>
      <Link
        href={href}
        locale="en"
        aria-current={locale === 'en' ? 'true' : undefined}
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
          locale === 'en'
            ? 'bg-[#312E81] text-white shadow-xs'
            : 'text-slate-600 hover:text-[#312E81]'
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
      className="inline-flex shrink-0 items-center rounded-full border border-slate-200/90 bg-slate-100/80 p-0.5 shadow-2xs"
    >
      <Link
        href="/"
        locale="fr"
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
          locale === 'fr'
            ? 'bg-[#312E81] text-white shadow-xs'
            : 'text-slate-600 hover:text-[#312E81]'
        }`}
      >
        FR
      </Link>
      <Link
        href="/"
        locale="en"
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
          locale === 'en'
            ? 'bg-[#312E81] text-white shadow-xs'
            : 'text-slate-600 hover:text-[#312E81]'
        }`}
      >
        EN
      </Link>
    </div>
  );
}

function DesktopNavItems({ activePath }: { activePath?: string }) {
  const t = useTranslations('nav');
  const isHomeActive = activePath === '/';
  const isServicesActive = Boolean(activePath?.startsWith('/nos-services'));
  const isWorshipActive = Boolean(activePath?.startsWith('/plan-adoration'));
  const isBibleStudiesActive = Boolean(
    activePath?.startsWith('/etudes-bibliques'),
  );
  const isVisitActive = Boolean(activePath?.startsWith('/nous-visiter'));

  return (
    <div className="hidden items-center gap-1 lg:flex">
      <Link
        href="/"
        className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
          isHomeActive
            ? 'bg-[#312E81] text-white shadow-xs'
            : 'text-slate-600 hover:bg-indigo-50/70 hover:text-[#312E81]'
        }`}
      >
        {t('home')}
      </Link>
      <Link
        href="/nos-services"
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
          isServicesActive
            ? 'bg-[#312E81] text-white shadow-xs'
            : 'text-slate-600 hover:bg-indigo-50/70 hover:text-[#312E81]'
        }`}
      >
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t('services')}</span>
      </Link>
      <Link
        href="/plan-adoration"
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
          isWorshipActive
            ? 'bg-[#312E81] text-white shadow-xs'
            : 'text-slate-600 hover:bg-indigo-50/70 hover:text-[#312E81]'
        }`}
      >
        <Music2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t('worshipPlan')}</span>
      </Link>
      <Link
        href="/etudes-bibliques"
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
          isBibleStudiesActive
            ? 'bg-[#312E81] text-white shadow-xs'
            : 'text-slate-600 hover:bg-indigo-50/70 hover:text-[#312E81]'
        }`}
      >
        <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t('bibleStudies')}</span>
      </Link>
      <Link
        href="/nous-visiter"
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
          isVisitActive
            ? 'bg-[#312E81] text-white shadow-xs'
            : 'text-slate-600 hover:bg-indigo-50/70 hover:text-[#312E81]'
        }`}
      >
        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t('visit')}</span>
      </Link>
    </div>
  );
}

function DynamicDesktopNavItems() {
  const pathname = usePathname();
  return <DesktopNavItems activePath={pathname} />;
}

function MobileMenuLinks({
  activePath,
  onNavigate,
}: {
  activePath?: string;
  onNavigate: () => void;
}) {
  const t = useTranslations('nav');
  const links = [
    { href: '/', label: t('home'), active: activePath === '/', icon: null },
    {
      href: '/nos-services',
      label: t('services'),
      active: Boolean(activePath?.startsWith('/nos-services')),
      icon: Clock,
    },
    {
      href: '/plan-adoration',
      label: t('worshipPlan'),
      active: Boolean(activePath?.startsWith('/plan-adoration')),
      icon: Music2,
    },
    {
      href: '/etudes-bibliques',
      label: t('bibleStudies'),
      active: Boolean(activePath?.startsWith('/etudes-bibliques')),
      icon: BookOpen,
    },
    {
      href: '/nous-visiter',
      label: t('visit'),
      active: Boolean(activePath?.startsWith('/nous-visiter')),
      icon: MapPin,
    },
  ] as const;

  return (
    <div className="space-y-1 px-4 py-3">
      {links.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
              item.active
                ? 'bg-[#312E81] text-white'
                : 'text-slate-700 hover:bg-indigo-50/60 hover:text-[#312E81]'
            }`}
          >
            {Icon && (
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  item.active ? 'text-amber-300' : 'text-[#312E81]/70'
                }`}
                aria-hidden="true"
              />
            )}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function DynamicMobileMenuLinks({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  return <MobileMenuLinks activePath={pathname} onNavigate={onNavigate} />;
}

export function SiteHeader() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('nav');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex shrink-0 items-center transition-opacity hover:opacity-90"
        >
          <BrandLogo variant="light" locale={locale} />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="flex items-center gap-2 sm:gap-3"
        >
          <Suspense fallback={<DesktopNavItems />}>
            <DynamicDesktopNavItems />
          </Suspense>

          <Suspense fallback={<StaticLocalePillSwitcher />}>
            <LocalePillSwitcher preserveRoute />
          </Suspense>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t('menuClose') : t('menuOpen')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-[#312E81] lg:hidden"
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
        <div className="border-t border-slate-200/70 bg-white shadow-sm lg:hidden">
          <Suspense
            fallback={
              <MobileMenuLinks onNavigate={() => setMobileMenuOpen(false)} />
            }
          >
            <DynamicMobileMenuLinks
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </Suspense>
        </div>
      )}
    </header>
  );
}

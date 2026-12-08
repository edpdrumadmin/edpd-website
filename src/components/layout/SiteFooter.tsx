import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { BrandLogo } from '@/components/BrandLogo';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

export function SiteFooter() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('footer');
  const nav = useTranslations('nav');

  return (
    <footer className="mt-auto border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md space-y-3">
            <Link
              href="/"
              className="inline-flex items-center transition-opacity hover:opacity-90"
            >
              <BrandLogo variant="dark" locale={locale} />
            </Link>
            <p className="text-xs leading-relaxed text-slate-400">
              {t('location')} • {t('affiliation')}
            </p>
          </div>

          <nav
            aria-label="Liens rapides"
            className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-medium"
          >
            <Link href="/" className="text-slate-300 transition hover:text-white">
              {nav('home')}
            </Link>
            <Link
              href="/nos-services"
              className="text-slate-300 transition hover:text-white"
            >
              {nav('services')}
            </Link>
            <Link
              href="/plan-adoration"
              className="text-slate-300 transition hover:text-white"
            >
              {nav('worshipPlan')}
            </Link>
            <Link
              href="/etudes-bibliques"
              className="text-slate-300 transition hover:text-white"
            >
              {nav('bibleStudies')}
            </Link>
            <Link
              href="/nous-visiter"
              className="text-slate-300 transition hover:text-white"
            >
              {nav('visit')}
            </Link>
            <NextLink
              href="/studio"
              className="text-slate-400 transition hover:text-amber-400"
            >
              {t('studioLink')}
            </NextLink>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>{nav('churchFull')}</p>
          <div className="flex items-center gap-2">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#312E81]"
              aria-hidden="true"
            />
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#DC2626]"
              aria-hidden="true"
            />
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#D97706]"
              aria-hidden="true"
            />
            <span className="ml-1 text-slate-400">COGOP Canada</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

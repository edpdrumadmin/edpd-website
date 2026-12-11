import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, BookOpen } from 'lucide-react';
import { AffiliationForm } from '@/components/church/AffiliationForm';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  const metaT = await getTranslations({
    locale: validLocale,
    namespace: 'metadata',
  });

  const title = metaT('affiliationTitle');
  const description = metaT('affiliationDescription');

  return {
    title,
    description,
    alternates: {
      languages: {
        'fr-CA': '/notre-eglise/affiliation',
        'en-CA': '/en/notre-eglise/affiliation',
      },
    },
    openGraph: {
      type: 'website',
      locale: validLocale === 'en' ? 'en_CA' : 'fr_CA',
      siteName: 'EDPD',
      title,
      description,
    },
  };
}

export default async function AffiliationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);

  const t = await getTranslations({
    locale: validLocale,
    namespace: 'ourChurch.affiliation',
  });

  return (
    <div className="min-h-full bg-[#FAF8F5]">
      {/* Editorial Header */}
      <header className="border-b border-stone-200 bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
            <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
              {t('eyebrow')}
            </p>
          </div>

          <h1 className="mt-4 font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-slate-950 sm:text-5xl">
            {t('title')}
          </h1>

          <p className="mt-4 border-l-2 border-amber-700/50 pl-4 font-serif text-sm text-slate-700 italic sm:text-base">
            {t('verse')}
          </p>

          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {t('subtitle')}
          </p>

          <div className="mt-6">
            <Link
              href="/notre-eglise/foi-et-principes"
              className="group inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#1E1B4B] uppercase underline-offset-4 transition hover:text-amber-800 hover:underline"
            >
              <BookOpen className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span>{t('readDoctrineLink')}</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </header>

      {/* Official Registration & Affiliation Form */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
        <AffiliationForm />
      </section>
    </div>
  );
}

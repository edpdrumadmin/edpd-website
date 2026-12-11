import { Suspense } from 'react';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { ContactPrayerForm } from '@/components/forms/ContactPrayerForm';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { getSiteSettings } from '@/sanity/lib/siteSettingsQueries';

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

  const title = metaT('contactTitle');
  const description = metaT('contactDescription');

  return {
    title,
    description,
    alternates: {
      languages: {
        'fr-CA': '/nous-contacter',
        'en-CA': '/en/nous-contacter',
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

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);

  const [t, siteSettings] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'contactPage' }),
    getSiteSettings(validLocale),
  ]);

  const officialFallbackAddress =
    validLocale === 'en'
      ? '480 Rue Lessard, Saint-Nicéphore, QC J2A 2C9'
      : '480, rue Lessard, Saint-Nicéphore, QC J2A 2C9';
  const churchAddress =
    siteSettings?.address?.trim() || officialFallbackAddress;
  const phone = siteSettings?.phone?.trim() || null;
  const telHref = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : null;
  const email = siteSettings?.email?.trim() || null;

  return (
    <div className="min-h-full bg-[#FAF8F5]">
      {/* Editorial Header + Church Coordinates */}
      <header className="border-b border-stone-200 bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
            <p className="text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
              {t('eyebrow')}
            </p>
          </div>

          <h1 className="mt-4 font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-slate-950 sm:text-5xl">
            {t('title')}
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {t('subtitle')}
          </p>

          {/* Compact Church Coordinates Strip */}
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-stone-200 pt-5 text-xs text-slate-600 sm:text-sm">
            <span className="inline-flex items-center gap-2 font-medium text-slate-900">
              <MapPin
                className="h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>{churchAddress}</span>
            </span>

            {phone &&
              (telHref ? (
                <a
                  href={telHref}
                  className="inline-flex items-center gap-1.5 text-slate-700 transition hover:text-[#1E1B4B]"
                >
                  <Phone
                    className="h-3.5 w-3.5 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <span>{phone}</span>
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Phone
                    className="h-3.5 w-3.5 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <span>{phone}</span>
                </span>
              ))}

            {email && (
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center gap-1.5 text-slate-700 transition hover:text-[#1E1B4B]"
              >
                <Mail
                  className="h-3.5 w-3.5 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <span>{email}</span>
              </a>
            )}

            <Link
              href="/nous-visiter#acces-itineraire"
              className="group inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.16em] text-[#1E1B4B] uppercase underline-offset-4 transition hover:text-amber-800 hover:underline"
            >
              <span>{t('directionsLink')}</span>
              <ArrowRight
                className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </header>

      {/* Two-Tab Editorial Contact & Prayer Form */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
        <Suspense
          fallback={
            <div className="h-96 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
          }
        >
          <ContactPrayerForm />
        </Suspense>
      </section>
    </div>
  );
}

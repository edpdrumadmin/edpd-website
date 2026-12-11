import type { Metadata } from 'next';
import Image from 'next/image';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  Baby,
  Car,
  Clock,
  HeartHandshake,
  Navigation,
  Shirt,
  Users,
} from 'lucide-react';
import { MapAndDirections } from '@/components/visit/MapAndDirections';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { resolveHeroMedia } from '@/sanity/lib/heroImageHelper';
import { getSiteSettings } from '@/sanity/lib/siteSettingsQueries';
import type { VisitExpectation, VisitServiceTime } from '@/sanity/lib/types';
import { getVisitPage } from '@/sanity/lib/visitPageQueries';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  const [metaT, visitData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'metadata' }),
    getVisitPage(validLocale),
  ]);

  const title = visitData?.title?.trim()
    ? `${visitData.title.trim()} | EDPD`
    : metaT('visitTitle');
  const description =
    visitData?.subtitle?.trim() || metaT('visitDescription');

  return {
    title,
    description,
    alternates: {
      languages: {
        'fr-CA': '/nous-visiter',
        'en-CA': '/en/nous-visiter',
      },
    },
    openGraph: {
      type: 'website',
      locale: validLocale === 'en' ? 'en_CA' : 'fr_CA',
      siteName: 'EDPD',
      title,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

const EXPECTATION_ICONS = [HeartHandshake, Shirt, Baby, Users] as const;

export default async function VisitPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);

  const [t, visitData, siteSettings] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'visit' }),
    getVisitPage(validLocale),
    getSiteSettings(validLocale),
  ]);

  const defaultOfficialAddress =
    validLocale === 'en'
      ? '480 Rue Lessard, Saint-Nicéphore, QC J2A 2C9'
      : '480, rue Lessard, Saint-Nicéphore, QC J2A 2C9';

  const title = visitData?.title?.trim() || t('defaultTitle');
  const subtitle = visitData?.subtitle?.trim() || t('defaultSubtitle');
  const venueName =
    visitData?.venueName?.trim() ||
    siteSettings?.churchName?.trim() ||
    t('defaultVenueName');
  const address =
    siteSettings?.address?.trim() ||
    visitData?.address?.trim() ||
    defaultOfficialAddress;
  const accessNote = visitData?.accessNote?.trim() || null;
  const parkingNote = siteSettings?.parkingNote?.trim() || null;

  const serviceTimes: VisitServiceTime[] =
    visitData?.serviceTimes && visitData.serviceTimes.length > 0
      ? visitData.serviceTimes
      : siteSettings?.sundaySchedule?.trim()
        ? [
            {
              day: '',
              time: siteSettings.sundaySchedule.trim(),
              label: t('defaultServiceLabel'),
            },
          ]
        : [
            {
              day: t('defaultDay'),
              time: t('defaultTime'),
              label: t('defaultServiceLabel'),
            },
          ];

  const expectations: VisitExpectation[] =
    visitData?.expectations && visitData.expectations.length > 0
      ? visitData.expectations
      : [
          {
            title: t('defaultExpectations.atmosphereTitle'),
            description: t('defaultExpectations.atmosphereDescription'),
          },
          {
            title: t('defaultExpectations.attireTitle'),
            description: t('defaultExpectations.attireDescription'),
          },
          {
            title: t('defaultExpectations.childrenTitle'),
            description: t('defaultExpectations.childrenDescription'),
          },
        ];

  const mapsUrl =
    siteSettings?.googleMapsUrl?.trim() ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const embedUrl =
    visitData?.googleMapsEmbedUrl?.trim() ||
    `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  const heroMedia = resolveHeroMedia(visitData?.heroImage);

  return (
    <div className="min-h-full bg-white">
      {/* Editorial Cinema Photo Hero */}
      <section className="relative flex min-h-[48vh] items-center overflow-hidden bg-[#14122E] text-white lg:min-h-[56vh]">
        {heroMedia && (
          <Image
            src={heroMedia.url}
            alt={title}
            fill
            priority
            unoptimized={heroMedia.isGif}
            sizes="100vw"
            className={`object-cover ${heroMedia.isGif ? '' : 'animate-ken-burns'}`}
            style={{ objectPosition: heroMedia.objectPosition }}
          />
        )}

        <div
          aria-hidden="true"
          className={
            heroMedia
              ? 'absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-slate-950/25'
              : 'absolute inset-0 bg-gradient-to-br from-[#14122E] via-[#1E1B4B] to-[#312E81]'
          }
        />

        <div className="relative mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-amber-300/70" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.22em] text-amber-300 uppercase">
                {t('eyebrow')}
              </p>
            </div>

            <h1 className="mt-4 font-serif text-4xl leading-[1.06] font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {title}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed font-light text-slate-100/90 sm:text-lg">
              {subtitle}
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a
                href="#acces-itineraire"
                className="group inline-flex items-center justify-center gap-2 rounded-sm border border-white bg-white px-7 py-3 text-sm font-medium tracking-wide text-[#14122E] transition-colors hover:bg-stone-100"
              >
                <span>{t('heroCtaLocation')}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-brand-hero-glass group"
              >
                <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('heroCtaMaps')}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Open Location & Map Section */}
      <section
        id="acces-itineraire"
        aria-labelledby="map-section-heading"
        className="scroll-mt-24 bg-white py-16 lg:py-24"
      >
        <span id="carte-acces" className="scroll-mt-24" aria-hidden="true" />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                {t('mapSectionEyebrow')}
              </p>
            </div>
            <h2
              id="map-section-heading"
              className="mt-3 font-serif text-3xl leading-[1.12] font-semibold tracking-tight text-slate-950 sm:text-4xl"
            >
              {t('mapSectionTitle')}
            </h2>
          </div>

          <MapAndDirections
            venueName={venueName}
            address={address}
            accessNote={accessNote}
            parkingNote={parkingNote}
            kidsInfoLabel={t('kidsInfoLabel')}
            kidsInfoDescription={t('kidsInfoDescription')}
            phone={siteSettings?.phone}
            email={siteSettings?.email}
            serviceTimes={serviceTimes}
            mapsUrl={mapsUrl}
            embedUrl={embedUrl}
          />

          {/* Understated Editorial First-Sunday Practical Highlights */}
          <div className="mt-14 grid grid-cols-1 divide-y divide-stone-200 border-t border-stone-200 pt-10 md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="flex items-start gap-3.5 py-5 first:pt-0 last:pb-0 md:px-7 md:py-0 md:first:pl-0 md:last:pr-0">
              <Car
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1E1B4B]"
                aria-hidden="true"
              />
              <div>
                <p className="font-serif text-base font-semibold tracking-tight text-slate-950">
                  {t('practicalHighlights.parkingTitle')}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {parkingNote || t('practicalHighlights.parkingDescription')}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 py-5 first:pt-0 last:pb-0 md:px-7 md:py-0 md:first:pl-0 md:last:pr-0">
              <Baby
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div>
                <p className="font-serif text-base font-semibold tracking-tight text-slate-950">
                  {t('practicalHighlights.kidsTitle')}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {t('practicalHighlights.kidsDescription')}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 py-5 first:pt-0 last:pb-0 md:px-7 md:py-0 md:first:pl-0 md:last:pr-0">
              <Clock
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div>
                <p className="font-serif text-base font-semibold tracking-tight text-slate-950">
                  {t('practicalHighlights.welcomeTitle')}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {t('practicalHighlights.welcomeDescription')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Warm Ivory Editorial "What to Expect" Section */}
      <section
        aria-labelledby="expectations-heading"
        className="border-t border-stone-200 bg-[#FAF8F5] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                {t('expectationsEyebrow')}
              </p>
            </div>
            <h2
              id="expectations-heading"
              className="mt-3 font-serif text-3xl leading-[1.12] font-semibold tracking-tight text-slate-950 sm:text-4xl"
            >
              {t('expectationsTitle')}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              {t('expectationsSubtitle')}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 divide-y divide-stone-200 border-t border-stone-200 pt-10 md:grid-cols-3 md:divide-x md:divide-y-0">
            {expectations.map((item, index) => {
              const Icon = EXPECTATION_ICONS[index % EXPECTATION_ICONS.length];

              return (
                <article
                  key={item._key || `${item.title}-${index}`}
                  className="py-6 first:pt-0 last:pb-0 md:px-8 md:py-0 md:first:pl-0 md:last:pr-0"
                >
                  <Icon
                    className="h-5 w-5 text-amber-700"
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 font-serif text-xl font-semibold tracking-tight text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Discreet Editorial Link to Dedicated Contact Page */}
      <section className="border-t border-stone-200 bg-white py-10 sm:py-12">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2.5 gap-y-2 px-4 text-center text-sm sm:px-6 sm:text-base">
          <span className="text-slate-600">{t('contactQuestionPrompt')}</span>
          <Link
            href="/nous-contacter"
            className="group inline-flex items-center gap-1.5 font-medium text-[#1E1B4B] underline-offset-4 transition hover:text-amber-800 hover:underline"
          >
            <span>{t('contactQuestionLink')}</span>
            <ArrowRight
              className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>
    </div>
  );
}

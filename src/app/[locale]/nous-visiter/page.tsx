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
  MapPin,
  Navigation,
  Shirt,
  Users,
} from 'lucide-react';
import { MapAndDirections } from '@/components/visit/MapAndDirections';
import { routing, type AppLocale } from '@/i18n/routing';
import { resolveHeroMedia } from '@/sanity/lib/heroImageHelper';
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

  const [t, visitData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'visit' }),
    getVisitPage(validLocale),
  ]);

  const title = visitData?.title?.trim() || t('defaultTitle');
  const subtitle = visitData?.subtitle?.trim() || t('defaultSubtitle');
  const venueName = visitData?.venueName?.trim() || t('defaultVenueName');
  const address = visitData?.address?.trim() || t('defaultAddress');
  const accessNote = visitData?.accessNote?.trim() || null;

  const serviceTimes: VisitServiceTime[] =
    visitData?.serviceTimes && visitData.serviceTimes.length > 0
      ? visitData.serviceTimes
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

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const embedUrl =
    visitData?.googleMapsEmbedUrl?.trim() ||
    `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  const heroMedia = resolveHeroMedia(visitData?.heroImage);

  const BENTO_SLOT_STYLES = [
    {
      span: 'md:col-span-7',
      cardClass:
        'bg-gradient-to-br from-[#1E1B4B] to-[#312E81] text-white border-transparent shadow-sm',
      icon: HeartHandshake,
      iconClass: 'bg-white/15 text-amber-300 ring-1 ring-white/20',
      titleClass: 'text-white',
      descClass: 'text-indigo-100/90',
    },
    {
      span: 'md:col-span-5',
      cardClass:
        'bg-white text-slate-900 border-slate-200/80 shadow-xs hover:border-indigo-200/80',
      icon: Shirt,
      iconClass: 'bg-indigo-50 text-[#312E81] ring-1 ring-indigo-100',
      titleClass: 'text-slate-900',
      descClass: 'text-slate-600',
    },
    {
      span: 'md:col-span-8',
      cardClass:
        'bg-gradient-to-br from-amber-50 via-amber-50/80 to-orange-50/70 text-slate-900 border-amber-200/80 shadow-xs',
      icon: Baby,
      iconClass: 'bg-[#D97706]/15 text-[#B45309] ring-1 ring-[#D97706]/25',
      titleClass: 'text-slate-900',
      descClass: 'text-slate-700',
    },
  ] as const;

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      {/* Immersive Hero */}
      <section className="relative flex min-h-[58vh] items-center overflow-hidden bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#3730A3] text-white lg:min-h-[64vh]">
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
              ? 'absolute inset-0 bg-gradient-to-tr from-slate-950/90 via-slate-950/65 to-indigo-950/50'
              : 'absolute inset-0 bg-gradient-to-tr from-slate-950/45 via-transparent to-indigo-950/30'
          }
        />

        <div className="relative mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] text-amber-200 uppercase backdrop-blur-md">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#DC2626]"
                aria-hidden="true"
              />
              <span>{t('eyebrow')}</span>
            </span>

            <h1 className="mt-4 text-3xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-5xl">
              {title}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-100/95 sm:text-lg">
              {subtitle}
            </p>

            {/* Service times + 2 Highlight Pills right at the top */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {serviceTimes.map((slot, index) => (
                <div
                  key={slot._key || `${slot.day}-${slot.time}-${index}`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md sm:text-sm"
                >
                  <Clock
                    className="h-4 w-4 shrink-0 text-amber-300"
                    aria-hidden="true"
                  />
                  <span>
                    {slot.label} — {slot.day} {slot.time}
                  </span>
                </div>
              ))}

              <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-300/20 px-4 py-2 text-xs font-semibold text-amber-100 backdrop-blur-md sm:text-sm">
                <Baby
                  className="h-4 w-4 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>{t('kidsPill')}</span>
              </span>

              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md sm:text-sm">
                <Car
                  className="h-4 w-4 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>{t('parkingPill')}</span>
              </span>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#carte-acces" className="btn-brand-primary group">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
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
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Location & Map Section */}
      <section
        id="carte-acces"
        aria-labelledby="map-section-heading"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 lg:py-16"
      >
        <div className="mb-6">
          <p className="text-[11px] font-bold tracking-[0.2em] text-[#D97706] uppercase">
            {t('mapSectionEyebrow')}
          </p>
          <h2
            id="map-section-heading"
            className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            {t('mapSectionTitle')}
          </h2>
        </div>

        <MapAndDirections
          venueName={venueName}
          address={address}
          accessNote={accessNote}
          serviceTimes={serviceTimes}
          mapsUrl={mapsUrl}
          embedUrl={embedUrl}
        />
      </section>

      {/* Asymmetric Bento Expectations Section */}
      <section
        aria-labelledby="expectations-heading"
        className="mx-auto max-w-6xl px-4 pb-16 sm:px-6"
      >
        <div className="mb-6 max-w-2xl">
          <p className="text-[11px] font-bold tracking-[0.2em] text-[#312E81] uppercase">
            {t('expectationsEyebrow')}
          </p>
          <h2
            id="expectations-heading"
            className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            {t('expectationsTitle')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            {t('expectationsSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {expectations.map((item, index) => {
            const slot = BENTO_SLOT_STYLES[index % BENTO_SLOT_STYLES.length];
            const Icon = index === 2 ? Baby : slot.icon;

            return (
              <article
                key={item._key || `${item.title}-${index}`}
                className={`flex flex-col justify-between rounded-3xl border p-6 transition sm:p-8 ${slot.span} ${slot.cardClass}`}
              >
                <div>
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${slot.iconClass}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3
                    className={`mt-4 text-xl font-extrabold tracking-tight ${slot.titleClass}`}
                  >
                    {item.title}
                  </h3>
                  <p
                    className={`mt-2.5 text-sm leading-relaxed sm:text-[15px] ${slot.descClass}`}
                  >
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}

          {/* Complementary 4-column Free Parking Bento Tile */}
          <article className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8 md:col-span-4">
            <div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626] ring-1 ring-red-100">
                <Car className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900">
                {t('parkingCardTitle')}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                {t('parkingCardNote')}
              </p>
            </div>

            <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#312E81]">
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('kidsCardTitle')}</span>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}

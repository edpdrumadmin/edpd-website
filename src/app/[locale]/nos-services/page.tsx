import type { Metadata } from 'next';
import Image from 'next/image';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isImageWithAsset } from '@sanity/image-url';
import {
  ArrowRight,
  Baby,
  BookOpen,
  Car,
  Clock,
  ExternalLink,
  MapPin,
  Radio,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { urlFor } from '@/sanity/lib/image';
import { getServicesPage } from '@/sanity/lib/servicesPageQueries';
import type { ServiceFormat, ServiceItem } from '@/sanity/lib/types';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  const [metaT, pageData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'metadata' }),
    getServicesPage(validLocale),
  ]);

  const title = pageData?.heroTitle?.trim()
    ? `${pageData.heroTitle.trim()} | EDPD`
    : metaT('servicesTitle');
  const description =
    pageData?.heroSubtitle?.trim() || metaT('servicesDescription');

  return {
    title,
    description,
    alternates: {
      languages: {
        'fr-CA': '/nos-services',
        'en-CA': '/en/nos-services',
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

function getFormatVisuals(format: ServiceFormat) {
  switch (format) {
    case 'online':
      return {
        icon: Video,
        badgeClass: 'bg-sky-50 text-sky-900 ring-1 ring-sky-200/80',
        iconBoxClass: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/70',
      };
    case 'hybrid':
      return {
        icon: Radio,
        badgeClass: 'bg-indigo-50 text-[#312E81] ring-1 ring-indigo-200/80',
        iconBoxClass: 'bg-indigo-50 text-[#312E81] ring-1 ring-indigo-100',
      };
    case 'in_person':
    default:
      return {
        icon: Users,
        badgeClass: 'bg-amber-50 text-[#B45309] ring-1 ring-amber-200/80',
        iconBoxClass: 'bg-red-50 text-[#DC2626] ring-1 ring-red-100',
      };
  }
}

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);

  const [t, pageData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'services' }),
    getServicesPage(validLocale),
  ]);

  const heroTitle = pageData?.heroTitle?.trim() || t('defaultTitle');
  const heroSubtitle = pageData?.heroSubtitle?.trim() || t('defaultSubtitle');
  const heroImageUrl = isImageWithAsset(pageData?.heroImage)
    ? urlFor(pageData.heroImage).width(1920).quality(82).auto('format').url()
    : null;

  const services: ServiceItem[] =
    pageData?.services && pageData.services.length > 0
      ? pageData.services
      : [
          {
            _key: 'default-sunday',
            title: t('defaults.sundayTitle'),
            schedule: t('defaults.sundaySchedule'),
            subSchedule: t('defaults.sundaySubSchedule'),
            format: 'in_person',
            locationOrPlatform: t('defaults.sundayLocation'),
            description: t('defaults.sundayDescription'),
            highlight: true,
          },
          {
            _key: 'default-prayer',
            title: t('defaults.prayerTitle'),
            schedule: t('defaults.prayerSchedule'),
            format: 'online',
            locationOrPlatform: t('defaults.prayerLocation'),
            description: t('defaults.prayerDescription'),
            highlight: false,
          },
          {
            _key: 'default-youth',
            title: t('defaults.youthTitle'),
            schedule: t('defaults.youthSchedule'),
            format: 'in_person',
            locationOrPlatform: t('defaults.youthLocation'),
            description: t('defaults.youthDescription'),
            highlight: false,
          },
        ];

  const nonHighlightIndices = services.reduce<Map<number, number>>(
    (map, item, idx) => {
      if (!item.highlight) {
        map.set(idx, map.size);
      }
      return map;
    },
    new Map(),
  );

  const nonHighlightTotal = nonHighlightIndices.size;

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      {/* Full-width Hero Banner */}
      <section className="relative flex min-h-[46vh] w-full items-center overflow-hidden bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#3730A3] text-white sm:min-h-[54vh]">
        {heroImageUrl && (
          <Image
            src={heroImageUrl}
            alt={heroTitle}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        )}

        <div
          aria-hidden="true"
          className={
            heroImageUrl
              ? 'absolute inset-0 bg-gradient-to-tr from-slate-950/85 via-slate-950/60 to-indigo-950/55'
              : 'absolute inset-0 bg-gradient-to-tr from-slate-950/45 via-transparent to-indigo-950/30'
          }
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#D97706]/20 blur-3xl"
        />

        <div className="relative mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3.5 py-1 text-[11px] font-bold tracking-[0.18em] text-amber-200 uppercase backdrop-blur-md">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#DC2626]"
                aria-hidden="true"
              />
              <span>{t('eyebrow')}</span>
            </span>

            <h1 className="mt-4 text-4xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {heroTitle}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-100/90 sm:text-lg">
              {heroSubtitle}
            </p>

            {/* Discreet reminder of the 2 key visitor pills */}
            <div className="mt-6 flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-300/16 px-4 py-1.5 text-xs font-semibold text-amber-100 backdrop-blur-md sm:text-sm">
                <Baby
                  className="h-4 w-4 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>{t('kidsPill')}</span>
              </span>

              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md sm:text-sm">
                <Car
                  className="h-4 w-4 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>{t('parkingPill')}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Asymmetric Bento Services Grid */}
      <section
        aria-labelledby="services-grid-heading"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16"
      >
        <div className="mb-8">
          <p className="text-[11px] font-bold tracking-[0.2em] text-[#D97706] uppercase">
            {t('sectionEyebrow')}
          </p>
          <h2
            id="services-grid-heading"
            className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            {t('sectionTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {services.map((service, index) => {
            const formatKey: ServiceFormat =
              service.format === 'online' || service.format === 'hybrid'
                ? service.format
                : 'in_person';
            const formatLabel = t(`format.${formatKey}`);

            if (service.highlight) {
              return (
                <article
                  key={service._key || `${service.title}-${index}`}
                  className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#3730A3] p-6 text-white shadow-sm sm:p-8 lg:col-span-12 lg:p-10"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-[#D97706]/20 blur-3xl"
                  />

                  <div className="relative grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
                    <div className="lg:col-span-7">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-300/18 px-3 py-1 text-xs font-bold text-amber-200">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{formatLabel}</span>
                        </span>
                        {service.locationOrPlatform && (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-indigo-100">
                            <MapPin
                              className="h-3.5 w-3.5 text-amber-300"
                              aria-hidden="true"
                            />
                            <span>{service.locationOrPlatform}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                        {service.title}
                      </h3>

                      {service.description && (
                        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-indigo-100/90 sm:text-base">
                          {service.description}
                        </p>
                      )}

                      {service.meetingUrl && (
                        <div className="mt-6">
                          <a
                            href={service.meetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-brand-hero-glass group"
                          >
                            <Video className="h-4 w-4 text-amber-300" aria-hidden="true" />
                            <span>{t('joinOnline')}</span>
                            <ExternalLink
                              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 lg:col-span-5">
                      <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-300/20 text-amber-300 ring-1 ring-amber-300/30">
                            <Clock className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-[11px] font-bold tracking-[0.16em] text-amber-200 uppercase">
                              {formatLabel}
                            </p>
                            <p className="mt-0.5 text-base font-extrabold text-white sm:text-lg">
                              {service.schedule}
                            </p>
                          </div>
                        </div>
                      </div>

                      {service.subSchedule && (
                        <div className="rounded-2xl border border-amber-300/40 bg-gradient-to-r from-amber-400/20 to-orange-400/15 p-4 backdrop-blur-md">
                          <div className="flex items-start gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-300 text-[#1E1B4B]">
                              <BookOpen className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold tracking-[0.14em] text-amber-200 uppercase">
                                {t('sundaySchoolBadge')}
                              </p>
                              <p className="mt-0.5 text-sm font-semibold text-white">
                                {service.subSchedule}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/8 px-4 py-3 text-xs font-medium text-indigo-100">
                        <Baby
                          className="h-4 w-4 shrink-0 text-amber-300"
                          aria-hidden="true"
                        />
                        <span>{t('kidsIncludedNote')}</span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            }

            const visuals = getFormatVisuals(formatKey);
            const FormatIcon = visuals.icon;
            const regularPos = nonHighlightIndices.get(index) ?? 0;
            const isLastOddSingle =
              nonHighlightTotal % 2 === 1 &&
              regularPos === nonHighlightTotal - 1;
            const spanClass = isLastOddSingle
              ? 'lg:col-span-12'
              : regularPos % 4 === 0 || regularPos % 4 === 3
                ? 'lg:col-span-7'
                : 'lg:col-span-5';

            return (
              <article
                key={service._key || `${service.title}-${index}`}
                className={`group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200/90 hover:shadow-md sm:p-8 ${spanClass}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${visuals.iconBoxClass}`}
                    >
                      <FormatIcon className="h-5 w-5" aria-hidden="true" />
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${visuals.badgeClass}`}
                      >
                        {formatLabel}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                    {service.title}
                  </h3>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-800 sm:text-sm">
                      <Clock
                        className="h-3.5 w-3.5 text-[#312E81]"
                        aria-hidden="true"
                      />
                      <span>{service.schedule}</span>
                    </span>

                    {service.locationOrPlatform && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
                        <MapPin
                          className="h-3.5 w-3.5 text-[#D97706]"
                          aria-hidden="true"
                        />
                        <span>{service.locationOrPlatform}</span>
                      </span>
                    )}
                  </div>

                  {service.subSchedule && (
                    <p className="mt-3 rounded-xl border border-amber-200/70 bg-amber-50/70 px-3.5 py-2 text-xs font-semibold text-amber-950">
                      {service.subSchedule}
                    </p>
                  )}

                  {service.description && (
                    <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                      {service.description}
                    </p>
                  )}
                </div>

                {service.meetingUrl && (
                  <div className="mt-6 pt-2">
                    <a
                      href={service.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-brand-primary group/btn"
                    >
                      <Video className="h-4 w-4" aria-hidden="true" />
                      <span>{t('joinOnline')}</span>
                      <ExternalLink
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Bottom Visit CTA Banner */}
        <aside className="mt-10 flex flex-col gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold tracking-[0.2em] text-[#DC2626] uppercase">
              {t('visitCtaEyebrow')}
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {t('visitCtaTitle')}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {t('visitCtaDescription')}
            </p>
          </div>

          <Link
            href="/nous-visiter"
            className="btn-brand-primary group shrink-0"
          >
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('visitCtaButton')}</span>
            <ArrowRight
              className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </aside>
      </section>
    </div>
  );
}

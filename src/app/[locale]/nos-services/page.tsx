import type { Metadata } from 'next';
import Image from 'next/image';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Lock,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import { HeroBackgroundSlideshow } from '@/components/services/HeroBackgroundSlideshow';
import { OnlineAccessBox } from '@/components/services/OnlineAccessBox';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import {
  resolveHeroMedia,
  type ResolvedHeroMedia,
} from '@/sanity/lib/heroImageHelper';
import { getServicesPage } from '@/sanity/lib/servicesPageQueries';
import { getSiteSettings } from '@/sanity/lib/siteSettingsQueries';
import type { ServiceFormat, ServiceItem } from '@/sanity/lib/types';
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

function normalizeServiceFormat(format?: string | null): ServiceFormat {
  if (
    format === 'online' ||
    format === 'hybrid' ||
    format === 'home_prayer'
  ) {
    return format;
  }
  return 'in_person';
}

function normalizeContactHref(raw?: string | null): {
  href: string;
  isExternal: boolean;
} | null {
  const value = raw?.trim();
  if (!value) return null;

  if (/^https?:\/\//i.test(value)) {
    return { href: value, isExternal: true };
  }

  if (/^(tel:|mailto:)/i.test(value)) {
    return { href: value, isExternal: false };
  }

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return { href: `mailto:${value}`, isExternal: false };
  }

  const phoneDigits = value.replace(/[^\d+]/g, '');
  if (phoneDigits.length >= 7) {
    return { href: `tel:${phoneDigits}`, isExternal: false };
  }

  return null;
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

  const [t, pageData, siteSettings, visitData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'services' }),
    getServicesPage(validLocale),
    getSiteSettings(validLocale),
    getVisitPage(validLocale),
  ]);

  const officialFallbackAddress =
    validLocale === 'en'
      ? '480 Rue Lessard, Saint-Nicéphore, QC J2A 2C9'
      : '480, rue Lessard, Saint-Nicéphore, QC J2A 2C9';
  const churchAddress =
    siteSettings?.address?.trim() ||
    visitData?.address?.trim() ||
    officialFallbackAddress;

  const heroTitle = pageData?.heroTitle?.trim() || t('defaultTitle');
  const heroSubtitle = pageData?.heroSubtitle?.trim() || t('defaultSubtitle');
  const resolvedGallery = (pageData?.heroImages ?? [])
    .map((img) => resolveHeroMedia(img))
    .filter((item): item is ResolvedHeroMedia => item !== null);
  const singleFallbackMedia = resolveHeroMedia(pageData?.heroImage);
  const heroMedias: ResolvedHeroMedia[] =
    resolvedGallery.length > 0
      ? resolvedGallery
      : singleFallbackMedia
        ? [singleFallbackMedia]
        : [];
  const hasHeroMedia = heroMedias.length > 0;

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
            onlinePlatform: 'gotomeeting',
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
          {
            _key: 'default-home-prayer',
            title: t('defaults.homePrayerTitle'),
            schedule: t('defaults.homePrayerSchedule'),
            format: 'home_prayer',
            locationOrPlatform: t('defaults.homePrayerLocation'),
            description: t('defaults.homePrayerDescription'),
            highlight: false,
          },
        ];

  const highlightedServices = services.filter((item) => Boolean(item.highlight));
  const regularServices = services.filter((item) => !item.highlight);

  return (
    <div className="min-h-full bg-[#FAF8F5]">
      {/* Editorial Full-width Cinema Hero */}
      <section className="relative flex min-h-[40vh] w-full items-center overflow-hidden bg-[#14122E] text-white sm:min-h-[46vh]">
        {heroMedias.length > 1 ? (
          <HeroBackgroundSlideshow images={heroMedias} alt={heroTitle} />
        ) : heroMedias.length === 1 ? (
          <Image
            src={heroMedias[0].url}
            alt={heroTitle}
            fill
            priority
            unoptimized={heroMedias[0].isGif}
            sizes="100vw"
            className={`object-cover ${heroMedias[0].isGif ? '' : 'animate-ken-burns'}`}
            style={{ objectPosition: heroMedias[0].objectPosition }}
          />
        ) : null}

        <div
          aria-hidden="true"
          className={
            hasHeroMedia
              ? 'absolute inset-0 z-10 bg-gradient-to-r from-slate-950/88 via-slate-950/55 to-slate-950/25'
              : 'absolute inset-0 z-10 bg-gradient-to-br from-[#14122E] via-[#1E1B4B] to-[#312E81]'
          }
        />

        <div className="relative z-20 mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-22">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-amber-300/70" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.22em] text-amber-300 uppercase">
                {t('eyebrow')}
              </p>
            </div>

            <h1 className="mt-4 font-serif text-4xl leading-[1.06] font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {heroTitle}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed font-light text-slate-100/90 sm:text-lg">
              {heroSubtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section
        aria-labelledby="services-list-heading"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24"
      >
        <div className="mb-10">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
            <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
              {t('sectionEyebrow')}
            </p>
          </div>
          <h2
            id="services-list-heading"
            className="mt-3 font-serif text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl"
          >
            {t('sectionTitle')}
          </h2>
        </div>

        {/* Highlighted Sunday Service Architectural Band */}
        {highlightedServices.length > 0 && (
          <div className="space-y-4">
            {highlightedServices.map((service, index) => {
              const formatKey = normalizeServiceFormat(service.format);
              const formatLabel = t(`format.${formatKey}`);
              const isHomePrayer = formatKey === 'home_prayer';
              const isOnlineFormat =
                formatKey === 'online' || formatKey === 'hybrid';
              const contactLink = normalizeContactHref(service.contactInfo);
              const showOnlineAccess =
                isOnlineFormat ||
                Boolean(
                  service.meetingUrl?.trim() ||
                    service.meetingId?.trim() ||
                    service.accessCode?.trim() ||
                    service.dialInPhone?.trim(),
                );

              return (
                <article
                  key={service._key || `highlight-${service.title}-${index}`}
                  className="rounded-sm border border-[#1E1B4B] bg-[#14122E] p-6 text-white sm:px-8 sm:py-8"
                >
                  <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
                    <div className="lg:col-span-7">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium tracking-[0.2em] text-amber-300 uppercase">
                        <span>{formatLabel}</span>
                        {service.locationOrPlatform && (
                          <>
                            <span className="text-white/30" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-slate-300">
                              {service.locationOrPlatform}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                        {service.title}
                      </h3>

                      {service.description && (
                        <p className="mt-3 max-w-2xl text-sm leading-relaxed font-light text-slate-200/90 sm:text-[15px]">
                          {service.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 border-t border-white/15 pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                      <div className="flex items-start gap-3">
                        <Clock
                          className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-base font-semibold tracking-wide text-white sm:text-lg">
                            {service.schedule}
                          </p>
                          {service.subSchedule && (
                            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-200">
                              <BookOpen
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{service.subSchedule}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {!isHomePrayer && formatKey !== 'online' && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-white/15 pt-3.5 text-xs text-slate-200">
                          <span className="inline-flex items-start gap-2">
                            <MapPin
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300"
                              aria-hidden="true"
                            />
                            <span>{churchAddress}</span>
                          </span>
                          <Link
                            href="/nous-visiter#acces-itineraire"
                            className="group inline-flex items-center gap-1 text-[11px] font-medium tracking-[0.18em] text-amber-300 uppercase underline-offset-4 transition hover:text-amber-200 hover:underline"
                          >
                            <span>{t('directions')}</span>
                            <ArrowRight
                              className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      )}

                      {showOnlineAccess && (
                        <OnlineAccessBox
                          onlinePlatform={service.onlinePlatform}
                          meetingUrl={service.meetingUrl}
                          meetingId={service.meetingId}
                          accessCode={service.accessCode}
                          dialInPhone={service.dialInPhone}
                          iosAppUrl={service.iosAppUrl}
                          androidAppUrl={service.androidAppUrl}
                          variant="dark"
                          compact
                        />
                      )}

                      {isHomePrayer && contactLink && (
                        <a
                          href={contactLink.href}
                          target={contactLink.isExternal ? '_blank' : undefined}
                          rel={
                            contactLink.isExternal
                              ? 'noopener noreferrer'
                              : undefined
                          }
                          className="btn-brand-hero-glass group w-full py-2.5 text-xs"
                        >
                          <MessageCircle
                            className="h-4 w-4 text-amber-300"
                            aria-hidden="true"
                          />
                          <span>{t('requestAddress')}</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Editorial Horizontal Hairline List for All Other Weekly Services */}
        {regularServices.length > 0 && (
          <div className="mt-10 divide-y divide-stone-200 border-y border-stone-200 bg-white">
            {regularServices.map((service, index) => {
              const formatKey = normalizeServiceFormat(service.format);
              const formatLabel = t(`format.${formatKey}`);
              const isHomePrayer = formatKey === 'home_prayer';
              const isOnlineFormat =
                formatKey === 'online' || formatKey === 'hybrid';
              const contactLink = normalizeContactHref(service.contactInfo);
              const showOnlineAccess =
                isOnlineFormat ||
                Boolean(
                  service.meetingUrl?.trim() ||
                    service.meetingId?.trim() ||
                    service.accessCode?.trim() ||
                    service.dialInPhone?.trim(),
                );

              return (
                <article
                  key={service._key || `service-row-${service.title}-${index}`}
                  className="flex flex-col gap-5 px-5 py-6 transition-colors hover:bg-[#FAF8F5]/70 sm:px-7 lg:flex-row lg:items-center lg:justify-between lg:gap-10"
                >
                  {/* Left: Editorial Meta + Serif Title + Description */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium tracking-[0.18em] uppercase">
                      <span className="text-amber-700">{formatLabel}</span>
                      <span className="text-stone-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#1E1B4B]">{service.schedule}</span>
                      {service.locationOrPlatform && (
                        <>
                          <span className="text-stone-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 tracking-normal text-slate-500 normal-case">
                            <MapPin
                              className="h-3 w-3 shrink-0 text-slate-400"
                              aria-hidden="true"
                            />
                            <span>{service.locationOrPlatform}</span>
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-2.5 font-serif text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
                      {service.title}
                    </h3>

                    {service.subSchedule && (
                      <p className="mt-1 text-xs font-medium text-amber-800">
                        {service.subSchedule}
                      </p>
                    )}

                    {service.description && (
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                        {service.description}
                      </p>
                    )}

                    {isHomePrayer && (
                      <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                        <Lock
                          className="h-3.5 w-3.5 shrink-0 text-amber-700"
                          aria-hidden="true"
                        />
                        <span>{t('homePrivacyNote')}</span>
                      </p>
                    )}
                  </div>

                  {/* Right: Compact Actions */}
                  {(showOnlineAccess || (isHomePrayer && contactLink)) && (
                    <div className="shrink-0 lg:max-w-md">
                      {showOnlineAccess && (
                        <OnlineAccessBox
                          onlinePlatform={service.onlinePlatform}
                          meetingUrl={service.meetingUrl}
                          meetingId={service.meetingId}
                          accessCode={service.accessCode}
                          dialInPhone={service.dialInPhone}
                          iosAppUrl={service.iosAppUrl}
                          androidAppUrl={service.androidAppUrl}
                          variant="light"
                          compact
                        />
                      )}

                      {isHomePrayer && contactLink && (
                        <div className={showOnlineAccess ? 'mt-3 lg:text-right' : ''}>
                          <a
                            href={contactLink.href}
                            target={contactLink.isExternal ? '_blank' : undefined}
                            rel={
                              contactLink.isExternal
                                ? 'noopener noreferrer'
                                : undefined
                            }
                            className="btn-brand-secondary px-4 py-2 text-xs"
                          >
                            <MessageCircle
                              className="h-3.5 w-3.5 text-amber-700"
                              aria-hidden="true"
                            />
                            <span>{t('requestAddress')}</span>
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Airy Editorial Bottom Visit Strip */}
        <aside className="mt-16 flex flex-col gap-6 border-t border-stone-200 pt-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                {t('visitCtaEyebrow')}
              </p>
            </div>
            <h2 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {t('visitCtaTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              {t('visitCtaDescription')}
            </p>
          </div>

          <Link
            href="/nous-visiter#acces-itineraire"
            className="btn-brand-primary group shrink-0"
          >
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

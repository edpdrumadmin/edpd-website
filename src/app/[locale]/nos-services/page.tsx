import type { Metadata } from 'next';
import Image from 'next/image';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Home,
  Lock,
  MapPin,
  MessageCircle,
  Radio,
  Users,
  Video,
} from 'lucide-react';
import { GoToLogo } from '@/components/services/GoToLogo';
import { HeroBackgroundSlideshow } from '@/components/services/HeroBackgroundSlideshow';
import { OnlineAccessBox } from '@/components/services/OnlineAccessBox';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import {
  resolveHeroMedia,
  type ResolvedHeroMedia,
} from '@/sanity/lib/heroImageHelper';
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

function getFormatVisuals(format: ServiceFormat) {
  switch (format) {
    case 'home_prayer':
      return {
        icon: Home,
        badgeClass: 'bg-amber-50 text-amber-900 border border-amber-200/80',
      };
    case 'online':
      return {
        icon: Video,
        badgeClass: 'bg-sky-50 text-sky-900 border border-sky-200/80',
      };
    case 'hybrid':
      return {
        icon: Radio,
        badgeClass: 'bg-indigo-50 text-[#312E81] border border-indigo-200/80',
      };
    case 'in_person':
    default:
      return {
        icon: Users,
        badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200/80',
      };
  }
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

  const [t, pageData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'services' }),
    getServicesPage(validLocale),
  ]);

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
    <div className="min-h-full bg-[#F8FAFC]">
      {/* Uncluttered Editorial Full-width Hero Banner */}
      <section className="relative flex min-h-[42vh] w-full items-center overflow-hidden bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#3730A3] text-white sm:min-h-[48vh]">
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
              ? 'absolute inset-0 z-10 bg-gradient-to-t from-slate-950/88 via-slate-950/55 to-slate-950/40'
              : 'absolute inset-0 z-10 bg-gradient-to-tr from-slate-950/45 via-transparent to-indigo-950/30'
          }
        />

        <div className="relative z-20 mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-22">
          <div className="max-w-3xl">
            <p className="text-xs font-bold tracking-[0.24em] text-amber-300 uppercase">
              {t('eyebrow')}
            </p>

            <h1 className="mt-4 text-4xl leading-[1.04] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {heroTitle}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-100/90 sm:text-lg">
              {heroSubtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section
        aria-labelledby="services-list-heading"
        className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20"
      >
        <div className="mb-8">
          <p className="text-xs font-bold tracking-[0.22em] text-[#312E81] uppercase">
            {t('sectionEyebrow')}
          </p>
          <h2
            id="services-list-heading"
            className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl"
          >
            {t('sectionTitle')}
          </h2>
        </div>

        {/* Highlighted Sunday Service Banner (Sleek & Compact) */}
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
                  className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#3730A3] p-6 text-white shadow-sm sm:px-8 sm:py-7"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -bottom-16 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl"
                  />

                  <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
                    <div className="lg:col-span-7">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-amber-200">
                        <span className="tracking-[0.16em] uppercase">
                          {formatLabel}
                        </span>
                        {service.locationOrPlatform && (
                          <>
                            <span className="text-white/35" aria-hidden="true">
                              •
                            </span>
                            <span className="inline-flex items-center gap-1 text-indigo-100/90">
                              <MapPin
                                className="h-3.5 w-3.5 text-amber-300"
                                aria-hidden="true"
                              />
                              <span>{service.locationOrPlatform}</span>
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                        {service.title}
                      </h3>

                      {service.description && (
                        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-indigo-100/90 sm:text-[15px]">
                          {service.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 lg:col-span-5">
                      <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-md">
                        <Clock
                          className="h-5 w-5 shrink-0 text-amber-300"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-base font-extrabold text-white sm:text-lg">
                            {service.schedule}
                          </p>
                          {service.subSchedule && (
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                              <BookOpen
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{service.subSchedule}</span>
                            </p>
                          )}
                        </div>
                      </div>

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

        {/* Condensed Modern Horizontal List for All Other Weekly Services */}
        {regularServices.length > 0 && (
          <div className="mt-7 divide-y divide-slate-200/80 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
            {regularServices.map((service, index) => {
              const formatKey = normalizeServiceFormat(service.format);
              const formatLabel = t(`format.${formatKey}`);
              const visuals = getFormatVisuals(formatKey);
              const FormatIcon = visuals.icon;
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
                  className="flex flex-col gap-4 p-5 transition-colors hover:bg-slate-50/60 sm:px-7 sm:py-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8"
                >
                  {/* Left: Meta + Title + Description */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${visuals.badgeClass}`}
                      >
                        <FormatIcon
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{formatLabel}</span>
                      </span>

                      {showOnlineAccess &&
                        (!service.onlinePlatform ||
                          service.onlinePlatform === 'gotomeeting') && (
                          <GoToLogo
                            variant="light"
                            size="sm"
                            className="rounded-full border border-slate-200/80 bg-white px-2.5 py-0.5 shadow-2xs"
                          />
                        )}

                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#312E81]">
                        <Clock
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{service.schedule}</span>
                      </span>

                      {service.locationOrPlatform && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                          <span>{service.locationOrPlatform}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl">
                      {service.title}
                    </h3>

                    {service.subSchedule && (
                      <p className="mt-1 text-xs font-semibold text-[#B45309]">
                        {service.subSchedule}
                      </p>
                    )}

                    {service.description && (
                      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
                        {service.description}
                      </p>
                    )}

                    {isHomePrayer && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-amber-800/90">
                        <Lock
                          className="h-3.5 w-3.5 shrink-0 text-[#B45309]"
                          aria-hidden="true"
                        />
                        <span>{t('homePrivacyNote')}</span>
                      </p>
                    )}
                  </div>

                  {/* Right: Compact Actions (Online Credentials + Apps OR Home Prayer Contact) */}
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
                            className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-amber-50/70 px-4 py-2 text-xs font-bold text-amber-950 transition hover:-translate-y-0.5 hover:bg-amber-100/80"
                          >
                            <MessageCircle
                              className="h-3.5 w-3.5 text-[#D97706]"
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
        <aside className="mt-14 flex flex-col gap-6 border-t border-slate-200/80 pt-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-bold tracking-[0.2em] text-[#DC2626] uppercase">
              {t('visitCtaEyebrow')}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">
              {t('visitCtaTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              {t('visitCtaDescription')}
            </p>
          </div>

          <Link
            href="/nous-visiter"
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

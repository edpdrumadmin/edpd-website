import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, Baby, Car, Heart, MapPin, Phone } from 'lucide-react';
import { type HeroSlideItem } from '@/components/home/HeroSlider';
import { HomeHeroAndEvents } from '@/components/home/SpecialEventsShowcase';
import { GoToLogo } from '@/components/services/GoToLogo';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import {
  resolveDefaultSpecialEvents,
  type ResolvedSpecialEvent,
} from '@/lib/specialEvents';
import { resolveHeroMedia } from '@/sanity/lib/heroImageHelper';
import { getHomePage } from '@/sanity/lib/homePageQueries';
import { getServicesPage } from '@/sanity/lib/servicesPageQueries';
import { getSiteSettings } from '@/sanity/lib/siteSettingsQueries';
import { getVisitPage } from '@/sanity/lib/visitPageQueries';

interface HomeServiceSummary {
  id: string;
  tag: string;
  title: string;
  schedule: string;
  subSchedule?: string | null;
  description?: string | null;
  isSunday?: boolean;
  isOnline?: boolean;
  onlinePlatform?: string | null;
  meetingId?: string | null;
  accessCode?: string | null;
  dialInPhone?: string | null;
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);

  const [t, tServices, homeData, servicesData, visitData, siteSettings] =
    await Promise.all([
      getTranslations({ locale: validLocale, namespace: 'home' }),
      getTranslations({ locale: validLocale, namespace: 'services' }),
      getHomePage(validLocale),
      getServicesPage(validLocale),
      getVisitPage(validLocale),
      getSiteSettings(validLocale),
    ]);

  /* 1. Hero Slides */
  const sanitySlides: HeroSlideItem[] = (homeData?.heroSlides ?? [])
    .filter((slide) => Boolean(slide?.title?.trim()))
    .map((slide, index) => {
      const media = resolveHeroMedia(slide.image);
      const mobileMedia = resolveHeroMedia(slide.mobileImage);
      const visibility =
        slide.visibility === 'desktop' || slide.visibility === 'mobile'
          ? slide.visibility
          : 'all';

      return {
        id: slide._key || `sanity-slide-${index}`,
        badge: slide.badge?.trim() || t('badge'),
        title: slide.title?.trim() || t('title'),
        subtitle: slide.subtitle?.trim() || null,
        ctaLabel: slide.ctaLabel?.trim() || null,
        ctaHref: slide.ctaHref?.trim() || null,
        visibility,
        imageUrl: media?.url ?? null,
        isGif: media?.isGif ?? false,
        objectPosition: media?.objectPosition ?? 'center',
        mobileImageUrl: mobileMedia?.url ?? null,
        mobileIsGif: mobileMedia?.isGif ?? false,
        mobileObjectPosition: mobileMedia?.objectPosition ?? 'center',
      };
    });

  const heroSlides: HeroSlideItem[] =
    sanitySlides.length > 0
      ? sanitySlides
      : [
          {
            id: 'default-welcome',
            badge: t('slider.slide1Badge'),
            title: t('slider.slide1Title'),
            subtitle: t('slider.slide1Subtitle'),
            ctaLabel: t('primaryCta'),
            ctaHref: '/nous-visiter',
          },
          {
            id: 'default-worship',
            badge: t('slider.slide2Badge'),
            title: t('slider.slide2Title'),
            subtitle: t('slider.slide2Subtitle'),
            ctaLabel: t('primaryCta'),
            ctaHref: '/nous-visiter',
          },
          {
            id: 'default-children',
            badge: t('slider.slide3Badge'),
            title: t('slider.slide3Title'),
            subtitle: t('slider.slide3Subtitle'),
            ctaLabel: t('primaryCta'),
            ctaHref: '/nous-visiter',
          },
          {
            id: 'default-local-project',
            badge: t('slider.slide4Badge'),
            title: t('slider.slide4Title'),
            subtitle: t('slider.slide4Subtitle'),
            ctaLabel: t('slider.slide4Cta'),
            ctaHref: '/don#projet-local',
          },
        ];

  /* 1b. Special Events / Featured Posters (with immediate fallback before first /admin save) */
  const hasStoredSpecialEvents = Array.isArray(homeData?.specialEvents);
  const specialEvents: ResolvedSpecialEvent[] = hasStoredSpecialEvents
    ? (homeData?.specialEvents ?? [])
        .filter((item) => Boolean(item?.title?.trim() && item?.expiresAt))
        .map((item, idx) => {
          const media = resolveHeroMedia(item.image);
          return {
            id: item._key || `special-event-${idx}`,
            isActive: item.isActive !== false,
            replaceHeroSlider: item.replaceHeroSlider !== false,
            theme: item.theme === 'nocturnal' ? 'nocturnal' : 'warm',
            badge: item.badge?.trim() || '',
            title: item.title?.trim() || '',
            description: item.description?.trim() || '',
            scripture: item.scripture?.trim() || null,
            location: item.location?.trim() || null,
            imageUrl: media?.url ?? null,
            imageIsGif: media?.isGif ?? false,
            imageObjectPosition: media?.objectPosition ?? '50% 50%',
            startDateTime: item.startDateTime?.trim() || null,
            endDateTime: item.endDateTime?.trim() || null,
            expiresAt: item.expiresAt?.trim() || '',
            ctaLabel: item.ctaLabel?.trim() || null,
            ctaHref: item.ctaHref?.trim() || null,
          };
        })
    : resolveDefaultSpecialEvents(validLocale);

  /* 2. Services Overview (up to 3 key weekly gatherings) */
  const formatLabels: Record<string, string> = {
    in_person: tServices('format.in_person'),
    online: tServices('format.online'),
    home_prayer: tServices('format.home_prayer'),
    hybrid: tServices('format.hybrid'),
  };

  const sanityServices = (servicesData?.services ?? []).filter(
    (s) => Boolean(s?.title?.trim() && s?.schedule?.trim()),
  );

  const featuredServices: HomeServiceSummary[] =
    sanityServices.length > 0
      ? sanityServices.slice(0, 3).map((item, idx) => ({
          id: item._key || `service-${idx}`,
          tag:
            formatLabels[item.format || 'in_person'] ||
            tServices('format.in_person'),
          title: item.title,
          schedule: item.schedule,
          subSchedule: item.subSchedule || null,
          description: item.description || null,
          isSunday:
            Boolean(item.highlight) ||
            /dimanche|sunday/i.test(`${item.title} ${item.schedule}`),
          isOnline:
            item.format === 'online' ||
            item.format === 'hybrid' ||
            Boolean(
              item.meetingId?.trim() ||
                item.accessCode?.trim() ||
                item.dialInPhone?.trim() ||
                item.meetingUrl?.trim(),
            ),
          onlinePlatform: item.onlinePlatform || null,
          meetingId: item.meetingId?.trim() || null,
          accessCode: item.accessCode?.trim() || null,
          dialInPhone: item.dialInPhone?.trim() || null,
        }))
      : [
          {
            id: 'default-sunday',
            tag: tServices('format.in_person'),
            title: tServices('defaults.sundayTitle'),
            schedule: tServices('defaults.sundaySchedule'),
            subSchedule: tServices('defaults.sundaySubSchedule'),
            description: tServices('defaults.sundayDescription'),
            isSunday: true,
          },
          {
            id: 'default-monday',
            tag: tServices('format.online'),
            title: tServices('defaults.prayerTitle'),
            schedule: tServices('defaults.prayerSchedule'),
            subSchedule: null,
            description: tServices('defaults.prayerDescription'),
            isOnline: true,
            onlinePlatform: 'gotomeeting',
          },
          {
            id: 'default-saturday',
            tag: tServices('format.online'),
            title: tServices('defaults.youthTitle'),
            schedule: tServices('defaults.youthSchedule'),
            subSchedule: null,
            description: tServices('defaults.youthDescription'),
            isOnline: true,
            onlinePlatform: 'gotomeeting',
          },
        ];

  /* 4. Official Address & Welcome Bar Data */
  const officialFallbackAddress =
    validLocale === 'en'
      ? '480 Rue Lessard, Saint-Nicéphore, QC J2A 2C9'
      : '480, rue Lessard, Saint-Nicéphore, QC J2A 2C9';
  const churchAddress =
    siteSettings?.address?.trim() ||
    visitData?.address?.trim() ||
    officialFallbackAddress;
  const sundayWelcomeSchedule =
    siteSettings?.sundayServiceTime?.trim() || t('welcomeBar.schedule');
  const sundayParkingNote =
    siteSettings?.parkingNote?.trim() || t('parkingPill');

  return (
    <div className="min-h-full bg-white">
      {/* 1. Cinema Hero Slider OR Active Special Event Hero Takeover + Welcome Bar + Secondary Events */}
      <HomeHeroAndEvents
        heroSlides={heroSlides}
        specialEvents={specialEvents}
        location={`EDPD — ${churchAddress}`}
        welcomeBar={
          <section
            aria-label={t('badge')}
            className="border-t border-white/15 bg-slate-950 text-white"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:py-4">
              {/* Official Address + Direct Directions Link */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 font-medium text-white">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-amber-300"
                    aria-hidden="true"
                  />
                  <span>{churchAddress}</span>
                </span>
                <Link
                  href="/nous-visiter#acces-itineraire"
                  className="group inline-flex items-center gap-1 text-[11px] font-medium tracking-[0.18em] text-amber-300 uppercase underline-offset-4 transition hover:text-amber-200 hover:underline"
                >
                  <span>{t('welcomeBar.directions')}</span>
                  <ArrowRight
                    className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>

              {/* Schedule · Children's Church · Free Parking · Prayer Request */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-white/10 pt-2.5 text-xs text-slate-300 lg:border-t-0 lg:pt-0">
                <span className="font-medium text-white">
                  {sundayWelcomeSchedule}
                </span>
                <span className="h-3.5 w-px bg-white/20" aria-hidden="true" />
                <span>{t('welcomeBar.kids')}</span>
                <span className="h-3.5 w-px bg-white/20" aria-hidden="true" />
                <span>{t('welcomeBar.parking')}</span>
                <span className="h-3.5 w-px bg-white/20" aria-hidden="true" />
                <Link
                  href="/nous-contacter?type=priere"
                  className="group inline-flex items-center gap-1.5 font-medium text-amber-300 underline-offset-4 transition hover:text-amber-200 hover:underline"
                >
                  <Heart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('welcomeBar.prayerRequest')}</span>
                  <ArrowRight
                    className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </section>
        }
      />

      {/* 2. Section "Nos Services" — Editorial 3-Column Grid + Centered CTA */}
      <section className="border-b border-stone-200 bg-[#FAF8F5] py-20 lg:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                {t('servicesSection.eyebrow')}
              </p>
            </div>
            <h2 className="mt-4 font-serif text-3xl leading-[1.12] font-semibold tracking-tight text-slate-950 sm:text-4xl lg:text-[42px]">
              {t('servicesSection.title')}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              {t('servicesSection.subtitle')}
            </p>
          </div>

          <div className="mt-12 overflow-hidden rounded-sm border border-stone-200 bg-white">
            <div className="grid grid-cols-1 divide-y divide-stone-200 md:grid-cols-3 md:divide-x md:divide-y-0">
              {featuredServices.map((service) => (
                <article
                  key={service.id}
                  className="flex flex-col p-6 sm:p-8"
                >
                  <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                    {service.tag}
                  </p>

                  <h3 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-slate-950">
                    {service.title}
                  </h3>

                  <p className="mt-2 text-sm font-semibold text-[#1E1B4B]">
                    {service.schedule}
                  </p>

                  {service.subSchedule && (
                    <p className="mt-1 text-xs font-medium text-amber-800">
                      {service.subSchedule}
                    </p>
                  )}

                  {service.isSunday && (
                    <div className="mt-3.5 space-y-2 border-t border-stone-200/80 pt-3.5">
                      <p className="flex items-start gap-2 text-xs font-medium text-slate-700">
                        <MapPin
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700"
                          aria-hidden="true"
                        />
                        <span>{churchAddress}</span>
                      </p>
                      <p className="flex items-start gap-2 text-xs font-medium text-slate-700">
                        <Baby
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700"
                          aria-hidden="true"
                        />
                        <span>{t('servicesSection.kidsServiceNote')}</span>
                      </p>
                      <p className="flex items-start gap-2 text-xs font-medium text-slate-700">
                        <Car
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1E1B4B]"
                          aria-hidden="true"
                        />
                        <span>{sundayParkingNote}</span>
                      </p>
                    </div>
                  )}

                  {service.isOnline && (
                    <div className="mt-3.5 space-y-1.5 border-t border-stone-200/80 pt-3.5 text-xs text-slate-600">
                      {(!service.onlinePlatform ||
                        service.onlinePlatform === 'gotomeeting') && (
                        <div>
                          <GoToLogo variant="light" size="sm" />
                        </div>
                      )}
                      {(service.meetingId || service.accessCode) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          {service.meetingId && (
                            <span className="inline-flex items-center gap-1">
                              <span className="text-slate-500">ID :</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {service.meetingId}
                              </span>
                              <CopyValueButton
                                value={service.meetingId}
                                variant="light"
                              />
                            </span>
                          )}
                          {service.accessCode && (
                            <span className="inline-flex items-center gap-1">
                              <span className="text-slate-500">Code :</span>
                              <span className="font-mono font-semibold text-slate-900">
                                {service.accessCode}
                              </span>
                              <CopyValueButton
                                value={service.accessCode}
                                variant="light"
                              />
                            </span>
                          )}
                        </div>
                      )}
                      {service.dialInPhone && (
                        <div className="flex flex-wrap items-center gap-1">
                          <Phone
                            className="h-3.5 w-3.5 shrink-0 text-[#1E1B4B]"
                            aria-hidden="true"
                          />
                          <span className="text-slate-500">
                            {tServices('dialInShortLabel')}
                          </span>
                          <a
                            href={`tel:${service.dialInPhone.replace(/[^\d+]/g, '')}`}
                            className="font-mono font-semibold text-slate-900 underline-offset-2 transition hover:text-[#1E1B4B] hover:underline"
                          >
                            {service.dialInPhone}
                          </a>
                          <CopyValueButton
                            value={service.dialInPhone}
                            variant="light"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {service.description && (
                    <p className="mt-4 text-sm leading-relaxed text-slate-600">
                      {service.description}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>

          <div className="mt-10 flex justify-center">
            <Link href="/nos-services" className="btn-brand-secondary group">
              <span>{t('servicesSection.cta')}</span>
              <ArrowRight
                className="h-4 w-4 text-slate-700 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Final Editorial Invitation Band */}
      <section className="bg-[#14122E] py-20 text-white lg:py-28">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <div className="flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-amber-300/60" aria-hidden="true" />
            <p className="text-[11px] font-medium tracking-[0.22em] text-amber-300 uppercase">
              {t('finalCta.eyebrow')}
            </p>
            <span className="h-px w-8 bg-amber-300/60" aria-hidden="true" />
          </div>

          <h2 className="mt-5 font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-white sm:text-5xl">
            {t('finalCta.title')}
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed font-light text-slate-200/90 sm:text-lg">
            {t('finalCta.subtitle')}
          </p>

          <p className="mt-7 inline-flex items-center justify-center gap-2 text-sm text-slate-200">
            <MapPin
              className="h-4 w-4 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <span>{churchAddress}</span>
          </p>

          <div className="mt-9">
            <Link
              href="/nous-visiter#acces-itineraire"
              className="group inline-flex items-center justify-center gap-2.5 rounded-sm border border-white bg-white px-7 py-3.5 text-sm font-medium tracking-wide text-[#14122E] transition-colors duration-200 hover:bg-stone-100"
            >
              <span>{t('finalCta.button')}</span>
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

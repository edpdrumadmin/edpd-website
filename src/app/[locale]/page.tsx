import Image from 'next/image';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, Baby, Car, MapPin, Phone } from 'lucide-react';
import { HeroSlider, type HeroSlideItem } from '@/components/home/HeroSlider';
import { GoToLogo } from '@/components/services/GoToLogo';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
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
          },
          {
            id: 'default-worship',
            badge: t('slider.slide2Badge'),
            title: t('slider.slide2Title'),
            subtitle: t('slider.slide2Subtitle'),
          },
          {
            id: 'default-children',
            badge: t('slider.slide3Badge'),
            title: t('slider.slide3Title'),
            subtitle: t('slider.slide3Subtitle'),
          },
        ];

  /* 2. Pastors Section */
  const pastorsData = homeData?.pastorsSection;
  const pastorsMedia = resolveHeroMedia(pastorsData?.photo);
  const pastorsEyebrow =
    pastorsData?.eyebrow?.trim() || t('pastors.defaultEyebrow');
  const pastorsTitle =
    pastorsData?.title?.trim() || t('pastors.defaultTitle');
  const pastorsNames =
    pastorsData?.names?.trim() || t('pastors.defaultNames');
  const pastorsBio = pastorsData?.bio?.trim() || t('pastors.defaultBio');

  /* 3. Services Overview (up to 3 key weekly gatherings) */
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
            tag: tServices('format.in_person'),
            title: tServices('defaults.youthTitle'),
            schedule: tServices('defaults.youthSchedule'),
            subSchedule: null,
            description: tServices('defaults.youthDescription'),
          },
        ];

  /* 4. Final CTA Address & Sunday Parking Note */
  const churchAddress =
    visitData?.address?.trim() ||
    siteSettings?.address?.trim() ||
    'Drummondville, QC, Canada';
  const sundayParkingNote =
    siteSettings?.parkingNote?.trim() || t('parkingPill');

  return (
    <div className="min-h-full bg-white">
      {/* 1. Full-width Editorial Hero Slider */}
      <HeroSlider slides={heroSlides} />

      {/* 2. Section "Nos Pasteurs" */}
      <section className="bg-white py-20 lg:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Portrait Column */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl bg-[#1E1B4B] shadow-2xl shadow-slate-900/15">
                {pastorsMedia?.url ? (
                  <Image
                    src={pastorsMedia.url}
                    alt={pastorsNames}
                    fill
                    unoptimized={pastorsMedia.isGif}
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                    style={{ objectPosition: pastorsMedia.objectPosition }}
                  />
                ) : (
                  <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#3730A3] p-10 text-center text-white">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl"
                    />
                    <Image
                      src="/images/emblem.png"
                      alt="EDPD"
                      width={112}
                      height={112}
                      className="relative h-24 w-24 object-contain opacity-95 drop-shadow-lg"
                    />
                    <p className="relative mt-6 text-xs font-bold tracking-[0.24em] text-amber-300 uppercase">
                      {pastorsEyebrow}
                    </p>
                    <p className="relative mt-2 text-lg font-extrabold tracking-tight text-white">
                      {pastorsNames}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Editorial Text Column */}
            <div className="lg:col-span-7">
              <p className="text-xs font-bold tracking-[0.22em] text-[#DC2626] uppercase">
                {pastorsEyebrow}
              </p>

              <h2 className="mt-4 text-3xl leading-[1.08] font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
                {pastorsTitle}
              </h2>

              <p className="mt-6 text-base leading-relaxed whitespace-pre-line text-slate-600 sm:text-lg">
                {pastorsBio}
              </p>

              <div className="mt-8 flex items-center gap-4 border-t border-slate-200/80 pt-6">
                <span
                  className="h-10 w-1 shrink-0 rounded-full bg-gradient-to-b from-[#312E81] to-[#DC2626]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-base font-extrabold tracking-tight text-slate-950">
                    {pastorsNames}
                  </p>
                  <p className="text-xs font-medium tracking-wider text-slate-500 uppercase">
                    {t('badge')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Section "Nos Services" (Open Editorial Overview) */}
      <section className="border-t border-slate-200/70 bg-[#F8FAFC] py-20 lg:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-[0.22em] text-[#312E81] uppercase">
                {t('servicesSection.eyebrow')}
              </p>
              <h2 className="mt-3 text-3xl leading-[1.08] font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
                {t('servicesSection.title')}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
                {t('servicesSection.subtitle')}
              </p>
            </div>

            <div className="shrink-0">
              <Link
                href="/nos-services"
                className="btn-brand-secondary group"
              >
                <span>{t('servicesSection.cta')}</span>
                <ArrowRight
                  className="h-4 w-4 text-[#312E81] transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          <div className="mt-14 border-t border-slate-200/80 pt-10">
            <div className="grid grid-cols-1 divide-y divide-slate-200/80 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              {featuredServices.map((service) => (
                <article
                  key={service.id}
                  className="py-7 first:pt-0 last:pb-0 lg:px-8 lg:py-0 lg:first:pl-0 lg:last:pr-0"
                >
                  <p className="text-[11px] font-bold tracking-[0.18em] text-slate-500 uppercase">
                    {service.tag}
                  </p>

                  <h3 className="mt-2.5 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
                    {service.title}
                  </h3>

                  <p className="mt-2 text-sm font-bold text-[#312E81]">
                    {service.schedule}
                  </p>

                  {service.subSchedule && (
                    <p className="mt-1 text-xs font-semibold text-[#B45309]">
                      {service.subSchedule}
                    </p>
                  )}

                  {service.isSunday && (
                    <div className="mt-2 space-y-1.5">
                      <p className="flex items-start gap-1.5 text-xs font-medium text-slate-700">
                        <Baby
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]"
                          aria-hidden="true"
                        />
                        <span>{t('servicesSection.kidsServiceNote')}</span>
                      </p>
                      <p className="flex items-start gap-1.5 text-xs font-medium text-slate-700">
                        <Car
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#312E81]"
                          aria-hidden="true"
                        />
                        <span>{sundayParkingNote}</span>
                      </p>
                    </div>
                  )}

                  {service.isOnline && (
                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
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
                              <span className="font-mono font-bold text-slate-900">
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
                              <span className="font-mono font-bold text-slate-900">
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
                            className="h-3.5 w-3.5 shrink-0 text-[#312E81]"
                            aria-hidden="true"
                          />
                          <span className="text-slate-500">
                            {tServices('dialInShortLabel')}
                          </span>
                          <a
                            href={`tel:${service.dialInPhone.replace(/[^\d+]/g, '')}`}
                            className="font-mono font-bold text-slate-900 underline-offset-2 transition hover:text-[#312E81] hover:underline"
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
                    <p className="mt-3.5 text-sm leading-relaxed text-slate-600">
                      {service.description}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Final Editorial CTA Band */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#3730A3] py-20 text-white lg:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#DC2626]/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p className="text-xs font-bold tracking-[0.24em] text-amber-300 uppercase">
            {t('finalCta.eyebrow')}
          </p>

          <h2 className="mt-4 text-4xl leading-[1.05] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {t('finalCta.title')}
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-indigo-100/90 sm:text-lg">
            {t('finalCta.subtitle')}
          </p>

          <p className="mt-7 inline-flex items-center justify-center gap-2 text-sm font-semibold text-indigo-100">
            <MapPin
              className="h-4 w-4 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <span>{churchAddress}</span>
          </p>

          <div className="mt-9">
            <Link
              href="/nous-visiter#acces-itineraire"
              className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-8 py-4 text-sm font-bold text-[#312E81] shadow-xl shadow-slate-950/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-50 active:scale-[0.98] sm:text-base"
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

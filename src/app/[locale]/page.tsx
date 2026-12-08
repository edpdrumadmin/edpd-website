import { Suspense } from 'react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  Baby,
  BookOpen,
  Calendar,
  Car,
  Clock,
  MapPin,
  Mic,
  Music2,
} from 'lucide-react';
import { HeroSlider, type HeroSlideItem } from '@/components/home/HeroSlider';
import { formatWorshipDate } from '@/components/worship/formatters';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { resolveHeroMedia } from '@/sanity/lib/heroImageHelper';
import { getHomePage } from '@/sanity/lib/homePageQueries';
import { getLatestWorshipPlan } from '@/sanity/lib/queries';

async function LatestWorshipBentoPreview({ locale }: { locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: 'home' });
  const latestPlan = await getLatestWorshipPlan();

  if (!latestPlan) {
    return null;
  }

  const formattedDate = formatWorshipDate(latestPlan.date, locale, 'long');
  const keys = [
    latestPlan.adorationKey ? `Adoration ${latestPlan.adorationKey}` : null,
    latestPlan.kompaKey ? `Kompa ${latestPlan.kompaKey}` : null,
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <div className="mt-6 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
      <p className="text-[11px] font-bold tracking-[0.14em] text-amber-300 uppercase">
        {t('worshipCardLatest')}
      </p>
      <p className="mt-1.5 flex items-center gap-2 text-sm font-bold text-white">
        <Calendar
          className="h-4 w-4 shrink-0 text-amber-300"
          aria-hidden="true"
        />
        <span className="break-words">{formattedDate}</span>
      </p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-indigo-100/90">
        <span className="inline-flex items-center gap-1">
          <Mic className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>
            {t('worshipCardLeader')} :{' '}
            <strong className="font-semibold text-white">
              {latestPlan.leader}
            </strong>
          </span>
        </span>
        {keys && <span className="text-amber-200/90">{keys}</span>}
      </div>
    </div>
  );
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

  const [t, homeData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'home' }),
    getHomePage(validLocale),
  ]);

  const sanitySlides: HeroSlideItem[] = (homeData?.heroSlides ?? [])
    .filter((slide) => Boolean(slide?.title?.trim()))
    .map((slide, index) => {
      const media = resolveHeroMedia(slide.image);
      return {
        id: slide._key || `sanity-slide-${index}`,
        badge: slide.badge?.trim() || t('badge'),
        title: slide.title?.trim() || t('title'),
        subtitle: slide.subtitle?.trim() || null,
        ctaLabel: slide.ctaLabel?.trim() || null,
        ctaHref: slide.ctaHref?.trim() || null,
        imageUrl: media?.url ?? null,
        isGif: media?.isGif ?? false,
        objectPosition: media?.objectPosition ?? 'center',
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
            ctaLabel: t('slider.slide1Cta'),
            ctaHref: '/nous-visiter',
          },
          {
            id: 'default-worship',
            badge: t('slider.slide2Badge'),
            title: t('slider.slide2Title'),
            subtitle: t('slider.slide2Subtitle'),
            ctaLabel: t('slider.slide2Cta'),
            ctaHref: '/plan-adoration',
          },
          {
            id: 'default-children',
            badge: t('slider.slide3Badge'),
            title: t('slider.slide3Title'),
            subtitle: t('slider.slide3Subtitle'),
            ctaLabel: t('slider.slide3Cta'),
            ctaHref: '/nos-services',
          },
        ];

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      {/* Full-width customizable Sanity Hero Slider */}
      <HeroSlider slides={heroSlides} />

      {/* Asymmetric Bento Grid */}
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:py-14">
        <section className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Row 1 Left (7 cols): Flagship Indigo Worship Plan Card */}
          <article className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E1B4B] to-[#312E81] p-6 text-white shadow-sm sm:p-8 md:col-span-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -bottom-14 h-48 w-48 rounded-full bg-amber-400/15 blur-2xl"
            />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/12 text-amber-300 ring-1 ring-white/20">
                  <Music2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-amber-200">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('serviceScheduleValue')}</span>
                </span>
              </div>

              <p className="mt-4 text-[11px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                {t('worshipCardLabel')}
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white">
                {t('worshipCardTitle')}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-indigo-100/90">
                {t('worshipCardDescription')}
              </p>

              <Suspense fallback={null}>
                <LatestWorshipBentoPreview locale={validLocale} />
              </Suspense>
            </div>

            <div className="relative mt-6">
              <Link
                href="/plan-adoration"
                className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#312E81] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-50 active:scale-[0.98]"
              >
                <span>{t('worshipCardOpen')}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </article>

          {/* Row 1 Right (5 cols): Warm Amber/Gold Children's Service Card */}
          <article className="flex flex-col justify-between rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-amber-50/80 to-orange-50/70 p-6 shadow-xs sm:p-8 md:col-span-5">
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D97706]/15 text-[#B45309] ring-1 ring-[#D97706]/25">
                <Baby className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-[11px] font-bold tracking-[0.18em] text-[#B45309] uppercase">
                {t('kidsCardEyebrow')}
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
                {t('kidsCardTitle')}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                {t('kidsCardDescription')}
              </p>
            </div>

            <div className="mt-6">
              <Link
                href="/nous-visiter"
                className="btn-brand-secondary group border-amber-300/80 hover:border-amber-400 hover:bg-white"
              >
                <span>{t('visitCardOpen')}</span>
                <ArrowRight
                  className="h-4 w-4 text-[#B45309] transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </article>

          {/* Row 2 Left (5 cols): Free Parking & Easy Access Card */}
          <article className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:border-indigo-200/80 hover:shadow-sm sm:p-8 md:col-span-5">
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626] ring-1 ring-red-100">
                <Car className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-[11px] font-bold tracking-[0.18em] text-[#DC2626] uppercase">
                {t('parkingCardEyebrow')}
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {t('parkingCardTitle')}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {t('parkingCardDescription')}
              </p>
            </div>

            <div className="mt-6">
              <Link
                href="/nous-visiter#carte-acces"
                className="btn-brand-primary group"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>{t('parkingCardCta')}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </article>

          {/* Row 2 Right (7 cols): Bible Studies Card */}
          <article className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:border-indigo-200/80 hover:shadow-sm sm:p-8 md:col-span-7">
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-[#312E81] ring-1 ring-indigo-100">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-[11px] font-bold tracking-[0.18em] text-[#312E81] uppercase">
                {t('bibleCardLabel')}
              </p>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {t('bibleCardTitle')}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                {t('bibleCardDescription')}
              </p>
            </div>

            <div className="mt-6">
              <Link
                href="/etudes-bibliques"
                className="btn-brand-secondary group"
              >
                <span>{t('bibleCardOpen')}</span>
                <ArrowRight
                  className="h-4 w-4 text-[#312E81] transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}

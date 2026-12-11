import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import {
  DoctrineTableOfContents,
  type TocChapter,
} from '@/components/church/DoctrineTableOfContents';
import { CHURCH_DOCTRINE_DEFAULTS } from '@/data/churchDoctrineDefault';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { getChurchDoctrinePage } from '@/sanity/lib/churchPagesQueries';

interface ResolvedSubsection {
  id: string;
  title: string;
  body: string;
}

interface ResolvedChapter {
  id: string;
  number: string;
  title: string;
  intro: string | null;
  signature: string | null;
  subsections: ResolvedSubsection[];
}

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

  const title = metaT('doctrineTitle');
  const description = metaT('doctrineDescription');

  return {
    title,
    description,
    alternates: {
      languages: {
        'fr-CA': '/notre-eglise/foi-et-principes',
        'en-CA': '/en/notre-eglise/foi-et-principes',
      },
    },
    openGraph: {
      type: 'article',
      locale: validLocale === 'en' ? 'en_CA' : 'fr_CA',
      siteName: 'EDPD',
      title,
      description,
    },
  };
}

export default async function ChurchDoctrinePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);

  const [t, sanityData] = await Promise.all([
    getTranslations({ locale: validLocale, namespace: 'ourChurch' }),
    getChurchDoctrinePage(validLocale),
  ]);

  const langKey = validLocale === 'en' ? 'en' : 'fr';

  const pageTitle =
    sanityData?.pageTitle?.trim() || CHURCH_DOCTRINE_DEFAULTS.pageTitle[langKey];
  const pageSubtitle =
    sanityData?.pageSubtitle?.trim() ||
    CHURCH_DOCTRINE_DEFAULTS.pageSubtitle[langKey];
  const editionNote =
    sanityData?.editionNote?.trim() ||
    CHURCH_DOCTRINE_DEFAULTS.editionNote[langKey];

  const sanityChapters = (sanityData?.chapters ?? []).filter((ch) =>
    Boolean(ch?.title?.trim()),
  );

  const chapters: ResolvedChapter[] =
    sanityChapters.length > 0
      ? sanityChapters.map((ch, idx) => ({
          id: ch.slugId?.trim() || `chapitre-${idx + 1}`,
          number: ch.number?.trim() || String(idx + 1).padStart(2, '0'),
          title: ch.title?.trim() || '',
          intro: ch.intro?.trim() || null,
          signature: ch.signature?.trim() || null,
          subsections: (ch.subsections ?? [])
            .filter((sub) => Boolean(sub?.title?.trim() || sub?.body?.trim()))
            .map((sub, subIdx) => ({
              id: sub.slugId?.trim() || `section-${idx + 1}-${subIdx + 1}`,
              title: sub.title?.trim() || '',
              body: sub.body?.trim() || '',
            })),
        }))
      : CHURCH_DOCTRINE_DEFAULTS.chapters.map((ch) => ({
          id: ch.id,
          number: ch.number,
          title: ch.title[langKey],
          intro: ch.intro ? ch.intro[langKey] : null,
          signature: ch.signature ?? null,
          subsections: ch.subsections.map((sub) => ({
            id: sub.id,
            title: sub.title[langKey],
            body: sub.body[langKey],
          })),
        }));

  const tocChapters: TocChapter[] = chapters.map((ch) => ({
    id: ch.id,
    number: ch.number,
    title: ch.title,
  }));

  return (
    <div className="min-h-full bg-[#FDFBF7]">
      {/* Editorial Header */}
      <header className="border-b border-stone-200 bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
                {t('eyebrow')}
              </p>
            </div>

            <h1 className="mt-4 font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-slate-950 sm:text-5xl">
              {pageTitle}
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              {pageSubtitle}
            </p>

            <p className="mt-5 border-t border-stone-200 pt-4 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
              {editionNote}
            </p>
          </div>
        </div>
      </header>

      {/* Mobile Sticky Chapter Bar (Direct child of page wrapper so sticky works across entire document) */}
      <DoctrineTableOfContents
        mode="mobile"
        title={t('doctrine.tocTitle')}
        shortButtonLabel={t('doctrine.tocShortButton')}
        chapters={tocChapters}
      />

      {/* Main Content with Desktop Sticky Table of Contents */}
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Desktop Sticky Sidebar TOC Column */}
          <div className="hidden lg:sticky lg:top-28 lg:col-span-4 lg:block lg:self-start xl:col-span-3">
            <DoctrineTableOfContents
              mode="desktop"
              title={t('doctrine.tocTitle')}
              shortButtonLabel={t('doctrine.tocShortButton')}
              chapters={tocChapters}
            />
          </div>

          {/* Chapters Column */}
          <div className="space-y-12 lg:col-span-8 xl:col-span-9">
            {chapters.map((chapter) => (
              <section
                key={chapter.id}
                id={chapter.id}
                className="scroll-mt-32 rounded-sm border border-stone-200 bg-white p-6 sm:p-10 lg:scroll-mt-28"
              >
                <div className="border-b-2 border-[#1E1B4B]/20 pb-5">
                  <p className="font-mono text-xs font-semibold tracking-[0.22em] text-amber-700 uppercase">
                    {chapter.number} · {t('eyebrow')}
                  </p>
                  <h2 className="mt-2 font-serif text-2xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-3xl">
                    {chapter.title}
                  </h2>
                </div>

                {chapter.intro && (
                  <div className="mt-6 border-l-2 border-amber-700/50 bg-[#FAF8F5] px-5 py-4 text-sm leading-relaxed whitespace-pre-line text-slate-700 sm:text-[15.5px]">
                    {chapter.intro}
                  </div>
                )}

                <div className="mt-7 divide-y divide-stone-200/80">
                  {chapter.subsections.map((sub, subIdx) => (
                    <article
                      key={sub.id}
                      className={subIdx === 0 ? 'pb-7' : 'py-7 last:pb-0'}
                    >
                      {sub.title && (
                        <h3 className="font-serif text-lg font-semibold tracking-tight text-[#1E1B4B] sm:text-xl">
                          {sub.title}
                        </h3>
                      )}

                      <div className="mt-3 text-[15px] leading-[1.8] whitespace-pre-line text-slate-700 sm:text-base">
                        {sub.body}
                      </div>
                    </article>
                  ))}
                </div>

                {chapter.signature && (
                  <div className="mt-8 border-t border-stone-200 pt-5">
                    <p className="font-serif text-base font-semibold text-slate-950">
                      {chapter.signature}
                    </p>
                  </div>
                )}
              </section>
            ))}

            {/* Bottom Affiliation CTA */}
            <aside className="rounded-sm border border-[#1E1B4B] bg-[#14122E] p-7 text-white sm:p-10">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-amber-300/70" aria-hidden="true" />
                <p className="text-[11px] font-medium tracking-[0.2em] text-amber-300 uppercase">
                  {t('doctrine.ctaEyebrow')}
                </p>
              </div>

              <h2 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {t('doctrine.ctaTitle')}
              </h2>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed font-light text-slate-200/90 sm:text-base">
                {t('doctrine.ctaDescription')}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  href="/notre-eglise/affiliation"
                  className="group inline-flex items-center gap-2 rounded-sm border border-white bg-white px-6 py-3 text-sm font-semibold text-[#14122E] transition hover:bg-stone-100"
                >
                  <span>{t('doctrine.ctaButton')}</span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  href="/notre-eglise/cadres"
                  className="btn-brand-hero-glass"
                >
                  <span>{t('doctrine.leadershipLink')}</span>
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

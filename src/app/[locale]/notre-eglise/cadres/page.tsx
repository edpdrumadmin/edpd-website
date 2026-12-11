import type { Metadata } from 'next';
import Image from 'next/image';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { CHURCH_LEADERSHIP_DEFAULTS } from '@/data/churchLeadershipDefault';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import { getChurchLeadershipPage } from '@/sanity/lib/churchPagesQueries';
import { resolveHeroMedia } from '@/sanity/lib/heroImageHelper';

interface ResolvedLeader {
  id: string;
  name: string;
  role: string | null;
  department: string | null;
  bio: string | null;
  isPastor: boolean;
  order: number;
  photoUrl: string | null;
  objectPosition: string;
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

  const title = metaT('leadershipTitle');
  const description = metaT('leadershipDescription');

  return {
    title,
    description,
    alternates: {
      languages: {
        'fr-CA': '/notre-eglise/cadres',
        'en-CA': '/en/notre-eglise/cadres',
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

export default async function ChurchLeadershipPage({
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
    getChurchLeadershipPage(validLocale),
  ]);

  const langKey = validLocale === 'en' ? 'en' : 'fr';

  const title =
    sanityData?.title?.trim() || CHURCH_LEADERSHIP_DEFAULTS.title[langKey];
  const subtitle =
    sanityData?.subtitle?.trim() ||
    CHURCH_LEADERSHIP_DEFAULTS.subtitle[langKey];

  const sanityLeaders = (sanityData?.leaders ?? []).filter((item) =>
    Boolean(item?.name?.trim()),
  );

  const allLeaders: ResolvedLeader[] = (
    sanityLeaders.length > 0
      ? sanityLeaders.map((item, idx) => {
          const media = resolveHeroMedia(item.photo);
          return {
            id: item._key || `leader-${idx}`,
            name: item.name.trim(),
            role: item.role?.trim() || null,
            department: item.department?.trim() || null,
            bio: item.bio?.trim() || null,
            isPastor: Boolean(item.isPastor),
            order: typeof item.order === 'number' ? item.order : idx + 1,
            photoUrl: media?.url ?? null,
            objectPosition: media?.objectPosition ?? 'center',
          };
        })
      : CHURCH_LEADERSHIP_DEFAULTS.leaders.map((item) => ({
          id: item.id,
          name: item.name,
          role: item.role[langKey],
          department: item.department[langKey],
          bio: item.bio[langKey],
          isPastor: Boolean(item.isPastor),
          order: item.order,
          photoUrl: null,
          objectPosition: 'center',
        }))
  ).sort((a, b) => a.order - b.order);

  const pastors = allLeaders.filter((item) => item.isPastor);
  const departments = allLeaders.filter((item) => !item.isPastor);

  return (
    <div className="min-h-full bg-[#FAF8F5]">
      {/* Editorial Header */}
      <header className="border-b border-stone-200 bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-amber-700/60" aria-hidden="true" />
              <p className="text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
                {t('leadership.eyebrow')}
              </p>
            </div>

            <h1 className="mt-4 font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-slate-950 sm:text-5xl">
              {title}
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              {subtitle}
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6 lg:py-20">
        {/* Senior Pastors Section */}
        {pastors.length > 0 && (
          <section aria-labelledby="pastors-heading">
            <div className="mb-8 flex items-center gap-3 border-b border-stone-200 pb-3">
              <span className="h-px w-7 bg-[#1E1B4B]" aria-hidden="true" />
              <h2
                id="pastors-heading"
                className="text-xs font-semibold tracking-[0.2em] text-[#1E1B4B] uppercase"
              >
                {t('leadership.pastorsSection')}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {pastors.map((pastor) => (
                <article
                  key={pastor.id}
                  className="overflow-hidden rounded-sm border border-stone-200 bg-white"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-stone-200 bg-[#14122E]">
                    {pastor.photoUrl ? (
                      <Image
                        src={pastor.photoUrl}
                        alt={pastor.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                        style={{ objectPosition: pastor.objectPosition }}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#14122E] via-[#1E1B4B] to-[#312E81] p-8 text-center">
                        <Image
                          src="/images/emblem.png"
                          alt="EDPD"
                          width={64}
                          height={64}
                          className="h-14 w-14 object-contain opacity-90"
                        />
                        <p className="mt-4 text-[10px] font-medium tracking-[0.22em] text-amber-300 uppercase">
                          EDPD · Drummondville
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-6 sm:p-8">
                    {(pastor.role || pastor.department) && (
                      <p className="text-[11px] font-medium tracking-[0.18em] text-amber-700 uppercase">
                        {[pastor.role, pastor.department]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}

                    <h3 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-950">
                      {pastor.name}
                    </h3>

                    {pastor.bio && (
                      <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-600 sm:text-[15px]">
                        {pastor.bio}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Ministry Departments & Leaders */}
        {departments.length > 0 && (
          <section aria-labelledby="departments-heading">
            <div className="mb-8 flex items-center gap-3 border-b border-stone-200 pb-3">
              <span className="h-px w-7 bg-amber-700/70" aria-hidden="true" />
              <h2
                id="departments-heading"
                className="text-xs font-semibold tracking-[0.2em] text-amber-800 uppercase"
              >
                {t('leadership.departmentsSection')}
              </h2>
            </div>

            <div className="overflow-hidden rounded-sm border border-stone-200 bg-white">
              <div className="grid grid-cols-1 divide-y divide-stone-200 md:grid-cols-2 md:divide-x">
                {departments.map((item) => (
                  <article key={item.id} className="p-6 sm:p-8">
                    {item.photoUrl && (
                      <div className="relative mb-5 aspect-[16/9] w-full overflow-hidden rounded-sm border border-stone-200 bg-[#14122E]">
                        <Image
                          src={item.photoUrl}
                          alt={item.name}
                          fill
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="object-cover"
                          style={{ objectPosition: item.objectPosition }}
                        />
                      </div>
                    )}

                    {item.department && (
                      <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
                        {item.department}
                      </p>
                    )}

                    <h3 className="mt-2 font-serif text-xl font-semibold tracking-tight text-slate-950">
                      {item.name}
                    </h3>

                    {item.role && (
                      <p className="mt-1 text-xs font-semibold text-[#1E1B4B]">
                        {item.role}
                      </p>
                    )}

                    {item.bio && (
                      <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-600">
                        {item.bio}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Editorial Affiliation Strip */}
        <aside className="flex flex-col gap-6 border-t border-stone-200 pt-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {t('leadership.ctaTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              {t('leadership.ctaDescription')}
            </p>
          </div>

          <Link
            href="/notre-eglise/affiliation"
            className="btn-brand-primary group shrink-0"
          >
            <span>{t('leadership.ctaButton')}</span>
            <ArrowRight
              className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </aside>
      </div>
    </div>
  );
}

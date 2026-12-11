import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { MemberAccessForm } from '@/components/auth/MemberAccessForm';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';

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

  return {
    title: metaT('memberAccessTitle'),
    description: metaT('memberAccessDescription'),
    robots: {
      index: false,
      follow: false,
    },
  };
}

function FormSkeleton() {
  return (
    <div className="mt-7 space-y-4">
      <div className="h-12 w-full animate-pulse rounded-sm bg-stone-100" />
      <div className="h-12 w-full animate-pulse rounded-sm bg-stone-200" />
    </div>
  );
}

export default async function MemberAccessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  setRequestLocale(validLocale);
  const t = await getTranslations({
    locale: validLocale,
    namespace: 'memberAccess',
  });

  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-[#FAF8F5] px-4 py-14 sm:px-6">
      <div className="w-full max-w-md">
        <div className="rounded-sm border border-stone-200 bg-white p-7 sm:p-10">
          {/* Official Church Emblem */}
          <div className="flex flex-col items-center text-center">
            <Image
              src="/images/emblem.png"
              alt="EDPD"
              width={56}
              height={56}
              priority
              className="h-14 w-14 object-contain"
            />

            <p className="mt-5 text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
              {t('eyebrow')}
            </p>

            <h1 className="mt-2 font-serif text-2xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {t('title')}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {t('description')}
            </p>
          </div>

          <Suspense fallback={<FormSkeleton />}>
            <MemberAccessForm />
          </Suspense>

          <div className="mt-6 border-t border-stone-200 pt-5 text-center">
            <Link
              href="/nous-contacter"
              className="group inline-flex items-center gap-1.5 text-xs font-medium text-[#1E1B4B] underline-offset-4 transition hover:text-amber-800 hover:underline"
            >
              <span>{t('requestAccessPrompt')}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-slate-500 transition hover:text-slate-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('backHome')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

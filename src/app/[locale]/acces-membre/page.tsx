import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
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
      <div className="h-12 w-full animate-pulse rounded-2xl bg-slate-100" />
      <div className="h-12 w-full animate-pulse rounded-full bg-indigo-100" />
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
    <div className="flex min-h-[75vh] items-center justify-center bg-[#F8FAFC] px-4 py-14 sm:px-6">
      <div className="w-full max-w-md">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
          {/* Official Church Emblem */}
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50/70 p-2.5 ring-1 ring-indigo-100">
              <Image
                src="/images/emblem.png"
                alt="EDPD"
                width={48}
                height={48}
                priority
                className="h-12 w-12 object-contain"
              />
            </div>

            <p className="mt-5 text-[11px] font-bold tracking-[0.22em] text-[#312E81] uppercase">
              {t('eyebrow')}
            </p>

            <h1 className="mt-2 text-2xl leading-tight font-extrabold tracking-tight text-slate-950 sm:text-[26px]">
              {t('title')}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {t('description')}
            </p>
          </div>

          <Suspense fallback={<FormSkeleton />}>
            <MemberAccessForm />
          </Suspense>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#312E81]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('backHome')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

import { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import {
  getAdminSessionFromCookies,
  toPublicAdminSession,
} from '@/lib/adminAuth';
import { getLiveServiceSnapshot } from '@/sanity/lib/siteSettingsQueries';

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
    title: metaT('adminTitle'),
    description: metaT('adminDescription'),
    robots: {
      index: false,
      follow: false,
    },
  };
}

async function AdminDashboardLoader() {
  await connection();
  const [session, snapshot] = await Promise.all([
    getAdminSessionFromCookies(),
    getLiveServiceSnapshot(),
  ]);

  return (
    <AdminDashboard
      initialSession={toPublicAdminSession(session)}
      initialLiveService={snapshot.liveService}
      initialResolved={snapshot.resolved}
    />
  );
}

export default async function AdminPortalPage({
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
    namespace: 'adminPage',
  });

  return (
    <div className="min-h-[78vh] bg-[#FAF8F5] px-4 py-12 sm:px-6 sm:py-16">
      <Suspense
        fallback={
          <div className="mx-auto h-72 w-full max-w-4xl animate-pulse rounded-sm border border-stone-200 bg-white" />
        }
      >
        <AdminDashboardLoader />
      </Suspense>

      <div className="mt-8 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-slate-500 transition hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('backHome')}</span>
        </Link>
      </div>
    </div>
  );
}

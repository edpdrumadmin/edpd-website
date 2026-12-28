import { Suspense } from 'react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { LiveControlPanel } from '@/components/direct/LiveControlPanel';
import { Link } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';
import {
  ADMIN_SESSION_COOKIE_NAME,
  canAccessLiveControl,
  verifyAdminSessionToken,
} from '@/lib/adminAuth';
import {
  LIVE_ADMIN_COOKIE_NAME,
  LIVE_ADMIN_COOKIE_VALUE,
} from '@/lib/liveService';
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
    title: metaT('directTitle'),
    description: metaT('directDescription'),
    robots: {
      index: false,
      follow: false,
    },
  };
}

async function LiveControlPanelLoader() {
  await connection();
  const [cookieStore, snapshot] = await Promise.all([
    cookies(),
    getLiveServiceSnapshot(),
  ]);

  const adminSession = verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value,
  );
  const initialAuthenticated =
    cookieStore.get(LIVE_ADMIN_COOKIE_NAME)?.value ===
      LIVE_ADMIN_COOKIE_VALUE ||
    Boolean(adminSession && canAccessLiveControl(adminSession.role));

  return (
    <LiveControlPanel
      initialAuthenticated={initialAuthenticated}
      initialLiveService={snapshot.liveService}
      initialResolved={snapshot.resolved}
    />
  );
}

export default async function DirectControlPage({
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
    namespace: 'directPage',
  });

  return (
    <div className="min-h-[75vh] bg-[#FAF8F5] px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <Suspense
          fallback={
            <div className="h-72 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
          }
        >
          <LiveControlPanelLoader />
        </Suspense>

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

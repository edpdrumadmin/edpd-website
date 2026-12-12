import { Suspense, type ReactNode } from 'react';
import type { Metadata } from 'next';
import { Geist, Geist_Mono, Playfair_Display } from 'next/font/google';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { LiveServiceBanner } from '@/components/home/LiveServiceBanner';
import { AnnouncementBanner } from '@/components/layout/AnnouncementBanner';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { routing, type AppLocale } from '@/i18n/routing';
import {
  MEMBER_ACCESS_COOKIE_NAME,
  MEMBER_ACCESS_COOKIE_VALUE,
} from '@/lib/memberAuth';
import { getServicesPage } from '@/sanity/lib/servicesPageQueries';
import {
  getLiveServiceSnapshot,
  getSiteSettings,
} from '@/sanity/lib/siteSettingsQueries';
import '../globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const playfairDisplay = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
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
  const t = await getTranslations({ locale: validLocale, namespace: 'metadata' });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://edpd.ca';
  const title = t('siteTitle');
  const description = t('siteDescription');

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    icons: {
      icon: '/icon.png',
      apple: '/icon.png',
    },
    alternates: {
      languages: {
        'fr-CA': '/',
        'en-CA': '/en',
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
      card: 'summary',
      title,
      description,
    },
  };
}

async function MemberAwareSiteHeader() {
  const cookieStore = await cookies();
  const isMemberVerified =
    cookieStore.get(MEMBER_ACCESS_COOKIE_NAME)?.value ===
    MEMBER_ACCESS_COOKIE_VALUE;

  return <SiteHeader isMemberVerified={isMemberVerified} />;
}

async function GlobalLiveServiceBannerSlot() {
  await connection();
  const snapshot = await getLiveServiceSnapshot();

  return (
    <LiveServiceBanner
      liveService={snapshot.liveService}
      initialResolved={snapshot.resolved}
    />
  );
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const [messages, siteSettings, servicesPage] = await Promise.all([
    getMessages({ locale }),
    getSiteSettings(locale),
    getServicesPage(locale),
  ]);
  const htmlLang = locale === 'en' ? 'en-CA' : 'fr-CA';

  const onlineServices = (servicesPage?.services ?? []).filter(
    (item) => item.format === 'online' || item.format === 'hybrid',
  );
  const prayerService =
    onlineServices.find((item) =>
      /pri[eè]re|prayer/i.test(item.title || ''),
    ) ??
    onlineServices[0] ??
    null;

  return (
    <html
      lang={htmlLang}
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${playfairDisplay.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#FAF8F5] text-slate-900">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AnnouncementBanner banner={siteSettings?.announcementBanner} />
          <Suspense fallback={<SiteHeader isMemberVerified={false} />}>
            <MemberAwareSiteHeader />
          </Suspense>
          <Suspense fallback={null}>
            <GlobalLiveServiceBannerSlot />
          </Suspense>
          <main className="flex-1">{children}</main>
          <SiteFooter
            siteSettings={siteSettings}
            prayerService={prayerService}
          />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

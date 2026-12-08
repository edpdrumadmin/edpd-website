import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Geist, Geist_Mono } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { AnnouncementBanner } from '@/components/layout/AnnouncementBanner';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { routing, type AppLocale } from '@/i18n/routing';
import { getSiteSettings } from '@/sanity/lib/siteSettingsQueries';
import '../globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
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
  const [messages, siteSettings] = await Promise.all([
    getMessages({ locale }),
    getSiteSettings(locale),
  ]);
  const htmlLang = locale === 'en' ? 'en-CA' : 'fr-CA';

  return (
    <html
      lang={htmlLang}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#F8FAFC] text-slate-900">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AnnouncementBanner banner={siteSettings?.announcementBanner} />
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter siteSettings={siteSettings} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

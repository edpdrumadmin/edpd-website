import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowUpRight, Car, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { GoToLogo } from '@/components/services/GoToLogo';
import { CopyValueButton } from '@/components/ui/CopyValueButton';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import type { ServiceItem, SiteSettingsData } from '@/sanity/lib/types';

interface SiteFooterProps {
  siteSettings?: SiteSettingsData | null;
  prayerService?: ServiceItem | null;
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12c-.3-.04-1.31-.12-2.49-.12-2.47 0-4.16 1.51-4.16 4.27v2.33H7.34v3.2h2.8V22h3.36Z" />
    </svg>
  );
}

function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46a2.75 2.75 0 0 0-1.94 1.95C1.96 8.9 1.96 12 1.96 12s0 3.1.46 4.81a2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95c.46-1.71.46-4.81.46-4.81s0-3.1-.46-4.81ZM10 15.1V8.9l5.2 3.1L10 15.1Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function SiteFooter({ siteSettings, prayerService }: SiteFooterProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('footer');
  const nav = useTranslations('nav');
  const tServices = useTranslations('services');

  const churchName = siteSettings?.churchName?.trim() || nav('churchFull');
  const tagline =
    siteSettings?.shortTagline?.trim() ||
    `${t('location')} · ${t('affiliation')}`;

  const defaultOfficialAddress =
    locale === 'en'
      ? '480 Rue Lessard, Saint-Nicéphore, QC J2A 2C9'
      : '480, rue Lessard, Saint-Nicéphore, QC J2A 2C9';
  const address = siteSettings?.address?.trim() || defaultOfficialAddress;
  const googleMapsUrl =
    siteSettings?.googleMapsUrl?.trim() ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const phone = siteSettings?.phone?.trim() || null;
  const telHref = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : null;
  const email = siteSettings?.email?.trim() || null;
  const sundaySchedule =
    siteSettings?.sundaySchedule?.trim() ||
    tServices('defaults.sundaySchedule');
  const parkingNote =
    siteSettings?.parkingNote?.trim() || t('parkingDefault');

  const prayerTitle =
    prayerService?.title?.trim() || tServices('defaults.prayerTitle');
  const prayerSchedule =
    prayerService?.schedule?.trim() || tServices('defaults.prayerSchedule');
  const prayerMeetingId = prayerService?.meetingId?.trim() || null;
  const prayerAccessCode = prayerService?.accessCode?.trim() || null;
  const prayerDialInPhone = prayerService?.dialInPhone?.trim() || null;
  const prayerDialInHref = prayerDialInPhone
    ? `tel:${prayerDialInPhone.replace(/[^\d+]/g, '')}`
    : null;
  const prayerMeetingUrl = prayerService?.meetingUrl?.trim() || null;
  const showGoToLogo =
    !prayerService?.onlinePlatform ||
    prayerService.onlinePlatform === 'gotomeeting';

  const facebookUrl = siteSettings?.socialLinks?.facebook?.trim() || null;
  const youtubeUrl = siteSettings?.socialLinks?.youtube?.trim() || null;
  const instagramUrl = siteSettings?.socialLinks?.instagram?.trim() || null;

  const hasSocialLinks = Boolean(facebookUrl || youtubeUrl || instagramUrl);

  return (
    <footer className="mt-auto border-t border-white/10 bg-slate-950 text-slate-300 print:hidden">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md space-y-3">
            <Link
              href="/"
              className="inline-flex items-center transition-opacity hover:opacity-90"
            >
              <BrandLogo variant="dark" locale={locale} />
            </Link>
            <p className="text-xs leading-relaxed text-slate-400">{tagline}</p>

            {hasSocialLinks && (
              <div className="flex items-center gap-2 pt-1">
                {facebookUrl && (
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 text-slate-300 transition hover:border-amber-300/60 hover:text-amber-300"
                  >
                    <FacebookIcon className="h-4 w-4" />
                  </a>
                )}
                {youtubeUrl && (
                  <a
                    href={youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 text-slate-300 transition hover:border-amber-300/60 hover:text-amber-300"
                  >
                    <YouTubeIcon className="h-4 w-4" />
                  </a>
                )}
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 text-slate-300 transition hover:border-amber-300/60 hover:text-amber-300"
                  >
                    <InstagramIcon className="h-4 w-4" />
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-10">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-amber-300 uppercase">
                {nav('ourChurchMenu')}
              </p>
              <nav
                aria-label={nav('ourChurchMenu')}
                className="mt-3 flex flex-col gap-2 text-sm font-medium"
              >
                <Link
                  href="/notre-eglise/foi-et-principes"
                  className="text-slate-300 transition hover:text-white"
                >
                  {nav('ourFaith')}
                </Link>
                <Link
                  href="/notre-eglise/cadres"
                  className="text-slate-300 transition hover:text-white"
                >
                  {nav('leadership')}
                </Link>
                <Link
                  href="/notre-eglise/affiliation"
                  className="text-slate-300 transition hover:text-white"
                >
                  {nav('affiliation')}
                </Link>
              </nav>
            </div>

            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
                {nav('churchShort')}
              </p>
              <nav
                aria-label="Liens rapides"
                className="mt-3 flex max-w-md flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium"
              >
                <Link href="/" className="text-slate-300 transition hover:text-white">
                  {nav('home')}
                </Link>
                <Link
                  href="/nos-services"
                  className="text-slate-300 transition hover:text-white"
                >
                  {nav('services')}
                </Link>
                <Link
                  href="/nous-visiter"
                  className="text-slate-300 transition hover:text-white"
                >
                  {nav('visit')}
                </Link>
                <Link
                  href="/nous-contacter"
                  className="text-slate-300 transition hover:text-white"
                >
                  {nav('contact')}
                </Link>
                <Link
                  href="/chants"
                  className="text-slate-300 transition hover:text-white"
                >
                  {nav('chantsFull')}
                </Link>
                <Link
                  href="/don"
                  className="text-amber-300 transition hover:text-amber-200"
                >
                  {nav('give')}
                </Link>
                <Link
                  href="/don#projet-local"
                  className="text-slate-300 transition hover:text-white"
                >
                  {t('buildingProjectLink')}
                </Link>
                <Link
                  href="/plan-adoration"
                  className="text-slate-400 transition hover:text-white"
                >
                  {nav('worshipPlan')}
                </Link>
                <Link
                  href="/programme"
                  className="text-slate-400 transition hover:text-white"
                >
                  {t('programLink')}
                </Link>
                <Link
                  href="/recueil"
                  className="text-slate-400 transition hover:text-white"
                >
                  {nav('hymnal')}
                </Link>
                <NextLink
                  href="/studio"
                  className="text-slate-500 transition hover:text-amber-300"
                >
                  {t('studioLink')}
                </NextLink>
              </nav>
            </div>
          </div>
        </div>

        {/* Contact Details Hairline Row */}
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/10 pt-6 text-xs text-slate-400">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-slate-200 transition hover:text-amber-300"
          >
            <MapPin
              className="h-3.5 w-3.5 shrink-0 text-amber-300"
              aria-hidden="true"
            />
            <span>{address}</span>
          </a>

          {phone &&
            (telHref ? (
              <a
                href={telHref}
                className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white"
              >
                <Phone
                  className="h-3.5 w-3.5 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>{phone}</span>
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Phone
                  className="h-3.5 w-3.5 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span>{phone}</span>
              </span>
            ))}

          {email && (
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white"
            >
              <Mail
                className="h-3.5 w-3.5 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <span>{email}</span>
            </a>
          )}
        </div>

        {/* Schedules Strip: Sunday Worship (+ Free Parking) & Online Prayer (+ GoTo Meeting Dial-in) */}
        <div className="mt-6 grid grid-cols-1 gap-6 border-t border-white/10 pt-6 text-xs text-slate-400 md:grid-cols-2">
          {/* Sunday Worship + Free Parking */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-amber-300 uppercase">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t('sundayServiceLabel')}</span>
              </span>
              <span className="text-white/25" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-200">{sundaySchedule}</span>
            </div>

            <p className="inline-flex items-center gap-1.5 text-slate-400">
              <Car
                className="h-3.5 w-3.5 shrink-0 text-amber-300/80"
                aria-hidden="true"
              />
              <span>{parkingNote}</span>
            </p>
          </div>

          {/* Prayer Service + GoTo Meeting Info */}
          <div className="space-y-2 md:text-right">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 md:justify-end">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-amber-300 uppercase">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{prayerTitle}</span>
              </span>
              <span className="text-white/25" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-200">{prayerSchedule}</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 md:justify-end">
              {showGoToLogo && <GoToLogo variant="dark" size="sm" />}

              {prayerMeetingId && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-300">
                  <span className="text-slate-500">ID :</span>
                  <span className="font-mono font-semibold text-white">
                    {prayerMeetingId}
                  </span>
                  <CopyValueButton value={prayerMeetingId} variant="dark" />
                </span>
              )}

              {prayerAccessCode && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-300">
                  <span className="text-slate-500">Code :</span>
                  <span className="font-mono font-semibold text-white">
                    {prayerAccessCode}
                  </span>
                  <CopyValueButton value={prayerAccessCode} variant="dark" />
                </span>
              )}

              {prayerMeetingUrl ? (
                <a
                  href={prayerMeetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-amber-300 transition hover:text-amber-200"
                >
                  <span>{t('joinMeeting')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href="/nos-services"
                  className="inline-flex items-center gap-1 font-medium text-amber-300 transition hover:text-amber-200"
                >
                  <span>{t('onlineDetailsLink')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>

            {prayerDialInPhone && (
              <div className="flex flex-wrap items-center gap-1 text-xs text-slate-300 md:justify-end">
                <Phone
                  className="h-3.5 w-3.5 shrink-0 text-amber-300/80"
                  aria-hidden="true"
                />
                <span className="text-slate-500">
                  {tServices('dialInShortLabel')}
                </span>
                {prayerDialInHref ? (
                  <a
                    href={prayerDialInHref}
                    className="font-mono font-semibold text-white underline-offset-2 transition hover:text-amber-200 hover:underline"
                  >
                    {prayerDialInPhone}
                  </a>
                ) : (
                  <span className="font-mono font-semibold text-white">
                    {prayerDialInPhone}
                  </span>
                )}
                <CopyValueButton value={prayerDialInPhone} variant="dark" />
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/10 pt-6 text-[11px] tracking-[0.14em] text-slate-500 uppercase sm:flex-row sm:items-center sm:justify-between">
          <p>{churchName}</p>
          <p className="text-slate-400">COGOP Canada</p>
        </div>
      </div>
    </footer>
  );
}

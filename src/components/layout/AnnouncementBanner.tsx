import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { SiteSettingsAnnouncementBanner } from '@/sanity/lib/types';

interface AnnouncementBannerProps {
  banner?: SiteSettingsAnnouncementBanner | null;
}

export function AnnouncementBanner({ banner }: AnnouncementBannerProps) {
  const text = banner?.text?.trim();
  if (!banner?.enabled || !text) {
    return null;
  }

  const linkLabel = banner.linkLabel?.trim() || null;
  const linkHref = banner.linkHref?.trim() || null;
  const hasLink = Boolean(linkLabel && linkHref);
  const isExternal = Boolean(linkHref && /^https?:\/\//i.test(linkHref));

  const linkClass =
    'group inline-flex items-center gap-1 font-bold text-amber-300 underline decoration-amber-300/60 underline-offset-4 transition hover:text-amber-200';

  return (
    <div
      role="region"
      aria-label="Annonce"
      className="border-b border-white/10 bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#1E1B4B] text-white"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2.5 text-center text-xs leading-snug sm:px-6 sm:text-sm">
        <span className="inline-flex items-center gap-2 font-medium text-indigo-50">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300"
            aria-hidden="true"
          />
          <span>{text}</span>
        </span>

        {hasLink && linkHref && linkLabel &&
          (isExternal ? (
            <a
              href={linkHref}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              <span>{linkLabel}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          ) : (
            <Link href={linkHref} className={linkClass}>
              <span>{linkLabel}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ))}
      </div>
    </div>
  );
}

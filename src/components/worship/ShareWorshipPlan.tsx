'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Link2, MessageCircle, Share2 } from 'lucide-react';
import type { AppLocale } from '@/i18n/routing';

interface ShareWorshipPlanProps {
  planTitle: string;
  formattedDate: string;
  leader: string;
  adorationKey?: string | null;
  kompaKey?: string | null;
  dressCodeSummary?: string | null;
  dateSlug: string;
  locale: AppLocale;
  contrast?: 'light' | 'dark';
}

export function ShareWorshipPlan({
  planTitle,
  formattedDate,
  leader,
  adorationKey,
  kompaKey,
  dressCodeSummary,
  dateSlug,
  locale,
  contrast = 'dark',
}: ShareWorshipPlanProps) {
  const t = useTranslations('worship.share');
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function getShareUrl(): string {
    const basePath =
      locale === 'fr' ? '/plan-adoration' : `/${locale}/plan-adoration`;
    const relative = `${basePath}?date=${encodeURIComponent(dateSlug)}`;

    if (typeof window !== 'undefined') {
      return `${window.location.origin}${relative}`;
    }

    const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://edpd.ca';
    return `${envSiteUrl.replace(/\/$/, '')}${relative}`;
  }

  async function handleCopyLink() {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    window.setTimeout(() => {
      setCopied(false);
      setOpen(false);
    }, 1400);
  }

  function handleWhatsAppShare() {
    const url = getShareUrl();
    const keysSummary = [
      adorationKey ? `Adoration: ${adorationKey}` : null,
      kompaKey ? `Kompa: ${kompaKey}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    const lines = [
      `*${planTitle || t('whatsappIntro')}*`,
      formattedDate,
      `${t('whatsappLeader')}: ${leader}`,
      keysSummary ? `${t('whatsappKeys')}: ${keysSummary}` : null,
      dressCodeSummary
        ? `${t('whatsappDressCode')}: ${dressCodeSummary}`
        : null,
      url,
    ].filter(Boolean);

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('buttonAria')}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border transition focus:outline-none focus-visible:ring-2 ${
          contrast === 'light'
            ? open
              ? 'border-white/50 bg-white/20 text-white focus-visible:ring-white'
              : 'border-white/30 bg-white/10 text-white hover:bg-white/20 focus-visible:ring-white'
            : open
              ? 'border-stone-400 bg-stone-100 text-slate-950 focus-visible:ring-slate-900'
              : 'border-stone-300 bg-white text-slate-700 hover:border-stone-400 hover:text-slate-950 focus-visible:ring-slate-900'
        }`}
      >
        <Share2 className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-56 origin-top-right rounded-sm border border-stone-200 bg-white p-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleCopyLink}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-[#FAF8F5] hover:text-slate-950"
          >
            {copied ? (
              <Check className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            ) : (
              <Link2 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            )}
            <span className={copied ? 'font-semibold text-emerald-800' : undefined}>
              {copied ? t('copied') : t('copyLink')}
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleWhatsAppShare}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-[#FAF8F5] hover:text-slate-950"
          >
            <MessageCircle
              className="h-4 w-4 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span>{t('whatsapp')}</span>
          </button>
        </div>
      )}
    </div>
  );
}

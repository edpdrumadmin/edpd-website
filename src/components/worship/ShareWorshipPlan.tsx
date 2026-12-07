'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Link2, MessageCircle } from 'lucide-react';

interface ShareWorshipPlanProps {
  planTitle: string;
  formattedDate: string;
  leader: string;
  adorationKey?: string | null;
  kompaKey?: string | null;
  dressCodeSummary?: string | null;
  dateSlug: string;
  locale: 'fr' | 'en';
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
}: ShareWorshipPlanProps) {
  const t = useTranslations('worship.share');
  const [copied, setCopied] = useState(false);

  function getShareUrl(): string {
    const basePath = locale === 'en' ? '/en/plan-adoration' : '/plan-adoration';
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
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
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
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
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
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleCopyLink}
        className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition sm:flex-none ${
          copied
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-stone-200 bg-white text-slate-800 shadow-xs hover:border-stone-300 hover:bg-stone-50'
        }`}
      >
        {copied ? (
          <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
        ) : (
          <Link2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
        )}
        <span>{copied ? t('copied') : t('copyLink')}</span>
      </button>

      <button
        type="button"
        onClick={handleWhatsAppShare}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#168a46] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#12733a] sm:flex-none"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>{t('whatsapp')}</span>
      </button>
    </div>
  );
}

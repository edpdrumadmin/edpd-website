'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Copy } from 'lucide-react';

interface CopyValueButtonProps {
  value: string;
  variant?: 'light' | 'dark';
  showCopiedLabel?: boolean;
  className?: string;
}

export function CopyValueButton({
  value,
  variant = 'light',
  showCopiedLabel = false,
  className = '',
}: CopyValueButtonProps) {
  const t = useTranslations('services');
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  const label = copied ? t('copiedValue') : t('copyValue');
  const isDark = variant === 'dark';

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={label}
      aria-label={`${label} ${value}`}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
        showCopiedLabel && copied ? 'h-7 px-2.5 text-xs font-semibold' : 'h-7 w-7'
      } ${
        copied
          ? isDark
            ? 'bg-emerald-500/15 text-emerald-400'
            : 'bg-emerald-50 text-emerald-700'
          : isDark
            ? 'text-slate-400 hover:bg-white/10 hover:text-white'
            : 'text-slate-500 hover:bg-slate-200/70 hover:text-[#312E81]'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {showCopiedLabel && <span>{t('copiedValue')}</span>}
        </>
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}

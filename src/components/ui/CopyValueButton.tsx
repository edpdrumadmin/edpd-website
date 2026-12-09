'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Copy } from 'lucide-react';

interface CopyValueButtonProps {
  value: string;
  variant?: 'light' | 'dark';
  className?: string;
}

export function CopyValueButton({
  value,
  variant = 'light',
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
      className={`inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
        copied
          ? isDark
            ? 'text-emerald-400'
            : 'text-emerald-600'
          : isDark
            ? 'text-slate-400 hover:bg-white/10 hover:text-white'
            : 'text-slate-400 hover:bg-slate-200/70 hover:text-[#312E81]'
      } ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </button>
  );
}

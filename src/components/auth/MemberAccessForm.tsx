'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type { AppLocale } from '@/i18n/routing';
import { sanitizeRedirectPath } from '@/lib/memberAuth';

export function MemberAccessForm() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('memberAccess');
  const searchParams = useSearchParams();

  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaultDestination = locale === 'en' ? '/en/programme' : '/programme';
  const redirectTarget = sanitizeRedirectPath(
    searchParams.get('redirect'),
    defaultDestination,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmed = code.trim();
    if (!trimmed) {
      setErrorMessage(t('errorEmpty'));
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/member-auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code: trimmed }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          setErrorMessage(t('errorInvalid'));
        } else {
          setErrorMessage(t('errorGeneric'));
        }
        setIsSubmitting(false);
        return;
      }

      // Full navigation ensures the newly set HttpOnly cookie is immediately
      // reflected across both the destination page and the SiteHeader server state.
      window.location.assign(redirectTarget);
    } catch {
      setErrorMessage(t('errorGeneric'));
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
      <div>
        <label
          htmlFor="member-access-code"
          className="block text-xs font-bold tracking-[0.14em] text-slate-600 uppercase"
        >
          {t('codeLabel')}
        </label>

        <div className="relative mt-2">
          <KeyRound
            className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="member-access-code"
            name="code"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder={t('codePlaceholder')}
            aria-invalid={Boolean(errorMessage)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-3.5 pr-4 pl-11 font-mono text-base font-bold tracking-wider text-slate-950 uppercase transition placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 placeholder:normal-case focus:border-[#312E81] focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn-brand-primary group w-full cursor-pointer disabled:cursor-wait disabled:opacity-75"
      >
        {isSubmitting ? (
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
        ) : null}
        <span>{isSubmitting ? t('submitting') : t('submit')}</span>
        {!isSubmitting && (
          <ArrowRight
            className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        )}
      </button>

      <p className="flex items-center justify-center gap-1.5 pt-1 text-xs font-medium text-slate-500">
        <ShieldCheck
          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
          aria-hidden="true"
        />
        <span>{t('rememberNote')}</span>
      </p>
    </form>
  );
}

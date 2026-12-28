'use client';

import { useEffect, useState } from 'react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  ClipboardCheck,
  ExternalLink,
  Heart,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import type { GovernanceSubmissionItem } from '@/app/api/admin/governance/route';

interface GovernanceApiResponse {
  ok?: boolean;
  error?: string;
  submissions?: GovernanceSubmissionItem[];
}

interface GovernancePanelProps {
  onSessionExpired?: () => void;
}

type SubmissionFilter =
  | 'all'
  | 'affiliationSubmission'
  | 'prayerRequest'
  | 'infoRequest';

function formatSubmissionDate(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-CA' : 'fr-CA', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function GovernancePanel({ onSessionExpired }: GovernancePanelProps) {
  const locale = useLocale();
  const t = useTranslations('adminPage.governance');

  const [submissions, setSubmissions] = useState<GovernanceSubmissionItem[]>(
    [],
  );
  const [filter, setFilter] = useState<SubmissionFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchGovernance() {
      try {
        const response = await fetch('/api/admin/governance', {
          cache: 'no-store',
        });
        if (cancelled) return;
        if (response.status === 401) {
          onSessionExpired?.();
          return;
        }
        const data = (await response.json()) as GovernanceApiResponse;
        if (cancelled) return;
        if (!response.ok || !data.ok) {
          setErrorMessage(t('errorLoad'));
          return;
        }

        setSubmissions(data.submissions ?? []);
      } catch {
        if (!cancelled) setErrorMessage(t('errorLoad'));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void fetchGovernance();
    return () => {
      cancelled = true;
    };
  }, [onSessionExpired, t]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
        <div className="h-56 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
      </div>
    );
  }

  const filteredSubmissions =
    filter === 'all'
      ? submissions
      : submissions.filter((item) => item._type === filter);

  return (
    <div className="space-y-6">
      {/* Section 1: Access Codes Managed via Vercel Environment Variables */}
      <section className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
        <div className="border-b border-stone-200 pb-4">
          <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
            {t('accessEyebrow')}
          </p>
          <h2 className="mt-1 font-serif text-xl font-semibold text-slate-950">
            {t('accessTitle')}
          </h2>
        </div>

        <div className="mt-4 flex items-start gap-3 rounded-sm border border-stone-200 bg-[#FAF8F5] px-4 py-3.5 text-sm leading-relaxed text-slate-700">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#1E1B4B]"
            aria-hidden="true"
          />
          <p>{t('envManagedNotice')}</p>
        </div>
      </section>

      {/* Section 2: Recent Submissions (Read-Only Chronological Feed) */}
      <div className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
              {t('submissionsEyebrow')}
            </p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-slate-950">
              {t('submissionsTitle')}
            </h2>
          </div>

          <NextLink
            href="/studio/structure/contacts-prayers-space"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1E1B4B] underline-offset-4 hover:underline"
          >
            <span>{t('openStudioSubmissions')}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </NextLink>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="mt-4 rounded-sm border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
          >
            {errorMessage}
          </p>
        )}

        {/* Clean Editorial Filter Bar */}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-b border-stone-200 pb-3 text-xs">
          {(
            [
              ['all', t('filters.all')],
              ['affiliationSubmission', t('filters.affiliation')],
              ['prayerRequest', t('filters.prayer')],
              ['infoRequest', t('filters.info')],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`cursor-pointer border-b-2 pb-1 font-medium transition-colors ${
                filter === key
                  ? 'border-[#1E1B4B] text-[#1E1B4B]'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filteredSubmissions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {t('submissionsEmpty')}
          </p>
        ) : (
          <ul className="divide-y divide-stone-200">
            {filteredSubmissions.map((item) => {
              const TypeIcon =
                item._type === 'affiliationSubmission'
                  ? ClipboardCheck
                  : item._type === 'prayerRequest'
                    ? Heart
                    : Mail;
              const typeLabel =
                item._type === 'affiliationSubmission'
                  ? t('types.affiliation')
                  : item._type === 'prayerRequest'
                    ? t('types.prayer')
                    : t('types.info');

              return (
                <li key={item._id} className="py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium tracking-[0.16em] uppercase">
                      <TypeIcon
                        className="h-3.5 w-3.5 shrink-0 text-amber-700"
                        aria-hidden="true"
                      />
                      <span className="text-amber-800">{typeLabel}</span>
                      {item.isConfidential && (
                        <>
                          <span className="text-stone-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 text-red-700">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span>{t('confidentialLabel')}</span>
                          </span>
                        </>
                      )}
                    </div>

                    <time className="font-mono text-[11px] text-slate-400">
                      {formatSubmissionDate(item.submittedAt, locale)}
                    </time>
                  </div>

                  <p className="mt-1.5 font-serif text-base font-semibold text-slate-950">
                    {item.displayName}
                    {item.subject ? (
                      <span className="font-sans text-sm font-normal text-slate-600">
                        {' '}
                        — {item.subject}
                      </span>
                    ) : null}
                  </p>

                  {(item.email || item.phone) && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {[item.email, item.phone].filter(Boolean).join(' · ')}
                    </p>
                  )}

                  {item.summary && (
                    <p className="mt-2 border-l border-stone-300 pl-3 text-sm leading-relaxed whitespace-pre-line text-slate-700">
                      {item.summary}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

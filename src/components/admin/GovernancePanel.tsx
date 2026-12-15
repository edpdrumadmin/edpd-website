'use client';

import { type FormEvent, useEffect, useState } from 'react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  Lock,
  Mail,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  GovernanceStaffCode,
  GovernanceSubmissionItem,
} from '@/app/api/admin/governance/route';
import type { AdminRole } from '@/lib/adminAuth';

interface GovernanceApiResponse {
  ok?: boolean;
  error?: string;
  staffAccessCodes?: GovernanceStaffCode[];
  submissions?: GovernanceSubmissionItem[];
}

interface GovernancePanelProps {
  onSessionExpired?: () => void;
}

type SubmissionFilter = 'all' | 'affiliationSubmission' | 'prayerRequest' | 'infoRequest';

function generateLocalKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ac-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `ac-${Math.random().toString(36).slice(2, 10)}`;
}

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

  const [codes, setCodes] = useState<GovernanceStaffCode[]>([]);
  const [submissions, setSubmissions] = useState<GovernanceSubmissionItem[]>(
    [],
  );
  const [filter, setFilter] = useState<SubmissionFilter>('all');
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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

        setCodes(data.staffAccessCodes ?? []);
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

  function handleAddCode() {
    const newKey = generateLocalKey();
    setCodes((prev) => [
      ...prev,
      {
        _key: newKey,
        label: '',
        code: '',
        role: 'live_operator',
      },
    ]);
    setRevealedKeys((prev) => ({ ...prev, [newKey]: true }));
  }

  function handleUpdateCode(
    key: string,
    patch: Partial<Omit<GovernanceStaffCode, '_key'>>,
  ) {
    setCodes((prev) =>
      prev.map((item) => (item._key === key ? { ...item, ...patch } : item)),
    );
  }

  function handleRemoveCode(key: string) {
    setCodes((prev) => prev.filter((item) => item._key !== key));
  }

  function toggleReveal(key: string) {
    setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleSaveCodes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const hasIncomplete = codes.some(
      (entry) => !entry.label.trim() || !entry.code.trim(),
    );
    if (hasIncomplete) {
      setErrorMessage(t('errorIncomplete'));
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staffAccessCodes: codes }),
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as GovernanceApiResponse;
      if (!response.ok || !data.ok) {
        setErrorMessage(
          data.error === 'sanity_write_unconfigured'
            ? t('errorWriteToken')
            : t('errorSave'),
        );
        return;
      }

      if (data.staffAccessCodes) {
        setCodes(data.staffAccessCodes);
      }
      setSuccessMessage(t('savedSuccess'));
    } catch {
      setErrorMessage(t('errorSave'));
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-44 w-full animate-pulse rounded-sm border border-stone-200 bg-white" />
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
      {/* Section 1: Staff Access Codes Management (RBAC) */}
      <form
        onSubmit={handleSaveCodes}
        className="rounded-sm border border-stone-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-amber-700 uppercase">
              {t('accessEyebrow')}
            </p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-slate-950">
              {t('accessTitle')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {t('ssoReadyNotice')}
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddCode}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-[#1E1B4B] bg-[#1E1B4B] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-white transition hover:bg-[#312E81]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('addCodeButton')}</span>
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {codes.length === 0 ? (
            <p className="rounded-sm border border-dashed border-stone-300 px-4 py-6 text-center text-xs text-slate-500">
              {t('noCodesYet')}
            </p>
          ) : (
            codes.map((entry) => {
              const isRevealed = Boolean(revealedKeys[entry._key]);
              return (
                <div
                  key={entry._key}
                  className="grid grid-cols-1 gap-2.5 rounded-sm border border-stone-200 bg-[#FAF8F5]/70 p-3.5 sm:grid-cols-[1fr_1fr_190px_auto] sm:items-center"
                >
                  <input
                    type="text"
                    required
                    value={entry.label}
                    onChange={(e) =>
                      handleUpdateCode(entry._key, { label: e.target.value })
                    }
                    placeholder={t('labelPlaceholder')}
                    aria-label={t('labelPlaceholder')}
                    className="rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none"
                  />

                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type={isRevealed ? 'text' : 'password'}
                      required
                      value={entry.code}
                      onChange={(e) =>
                        handleUpdateCode(entry._key, { code: e.target.value })
                      }
                      placeholder={t('codePlaceholder')}
                      aria-label={t('codePlaceholder')}
                      className="w-full rounded-sm border border-stone-300 bg-white py-2 pr-9 pl-8 font-mono text-xs font-medium text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#1E1B4B] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => toggleReveal(entry._key)}
                      aria-label={isRevealed ? t('hideCode') : t('showCode')}
                      className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center text-slate-400 hover:text-slate-800"
                    >
                      {isRevealed ? (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <select
                    value={entry.role}
                    onChange={(e) =>
                      handleUpdateCode(entry._key, {
                        role: e.target.value as AdminRole,
                      })
                    }
                    aria-label={t('roleAria')}
                    className="rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-[#1E1B4B] focus:outline-none"
                  >
                    <option value="live_operator">
                      {t('roles.live_operator')}
                    </option>
                    <option value="worship_leader">
                      {t('roles.worship_leader')}
                    </option>
                    <option value="admin">{t('roles.admin')}</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleRemoveCode(entry._key)}
                    aria-label={t('removeCodeAria')}
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-400 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {successMessage && (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </p>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="mt-4 rounded-sm border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
          >
            {errorMessage}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">{t('legacyFallbackNote')}</p>
          <button
            type="submit"
            disabled={isSaving}
            className="btn-brand-primary cursor-pointer justify-center px-5 py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isSaving ? t('savingButton') : t('saveCodesButton')}</span>
          </button>
        </div>
      </form>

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

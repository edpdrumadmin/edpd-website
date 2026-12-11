'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Heart,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import type { AppLocale } from '@/i18n/routing';

type ContactTab = 'info' | 'prayer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INPUT_CLASS =
  'block w-full max-w-full min-w-0 box-border h-11 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-slate-950 transition placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none';

const TEXTAREA_CLASS =
  'block w-full max-w-full min-w-0 box-border rounded-sm border border-stone-300 bg-[#FAF8F5] px-3.5 py-2.5 text-sm leading-relaxed text-slate-950 transition placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none';

const LABEL_CLASS =
  'block mb-2 text-[11px] font-semibold tracking-[0.15em] leading-snug text-slate-600 uppercase';

export function ContactPrayerForm() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('contactPage');
  const searchParams = useSearchParams();

  const rawType = searchParams.get('type')?.toLowerCase() ?? '';
  const rawTab = searchParams.get('tab')?.toLowerCase() ?? '';
  const urlDefaultTab: ContactTab =
    rawType === 'priere' ||
    rawType === 'prayer' ||
    rawTab === 'prayer' ||
    rawTab === 'priere'
      ? 'prayer'
      : 'info';

  const [selectedTab, setSelectedTab] = useState<ContactTab | null>(null);
  const activeTab: ContactTab = selectedTab ?? urlDefaultTab;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isConfidential, setIsConfidential] = useState(false);
  const [website, setWebsite] = useState(''); // anti-spam honeypot

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedTab, setSubmittedTab] = useState<ContactTab | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (activeTab === 'info') {
      if (
        cleanName.length < 2 ||
        !EMAIL_REGEX.test(cleanEmail) ||
        cleanMessage.length < 5
      ) {
        setErrorMessage(t('errorInfoValidation'));
        return;
      }
    } else {
      if (cleanMessage.length < 5) {
        setErrorMessage(t('errorPrayerValidation'));
        return;
      }
      if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
        setErrorMessage(t('errorEmailValidation'));
        return;
      }
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requestType: activeTab,
          fullName: cleanName,
          email: cleanEmail,
          phone: phone.trim(),
          subject: activeTab === 'info' ? subject.trim() : '',
          message: activeTab === 'info' ? cleanMessage : '',
          prayerTopic: activeTab === 'prayer' ? cleanMessage : '',
          isConfidential: activeTab === 'prayer' ? isConfidential : false,
          locale,
          website,
        }),
      });

      if (!response.ok) {
        setErrorMessage(
          response.status === 400
            ? activeTab === 'prayer'
              ? t('errorPrayerValidation')
              : t('errorInfoValidation')
            : t('errorGeneric'),
        );
        setIsSubmitting(false);
        return;
      }

      setSubmittedTab(activeTab);
      setFullName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      setIsConfidential(false);
      setWebsite('');
    } catch {
      setErrorMessage(t('errorGeneric'));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submittedTab) {
    return (
      <div className="rounded-sm border border-stone-200 bg-white p-8 sm:p-10">
        <div className="flex items-start gap-4">
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-serif text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
              {submittedTab === 'prayer'
                ? t('successPrayerTitle')
                : t('successInfoTitle')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              {submittedTab === 'prayer'
                ? t('successPrayerBody')
                : t('successInfoBody')}
            </p>
            <button
              type="button"
              onClick={() => setSubmittedTab(null)}
              className="btn-brand-secondary mt-6 cursor-pointer px-5 py-2.5 text-xs sm:text-sm"
            >
              {t('sendAnother')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-sm border border-stone-200 bg-white">
      {/* Two Editorial Tabs */}
      <div
        role="tablist"
        aria-label={t('tabsAria')}
        className="grid grid-cols-1 border-b border-stone-200 bg-[#FAF8F5] sm:grid-cols-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'info'}
          onClick={() => {
            setSelectedTab('info');
            setErrorMessage(null);
          }}
          className={`flex cursor-pointer items-center justify-center gap-2 border-b-2 px-5 py-4 text-xs font-semibold tracking-[0.16em] uppercase transition-colors sm:text-sm ${
            activeTab === 'info'
              ? 'border-[#1E1B4B] bg-white text-[#1E1B4B]'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Mail className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{t('tabInfo')}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'prayer'}
          onClick={() => {
            setSelectedTab('prayer');
            setErrorMessage(null);
          }}
          className={`flex cursor-pointer items-center justify-center gap-2 border-t border-b-2 border-t-stone-200 px-5 py-4 text-xs font-semibold tracking-[0.16em] uppercase transition-colors sm:border-t-0 sm:border-l sm:border-l-stone-200 sm:text-sm ${
            activeTab === 'prayer'
              ? 'border-b-[#1E1B4B] bg-white text-[#1E1B4B]'
              : 'border-b-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Heart className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{t('tabPrayer')}</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6 sm:p-8">
        <p className="border-l-2 border-amber-700/50 bg-[#FDFBF7] px-4 py-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
          {activeTab === 'prayer' ? t('tabPrayerHint') : t('tabInfoHint')}
        </p>

        {/* Anti-spam honeypot */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 md:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="contact-fullname" className={LABEL_CLASS}>
              {activeTab === 'prayer'
                ? t('fullNamePrayerLabel')
                : t('fullNameLabel')}{' '}
              {activeTab === 'info' && <span className="text-amber-700">*</span>}
            </label>
            <input
              id="contact-fullname"
              name="fullName"
              type="text"
              required={activeTab === 'info'}
              autoComplete="name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder={
                activeTab === 'prayer'
                  ? t('fullNamePrayerPlaceholder')
                  : t('fullNamePlaceholder')
              }
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="contact-email" className={LABEL_CLASS}>
              {activeTab === 'prayer'
                ? t('emailOptionalLabel')
                : t('emailLabel')}{' '}
              {activeTab === 'info' && <span className="text-amber-700">*</span>}
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              required={activeTab === 'info'}
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder={t('emailPlaceholder')}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div
          className={`grid grid-cols-1 items-end gap-x-6 gap-y-5 ${
            activeTab === 'info' ? 'md:grid-cols-2' : ''
          }`}
        >
          <div className="min-w-0">
            <label htmlFor="contact-phone" className={LABEL_CLASS}>
              {t('phoneLabel')}
            </label>
            <input
              id="contact-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder={t('phonePlaceholder')}
              className={INPUT_CLASS}
            />
          </div>

          {activeTab === 'info' && (
            <div className="min-w-0">
              <label htmlFor="contact-subject" className={LABEL_CLASS}>
                {t('subjectLabel')}
              </label>
              <input
                id="contact-subject"
                name="subject"
                type="text"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder={t('subjectPlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
          )}
        </div>

        {activeTab === 'prayer' && (
          <label className="flex cursor-pointer items-start gap-3 rounded-sm border border-stone-200 bg-[#FAF8F5] p-4 text-sm leading-relaxed text-slate-800">
            <input
              type="checkbox"
              checked={isConfidential}
              onChange={(event) => setIsConfidential(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-[#1E1B4B]"
            />
            <span className="flex items-start gap-2">
              <Lock
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>{t('confidentialCheckbox')}</span>
            </span>
          </label>
        )}

        <div className="min-w-0">
          <label htmlFor="contact-message" className={LABEL_CLASS}>
            {activeTab === 'prayer'
              ? t('prayerTopicLabel')
              : t('messageLabel')}{' '}
            <span className="text-amber-700">*</span>
          </label>
          <textarea
            id="contact-message"
            name="message"
            required
            rows={5}
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder={
              activeTab === 'prayer'
                ? t('prayerTopicPlaceholder')
                : t('messagePlaceholder')
            }
            className={TEXTAREA_CLASS}
          />
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-sm border border-red-200 bg-red-50/90 px-4 py-3 text-sm font-medium text-red-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-brand-primary group w-full cursor-pointer sm:w-auto disabled:cursor-wait disabled:opacity-75"
          >
            {isSubmitting && (
              <Loader2
                className="h-4 w-4 shrink-0 animate-spin"
                aria-hidden="true"
              />
            )}
            <span>
              {isSubmitting
                ? t('submitting')
                : activeTab === 'prayer'
                  ? t('submitPrayer')
                  : t('submitInfo')}
            </span>
            {!isSubmitting && (
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

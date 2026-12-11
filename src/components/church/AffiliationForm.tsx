'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import type { AppLocale } from '@/i18n/routing';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INPUT_CLASS =
  'block w-full max-w-full min-w-0 box-border h-11 rounded-sm border border-stone-300 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-slate-950 transition placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none';

const LABEL_CLASS =
  'block mb-2 text-[11px] font-semibold tracking-[0.15em] leading-snug text-slate-600 uppercase';

export function AffiliationForm() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('ourChurch.affiliation');

  /* Section 1: Personal Info */
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [sex, setSex] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [referenceInfo, setReferenceInfo] = useState('');
  const [maritalStatus, setMaritalStatus] = useState('');

  /* Section 2: Christian Journey & Previous Church */
  const [baptismPlace, setBaptismPlace] = useState('');
  const [baptismDate, setBaptismDate] = useState('');
  const [lastChurch, setLastChurch] = useState('');
  const [lastPastorName, setLastPastorName] = useState('');
  const [lastPastorPhone, setLastPastorPhone] = useState('');
  const [hadMinistry, setHadMinistry] = useState(false);
  const [ministryName, setMinistryName] = useState('');
  const [lastRole, setLastRole] = useState('');

  /* Section 3: Commitment & Signature */
  const [salvationDate, setSalvationDate] = useState('');
  const [membershipCourseInstructor, setMembershipCourseInstructor] =
    useState('');
  const [commitmentAccepted, setCommitmentAccepted] = useState(false);
  const [electronicSignature, setElectronicSignature] = useState('');
  const [signatureDate, setSignatureDate] = useState('');
  const [website, setWebsite] = useState(''); // anti-spam honeypot

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    if (
      !lastName.trim() ||
      !firstName.trim() ||
      !EMAIL_REGEX.test(email.trim()) ||
      phone.trim().length < 5 ||
      currentAddress.trim().length < 3 ||
      !commitmentAccepted ||
      electronicSignature.trim().length < 2
    ) {
      setErrorMessage(t('errorValidation'));
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/affiliation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lastName: lastName.trim(),
          firstName: firstName.trim(),
          sex,
          birthDate,
          birthPlace: birthPlace.trim(),
          currentAddress: currentAddress.trim(),
          email: email.trim(),
          phone: phone.trim(),
          referenceInfo: referenceInfo.trim(),
          maritalStatus,
          baptismPlace: baptismPlace.trim(),
          baptismDate: baptismDate.trim(),
          lastChurch: lastChurch.trim(),
          lastPastorName: lastPastorName.trim(),
          lastPastorPhone: lastPastorPhone.trim(),
          hadMinistry,
          ministryName: hadMinistry ? ministryName.trim() : '',
          lastRole: hadMinistry ? lastRole.trim() : '',
          salvationDate: salvationDate.trim(),
          membershipCourseInstructor: membershipCourseInstructor.trim(),
          commitmentAccepted,
          electronicSignature: electronicSignature.trim(),
          signatureDate:
            signatureDate || new Date().toISOString().slice(0, 10),
          locale,
          website,
        }),
      });

      if (!response.ok) {
        setErrorMessage(
          response.status === 400 ? t('errorValidation') : t('errorGeneric'),
        );
        setIsSubmitting(false);
        return;
      }

      setSubmitted(true);
    } catch {
      setErrorMessage(t('errorGeneric'));
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setSubmitted(false);
    setLastName('');
    setFirstName('');
    setSex('');
    setBirthDate('');
    setBirthPlace('');
    setCurrentAddress('');
    setEmail('');
    setPhone('');
    setReferenceInfo('');
    setMaritalStatus('');
    setBaptismPlace('');
    setBaptismDate('');
    setLastChurch('');
    setLastPastorName('');
    setLastPastorPhone('');
    setHadMinistry(false);
    setMinistryName('');
    setLastRole('');
    setSalvationDate('');
    setMembershipCourseInstructor('');
    setCommitmentAccepted(false);
    setElectronicSignature('');
    setSignatureDate('');
    setErrorMessage(null);
  }

  if (submitted) {
    return (
      <div className="rounded-sm border border-stone-200 bg-white p-8 sm:p-12">
        <div className="flex items-start gap-4">
          <CheckCircle2
            className="mt-1 h-6 w-6 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-slate-950">
              {t('successTitle')}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {t('successBody')}
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="btn-brand-secondary mt-6 cursor-pointer px-5 py-2.5 text-sm"
            >
              {t('submitAnother')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="divide-y divide-stone-200 overflow-hidden rounded-sm border border-stone-200 bg-white"
    >
      {/* Anti-spam honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="affiliation-website">Website</label>
        <input
          id="affiliation-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {/* SECTION 01: Renseignements personnels */}
      <fieldset className="min-w-0 space-y-5 p-5 sm:p-10">
        <legend className="w-full border-b border-stone-200 pb-3 text-xs font-semibold tracking-[0.2em] text-[#1E1B4B] uppercase">
          {t('section1Title')}
        </legend>

        <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 pt-2 md:grid-cols-12">
          <div className="min-w-0 md:col-span-5">
            <label htmlFor="aff-lastName" className={LABEL_CLASS}>
              {t('lastName')} <span className="text-amber-700">*</span>
            </label>
            <input
              id="aff-lastName"
              type="text"
              required
              autoComplete="family-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0 md:col-span-5">
            <label htmlFor="aff-firstName" className={LABEL_CLASS}>
              {t('firstName')} <span className="text-amber-700">*</span>
            </label>
            <input
              id="aff-firstName"
              type="text"
              required
              autoComplete="given-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0 md:col-span-2">
            <label htmlFor="aff-sex" className={LABEL_CLASS}>
              {t('sex')}
            </label>
            <select
              id="aff-sex"
              value={sex}
              onChange={(e) => setSex(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">{t('sexSelect')}</option>
              <option value="M">{t('sexMale')}</option>
              <option value="F">{t('sexFemale')}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 md:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="aff-birthDate" className={LABEL_CLASS}>
              {t('birthDate')}
            </label>
            <input
              id="aff-birthDate"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="aff-birthPlace" className={LABEL_CLASS}>
              {t('birthPlace')}
            </label>
            <input
              id="aff-birthPlace"
              type="text"
              value={birthPlace}
              onChange={(e) => setBirthPlace(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="min-w-0">
          <label htmlFor="aff-address" className={LABEL_CLASS}>
            {t('currentAddress')} <span className="text-amber-700">*</span>
          </label>
          <input
            id="aff-address"
            type="text"
            required
            autoComplete="street-address"
            value={currentAddress}
            onChange={(e) => setCurrentAddress(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 md:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="aff-email" className={LABEL_CLASS}>
              {t('email')} <span className="text-amber-700">*</span>
            </label>
            <input
              id="aff-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="aff-phone" className={LABEL_CLASS}>
              {t('phone')} <span className="text-amber-700">*</span>
            </label>
            <input
              id="aff-phone"
              type="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 md:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="aff-reference" className={LABEL_CLASS}>
              {t('referenceInfo')}
            </label>
            <input
              id="aff-reference"
              type="text"
              value={referenceInfo}
              onChange={(e) => setReferenceInfo(e.target.value)}
              placeholder={t('referencePlaceholder')}
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="aff-maritalStatus" className={LABEL_CLASS}>
              {t('maritalStatus')}
            </label>
            <select
              id="aff-maritalStatus"
              value={maritalStatus}
              onChange={(e) => setMaritalStatus(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">{t('maritalOptions.select')}</option>
              <option value="Célibataire">{t('maritalOptions.single')}</option>
              <option value="Marié(e)">{t('maritalOptions.married')}</option>
              <option value="Veuf / Veuve">{t('maritalOptions.widowed')}</option>
              <option value="Divorcé(e)">{t('maritalOptions.divorced')}</option>
              <option value="Autre">{t('maritalOptions.other')}</option>
            </select>
          </div>
        </div>
      </fieldset>

      {/* SECTION 02: Parcours chrétien & Église précédente */}
      <fieldset className="min-w-0 space-y-5 p-5 sm:p-10">
        <legend className="w-full border-b border-stone-200 pb-3 text-xs font-semibold tracking-[0.2em] text-[#1E1B4B] uppercase">
          {t('section2Title')}
        </legend>

        <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 pt-2 md:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="aff-baptismPlace" className={LABEL_CLASS}>
              {t('baptismPlace')}
            </label>
            <input
              id="aff-baptismPlace"
              type="text"
              value={baptismPlace}
              onChange={(e) => setBaptismPlace(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="aff-baptismDate" className={LABEL_CLASS}>
              {t('baptismDate')}
            </label>
            <input
              id="aff-baptismDate"
              type="text"
              placeholder="AAAA-MM-JJ"
              value={baptismDate}
              onChange={(e) => setBaptismDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="min-w-0">
          <label htmlFor="aff-lastChurch" className={LABEL_CLASS}>
            {t('lastChurch')}
          </label>
          <input
            id="aff-lastChurch"
            type="text"
            value={lastChurch}
            onChange={(e) => setLastChurch(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 md:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="aff-lastPastorName" className={LABEL_CLASS}>
              {t('lastPastorName')}
            </label>
            <input
              id="aff-lastPastorName"
              type="text"
              value={lastPastorName}
              onChange={(e) => setLastPastorName(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="aff-lastPastorPhone" className={LABEL_CLASS}>
              {t('lastPastorPhone')}
            </label>
            <input
              id="aff-lastPastorPhone"
              type="tel"
              value={lastPastorPhone}
              onChange={(e) => setLastPastorPhone(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="min-w-0">
          <p className={LABEL_CLASS}>{t('hadMinistry')}</p>
          <div className="mt-1 flex items-center gap-6">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-800">
              <input
                type="radio"
                name="hadMinistry"
                checked={hadMinistry}
                onChange={() => setHadMinistry(true)}
                className="h-4 w-4 accent-[#1E1B4B]"
              />
              <span>{t('yes')}</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-800">
              <input
                type="radio"
                name="hadMinistry"
                checked={!hadMinistry}
                onChange={() => setHadMinistry(false)}
                className="h-4 w-4 accent-[#1E1B4B]"
              />
              <span>{t('no')}</span>
            </label>
          </div>
        </div>

        {hadMinistry && (
          <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 border-l-2 border-amber-700/50 pl-4 md:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="aff-ministryName" className={LABEL_CLASS}>
                {t('ministryName')}
              </label>
              <input
                id="aff-ministryName"
                type="text"
                value={ministryName}
                onChange={(e) => setMinistryName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="aff-lastRole" className={LABEL_CLASS}>
                {t('lastRole')}
              </label>
              <input
                id="aff-lastRole"
                type="text"
                value={lastRole}
                onChange={(e) => setLastRole(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}
      </fieldset>

      {/* SECTION 03: Engagement officiel (Page 20) & Signature */}
      <fieldset className="min-w-0 space-y-6 p-5 sm:p-10">
        <legend className="w-full border-b border-stone-200 pb-3 text-xs font-semibold tracking-[0.2em] text-[#1E1B4B] uppercase">
          {t('section3Title')}
        </legend>

        <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 pt-2 md:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="aff-salvationDate" className={LABEL_CLASS}>
              {t('salvationDate')}
            </label>
            <input
              id="aff-salvationDate"
              type="text"
              placeholder="AAAA-MM-JJ"
              value={salvationDate}
              onChange={(e) => setSalvationDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="aff-courseInstructor" className={LABEL_CLASS}>
              {t('membershipCourseInstructor')}
            </label>
            <input
              id="aff-courseInstructor"
              type="text"
              value={membershipCourseInstructor}
              onChange={(e) => setMembershipCourseInstructor(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Official Commitment Text from Page 20 (with Hebrews 13:17) */}
        <div className="space-y-3 rounded-sm border border-stone-200 bg-[#FDFBF7] p-5 text-sm leading-relaxed text-slate-700 sm:p-6">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-amber-800 uppercase">
            {t('commitmentHeading')}
          </p>
          <p>{t('commitmentP1')}</p>
          <p>{t('commitmentP2')}</p>
          <p>{t('commitmentP3')}</p>
          <p>{t('commitmentP4')}</p>
          <blockquote className="border-l-2 border-amber-700/60 pl-4 font-serif text-slate-900 italic">
            {t('commitmentVerse')}
          </blockquote>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-sm border border-stone-200 bg-[#FAF8F5] p-4 text-sm leading-relaxed text-slate-800">
          <input
            type="checkbox"
            checked={commitmentAccepted}
            onChange={(e) => {
              setCommitmentAccepted(e.target.checked);
              if (errorMessage) setErrorMessage(null);
            }}
            className="mt-1 h-4 w-4 shrink-0 accent-[#1E1B4B]"
          />
          <span>
            {t('commitmentCheckbox')} <span className="text-amber-700">*</span>
          </span>
        </label>

        <div className="grid grid-cols-1 items-end gap-x-6 gap-y-5 md:grid-cols-12">
          <div className="min-w-0 md:col-span-8">
            <label htmlFor="aff-signature" className={LABEL_CLASS}>
              {t('electronicSignature')}{' '}
              <span className="text-amber-700">*</span>
            </label>
            <input
              id="aff-signature"
              type="text"
              required
              value={electronicSignature}
              onChange={(e) => {
                setElectronicSignature(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder={t('signaturePlaceholder')}
              className={`${INPUT_CLASS} font-serif text-base italic`}
            />
          </div>

          <div className="min-w-0 md:col-span-4">
            <label htmlFor="aff-signatureDate" className={LABEL_CLASS}>
              {t('signatureDate')}
            </label>
            <input
              id="aff-signatureDate"
              type="date"
              value={signatureDate}
              onChange={(e) => setSignatureDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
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

        <div className="pt-2">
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
            <span>{isSubmitting ? t('submitting') : t('submitButton')}</span>
            {!isSubmitting && (
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

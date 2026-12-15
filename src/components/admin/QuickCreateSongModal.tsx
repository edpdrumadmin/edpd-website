'use client';

import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AlertTriangle, Music, Music2, Save, X } from 'lucide-react';
import { formatSongReference } from '@/components/worship/formatters';
import type { AppLocale } from '@/i18n/routing';
import {
  getHymnBookSectionLabel,
  HYMN_BOOK_SECTIONS,
  type RepertoireQuickTab,
} from '@/lib/hymnBooks';
import { findSongDuplicateMatches } from '@/lib/searchNormalize';
import type { Song, SongLanguage, WorshipCategory } from '@/sanity/lib/types';

interface QuickCreateSongModalProps {
  isOpen: boolean;
  existingSongs: Song[];
  initialTitle?: string;
  initialCategory?: RepertoireQuickTab;
  onClose: () => void;
  onSongCreated: (song: Song) => void;
  onSelectExistingSong: (song: Song) => void;
  onSessionExpired?: () => void;
}

interface SongCreateResponse {
  ok?: boolean;
  error?: string;
  song?: Song;
  existingSong?: Song;
}

const NUMBERED_HYMN_BOOKS = HYMN_BOOK_SECTIONS.filter(
  (section) => section.value !== 'CHOEUR',
);

export function QuickCreateSongModal({
  isOpen,
  existingSongs,
  initialTitle = '',
  initialCategory = 'adoration',
  onClose,
  onSongCreated,
  onSelectExistingSong,
  onSessionExpired,
}: QuickCreateSongModalProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('adminPage.worshipEditor.quickCreateModal');

  const [title, setTitle] = useState(initialTitle);
  const [categoryTab, setCategoryTab] =
    useState<RepertoireQuickTab>(initialCategory);
  const [hymnBook, setHymnBook] = useState<string>(
    initialCategory === 'choeurs' ? 'CHOEUR' : 'CE_FR',
  );
  const [hymnNumber, setHymnNumber] = useState('');
  const [language, setLanguage] = useState<SongLanguage>('FR');
  const [defaultKey, setDefaultKey] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [serverDuplicateSong, setServerDuplicateSong] = useState<Song | null>(
    null,
  );

  const titleInputRef = useRef<HTMLInputElement>(null);

  const duplicateCheck = useMemo(() => {
    const resolvedHymnBook = categoryTab === 'choeurs' ? 'CHOEUR' : hymnBook;
    const resolvedCategory =
      categoryTab === 'adoration'
        ? 'adoration'
        : categoryTab === 'louange'
          ? 'louange'
          : '';
    return findSongDuplicateMatches(
      {
        title,
        hymnNumber: categoryTab === 'choeurs' ? '' : hymnNumber,
        hymnBook: resolvedHymnBook,
        worshipCategory: resolvedCategory,
      },
      existingSongs,
    );
  }, [title, hymnNumber, hymnBook, categoryTab, existingSongs]);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialTitle);
    setCategoryTab(initialCategory);
    setHymnBook(initialCategory === 'choeurs' ? 'CHOEUR' : 'CE_FR');
    setHymnNumber('');
    setLanguage('FR');
    setDefaultKey('');
    setLyrics('');
    setErrorMessage(null);
    setServerDuplicateSong(null);

    const frame = window.requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, initialTitle, initialCategory]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isSaving, onClose]);

  const displayedSimilarSongs = useMemo(() => {
    const list = [...duplicateCheck.similarSongs];
    if (
      serverDuplicateSong &&
      !list.some((item) => item._id === serverDuplicateSong._id)
    ) {
      list.unshift(serverDuplicateSong);
    }
    return list.slice(0, 3);
  }, [duplicateCheck.similarSongs, serverDuplicateSong]);

  const hasExactDuplicate = Boolean(
    duplicateCheck.exactMatch || serverDuplicateSong,
  );

  if (!isOpen) return null;

  function handleSelectCategory(next: RepertoireQuickTab) {
    setCategoryTab(next);
    if (next === 'choeurs') {
      setHymnBook('CHOEUR');
      setHymnNumber('');
    } else if (hymnBook === 'CHOEUR') {
      setHymnBook('CE_FR');
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setServerDuplicateSong(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setErrorMessage(t('errorTitle'));
      return;
    }

    if (duplicateCheck.exactMatch) {
      setErrorMessage(t('errorDuplicate'));
      return;
    }

    const resolvedHymnBook = categoryTab === 'choeurs' ? 'CHOEUR' : hymnBook;
    const resolvedWorshipCategory: WorshipCategory | '' =
      categoryTab === 'adoration'
        ? 'adoration'
        : categoryTab === 'louange'
          ? 'louange'
          : '';

    setIsSaving(true);
    try {
      const response = await fetch('/api/admin/songs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: trimmedTitle,
          language,
          hymnBook: resolvedHymnBook,
          hymnNumber: categoryTab === 'choeurs' ? '' : hymnNumber.trim(),
          worshipCategory: resolvedWorshipCategory,
          defaultKey: defaultKey.trim(),
          lyrics: lyrics.trim(),
        }),
      });

      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }

      const data = (await response.json()) as SongCreateResponse;
      if (response.status === 409 && data.existingSong) {
        setServerDuplicateSong(data.existingSong);
        setErrorMessage(t('errorDuplicate'));
        return;
      }

      if (!response.ok || !data.ok || !data.song) {
        setErrorMessage(
          data.error === 'sanity_write_unconfigured'
            ? t('errorWriteToken')
            : data.error || t('errorSave'),
        );
        return;
      }

      onSongCreated({
        ...data.song,
        lastSungDate: null,
        lastSungLeader: null,
        lastSungKey: null,
        lastSungMoment: null,
        timesSung: 0,
      });
    } catch {
      setErrorMessage(t('errorSave'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-create-song-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-sm border border-stone-200 bg-white shadow-xl">
        {/* Editorial Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 bg-stone-50/70 px-5 py-4">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-amber-800 uppercase">
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('eyebrow')}</span>
            </p>
            <h3
              id="quick-create-song-title"
              className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-950"
            >
              {t('title')}
            </h3>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label={t('closeAria')}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-stone-200 bg-white text-slate-500 transition hover:border-slate-900 hover:text-slate-950 disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Title (Required) */}
          <div>
            <label
              htmlFor="quick-song-title"
              className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1.5"
            >
              {t('titleLabel')} *
            </label>
            <input
              ref={titleInputRef}
              id="quick-song-title"
              type="text"
              required
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setServerDuplicateSong(null);
              }}
              placeholder={t('titlePlaceholder')}
              className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          {/* Real-time Anti-Duplicate Warning Box */}
          {displayedSimilarSongs.length > 0 && (
            <div
              role="status"
              className="border border-amber-300 bg-amber-50/70 rounded-sm p-3 text-xs space-y-2"
            >
              <p className="flex items-center gap-1.5 font-semibold text-amber-950">
                <AlertTriangle
                  className="h-3.5 w-3.5 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <span>{t('similarFoundHeading')}</span>
              </p>

              <ul className="divide-y divide-amber-200/80">
                {displayedSimilarSongs.map((existing) => {
                  const ref = formatSongReference(existing);
                  const bookLabel = getHymnBookSectionLabel(
                    existing.hymnBook,
                    locale,
                    'short',
                  );
                  return (
                    <li
                      key={existing._id}
                      className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-serif text-sm font-semibold text-slate-950 truncate">
                          {existing.title}
                        </p>
                        <p className="text-[11px] uppercase tracking-[0.12em] text-slate-600">
                          {[ref, bookLabel, existing.language]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectExistingSong(existing)}
                        className="shrink-0 cursor-pointer rounded-sm border border-slate-950 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-slate-950 hover:text-white"
                      >
                        {t('useExistingButton')}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {hasExactDuplicate && (
                <p className="border-t border-amber-200/80 pt-2 font-semibold text-red-800">
                  {t('errorDuplicate')}
                </p>
              )}
            </div>
          )}

          {/* Category: Adoration | Louange | Chœurs */}
          <div>
            <span className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1.5">
              {t('categoryLabel')}
            </span>
            <div
              role="group"
              aria-label={t('categoryLabel')}
              className="grid grid-cols-3 rounded-sm border border-stone-300 bg-white divide-x divide-stone-300 overflow-hidden"
            >
              {(
                [
                  { value: 'adoration', label: t('categoryAdoration') },
                  { value: 'louange', label: t('categoryLouange') },
                  { value: 'choeurs', label: t('categoryChoeurs') },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={categoryTab === option.value}
                  onClick={() => handleSelectCategory(option.value)}
                  className={`cursor-pointer px-3 py-2 text-xs font-semibold tracking-wide transition ${
                    categoryTab === option.value
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-700 hover:bg-stone-50 hover:text-slate-950'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Language: FR | KR | EN */}
          <div>
            <span className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1.5">
              {t('languageLabel')} *
            </span>
            <div
              role="group"
              aria-label={t('languageLabel')}
              className="grid grid-cols-3 rounded-sm border border-stone-300 bg-white divide-x divide-stone-300 overflow-hidden"
            >
              {(['FR', 'KR', 'EN'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={language === lang}
                  onClick={() => setLanguage(lang)}
                  className={`cursor-pointer px-3 py-2 text-xs font-semibold tracking-wider uppercase transition ${
                    language === lang
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-700 hover:bg-stone-50 hover:text-slate-950'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Hymn Book & Number (hidden for Chœurs) + Optional Default Key */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {categoryTab !== 'choeurs' && (
              <>
                <div className="sm:col-span-6">
                  <label
                    htmlFor="quick-song-book"
                    className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1.5"
                  >
                    {t('hymnBookLabel')}
                  </label>
                  <select
                    id="quick-song-book"
                    value={hymnBook}
                    onChange={(event) => setHymnBook(event.target.value)}
                    className="w-full rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-xs text-slate-950 focus:border-slate-900 focus:outline-none"
                  >
                    {NUMBERED_HYMN_BOOKS.map((section) => (
                      <option key={section.value} value={section.value}>
                        {locale === 'en' ? section.shortLabelEn : section.shortLabelFr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="quick-song-number"
                    className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1.5"
                  >
                    {t('numberLabel')}
                  </label>
                  <input
                    id="quick-song-number"
                    type="text"
                    value={hymnNumber}
                    onChange={(event) => setHymnNumber(event.target.value)}
                    placeholder="Ex. 305"
                    className="w-full rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-xs text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div
              className={
                categoryTab === 'choeurs' ? 'sm:col-span-12' : 'sm:col-span-3'
              }
            >
              <label
                htmlFor="quick-song-key"
                className="flex items-center gap-1 text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1.5"
              >
                <Music2 className="h-3 w-3 text-slate-500" aria-hidden="true" />
                <span>{t('keyLabel')}</span>
              </label>
              <input
                id="quick-song-key"
                type="text"
                list="edpd-musical-keys"
                value={defaultKey}
                onChange={(event) => setDefaultKey(event.target.value)}
                placeholder="Ex. G"
                className="w-full rounded-sm border border-stone-300 bg-white px-2.5 py-2 text-xs text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Lyrics (Optional) */}
          <div>
            <label
              htmlFor="quick-song-lyrics"
              className="block text-[11px] font-medium tracking-[0.16em] text-slate-600 uppercase mb-1.5"
            >
              {t('lyricsLabel')}
            </label>
            <textarea
              id="quick-song-lyrics"
              rows={6}
              value={lyrics}
              onChange={(event) => setLyrics(event.target.value)}
              placeholder={t('lyricsPlaceholder')}
              className="w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-950 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
            >
              {errorMessage}
            </p>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-stone-200 pt-4">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="cursor-pointer rounded-sm border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-950 disabled:opacity-50"
            >
              {t('cancelButton')}
            </button>
            <button
              type="submit"
              disabled={isSaving || hasExactDuplicate}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-slate-950 bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isSaving ? t('savingButton') : t('submitButton')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

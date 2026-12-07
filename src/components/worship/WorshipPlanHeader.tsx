import { useTranslations } from 'next-intl';
import { Calendar, Mic, Music, Palette, Shirt, Users } from 'lucide-react';
import {
  formatDressCodeSummary,
  resolveDressCodeColors,
} from '@/lib/outfitColors';
import type { WorshipPlan } from '@/sanity/lib/types';

interface WorshipPlanHeaderProps {
  plan: WorshipPlan;
  formattedDate: string;
  isLatest: boolean;
  locale: 'fr' | 'en';
}

export function WorshipPlanHeader({
  plan,
  formattedDate,
  isLatest,
  locale,
}: WorshipPlanHeaderProps) {
  const t = useTranslations('worship');

  const displayTitle =
    plan.title?.trim() || `${t('defaultTitle')} — ${formattedDate}`;
  const choristers = (plan.choristers ?? []).filter(Boolean);
  const backup = (plan.backup ?? []).filter(Boolean);
  const hasKeys = Boolean(plan.adorationKey || plan.kompaKey);
  const isFreeChoice = Boolean(plan.dressCode?.isFreeChoice);
  const dressCodeColors = isFreeChoice
    ? []
    : resolveDressCodeColors(plan.dressCode?.colors, locale);
  const dressCodeSummary = isFreeChoice
    ? ''
    : formatDressCodeSummary(plan.dressCode?.colors, locale);
  const dressCodeNote = plan.dressCode?.variantNote?.trim();
  const hasDressCode = isFreeChoice || dressCodeColors.length > 0;

  return (
    <section className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-sm">
      <div className="bg-gradient-to-br from-[#0f2544] via-[#153159] to-[#1b3d6d] px-5 py-6 text-white sm:px-7 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-amber-200 backdrop-blur-xs">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{formattedDate}</span>
          </span>

          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${
              isLatest
                ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/35'
                : 'bg-white/10 text-slate-200 ring-1 ring-white/20'
            }`}
          >
            {isLatest ? t('latestBadge') : t('archiveBadge')}
          </span>
        </div>

        <p className="mt-4 text-xs font-semibold tracking-widest text-amber-300/90 uppercase">
          {t('pageEyebrow')}
        </p>
        <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {displayTitle}
        </h1>

        {hasKeys && (
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:max-w-md sm:gap-3">
            {plan.adorationKey && (
              <div className="flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-amber-300/30 bg-amber-400/15 px-3 py-2.5 backdrop-blur-xs sm:px-4 sm:py-3">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold tracking-wider text-amber-200 uppercase">
                    {t('adorationKey')}
                  </p>
                  <p className="mt-0.5 hidden truncate text-xs text-amber-100/80 sm:block">
                    {t('keysSection')}
                  </p>
                </div>
                <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-xl bg-amber-300 px-2 text-base font-extrabold text-[#0f2544] shadow-xs sm:h-11 sm:min-w-11 sm:px-2.5 sm:text-lg">
                  {plan.adorationKey}
                </span>
              </div>
            )}

            {plan.kompaKey && (
              <div className="flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-teal-300/30 bg-teal-400/15 px-3 py-2.5 backdrop-blur-xs sm:px-4 sm:py-3">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold tracking-wider text-teal-200 uppercase">
                    {t('kompaKey')}
                  </p>
                  <p className="mt-0.5 hidden truncate text-xs text-teal-100/80 sm:block">
                    {t('keysSection')}
                  </p>
                </div>
                <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-xl bg-teal-300 px-2 text-base font-extrabold text-[#0f2544] shadow-xs sm:h-11 sm:min-w-11 sm:px-2.5 sm:text-lg">
                  {plan.kompaKey}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="divide-y divide-stone-100 px-5 py-4 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
            <Mic className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <span>{t('leader')}</span>
          </div>
          <span className="max-w-full break-words rounded-full bg-[#0f2544]/8 px-3 py-1 text-sm font-bold text-[#0f2544]">
            {plan.leader}
          </span>
        </div>

        {choristers.length > 0 && (
          <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex shrink-0 items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase sm:pt-1">
              <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>{t('choristers')}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 sm:justify-end">
              {choristers.map((name, index) => (
                <span
                  key={`${name}-${index}`}
                  className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        )}

        {backup.length > 0 && (
          <div className="flex flex-col gap-2 py-3 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex shrink-0 items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase sm:pt-1">
              <Music className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>{t('backup')}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 sm:justify-end">
              {backup.map((name, index) => (
                <span
                  key={`${name}-${index}`}
                  className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        )}

        {hasDressCode && (
          <div className="flex flex-col gap-2 py-3 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex shrink-0 items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase sm:pt-1">
              <Shirt className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>{t('dressCode')}</span>
            </div>

            <div className="flex min-w-0 flex-col gap-1 sm:items-end sm:text-right">
              {isFreeChoice ? (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-stone-200 bg-stone-100 px-3 py-1 text-xs font-semibold text-slate-800">
                  <Palette
                    className="h-3.5 w-3.5 shrink-0 text-slate-600"
                    aria-hidden="true"
                  />
                  <span>{t('dressCodeFreeChoice')}</span>
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-2 sm:justify-end sm:gap-2.5">
                  {dressCodeColors.length > 0 && (
                    <div
                      className="flex shrink-0 items-center -space-x-1.5"
                      aria-hidden="true"
                    >
                      {dressCodeColors.map((color, index) => (
                        <span
                          key={`${color.label}-${color.hex}-${index}`}
                          title={color.label}
                          className="inline-block h-6 w-6 rounded-full border border-slate-300 shadow-2xs ring-2 ring-white"
                          style={{ backgroundColor: color.hex }}
                        />
                      ))}
                    </div>
                  )}

                  {dressCodeSummary && (
                    <span className="min-w-0 break-words text-sm font-semibold text-slate-900">
                      {dressCodeSummary}
                    </span>
                  )}
                </div>
              )}

              {dressCodeNote && (
                <p className="break-words text-xs leading-relaxed text-slate-600">
                  {dressCodeNote}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

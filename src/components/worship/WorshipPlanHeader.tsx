import { useTranslations } from 'next-intl';
import { Mic, Music, Shirt, Users } from 'lucide-react';
import type { AppLocale } from '@/i18n/routing';
import {
  formatDressCodeSummary,
  isVeryLightColor,
  resolveDressCodeColors,
  type PlanThemeColors,
} from '@/lib/outfitColors';
import type { WorshipPlan } from '@/sanity/lib/types';
import { ShareWorshipPlan } from './ShareWorshipPlan';

interface WorshipPlanHeaderProps {
  plan: WorshipPlan;
  formattedDate: string;
  isLatest: boolean;
  locale: AppLocale;
  theme: PlanThemeColors;
}

export function WorshipPlanHeader({
  plan,
  formattedDate,
  isLatest,
  locale,
  theme,
}: WorshipPlanHeaderProps) {
  const t = useTranslations('worship');

  const displayTitle =
    plan.title?.trim() || `${t('defaultTitle')} — ${formattedDate}`;
  const choristers = (plan.choristers ?? []).filter(Boolean);
  const backup = (plan.backup ?? []).filter(Boolean);
  const isFreeChoice = Boolean(plan.dressCode?.isFreeChoice);
  const outfitLocale: 'fr' | 'en' = locale === 'en' ? 'en' : 'fr';
  const dressCodeColors = isFreeChoice
    ? []
    : resolveDressCodeColors(plan.dressCode?.colors, outfitLocale);
  const dressCodeSummary = isFreeChoice
    ? ''
    : formatDressCodeSummary(plan.dressCode?.colors, outfitLocale);
  const dressCodeNote = plan.dressCode?.variantNote?.trim();
  const hasDressCode = isFreeChoice || dressCodeColors.length > 0;
  const hasKeys = Boolean(plan.adorationKey || plan.kompaKey);

  const shareDressCodeSummary = isFreeChoice
    ? [t('dressCodeFreeChoice'), dressCodeNote].filter(Boolean).join(' — ')
    : dressCodeSummary
      ? [dressCodeSummary, dressCodeNote].filter(Boolean).join(' — ')
      : null;

  const topAccentColor = isVeryLightColor(theme.primary)
    ? theme.accent
    : theme.primary;
  const leaderIconColor = theme.accent;
  const vocalTeamIconColor = theme.secondaryAccent;
  const dressIconColor = theme.accent;
  const keysIconColor = theme.secondaryAccent;

  return (
    <section
      className="rounded-sm border border-stone-200 bg-white"
      style={{ borderTopWidth: '3px', borderTopColor: topAccentColor }}
    >
      <div className="flex items-start justify-between gap-4 border-b border-stone-200 bg-[#FAF8F5] px-5 py-6 sm:px-8 sm:py-7">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium tracking-[0.2em] uppercase">
            <span
              className="inline-block h-px w-6 shrink-0"
              style={{ backgroundColor: topAccentColor }}
              aria-hidden="true"
            />
            <span style={{ color: theme.accent }}>{formattedDate}</span>
            {!isLatest && (
              <>
                <span className="text-stone-400" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-600">{t('archiveBadge')}</span>
              </>
            )}
          </div>

          <h1 className="mt-3 break-words font-serif text-2xl leading-tight font-medium tracking-tight text-slate-950 sm:text-3xl">
            {displayTitle}
          </h1>
        </div>

        <ShareWorshipPlan
          planTitle={displayTitle}
          formattedDate={formattedDate}
          leader={plan.leader}
          adorationKey={plan.adorationKey}
          kompaKey={plan.kompaKey}
          dressCodeSummary={shareDressCodeSummary}
          dateSlug={plan.slug || plan.date}
          locale={locale}
          contrast="dark"
        />
      </div>

      <dl className="divide-y divide-stone-200/80 px-5 py-1 text-sm sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
          <dt className="flex shrink-0 items-center gap-2.5 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
            <Mic
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: leaderIconColor }}
              aria-hidden="true"
            />
            <span>{t('leader')}</span>
          </dt>
          <dd className="min-w-0 break-words font-semibold text-slate-950">
            {plan.leader}
          </dd>
        </div>

        {choristers.length > 0 && (
          <div className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <dt className="flex shrink-0 items-center gap-2.5 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
              <Users
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: vocalTeamIconColor }}
                aria-hidden="true"
              />
              <span>{t('choristers')}</span>
            </dt>
            <dd className="min-w-0 break-words text-slate-700 sm:text-right">
              {choristers.join(', ')}
            </dd>
          </div>
        )}

        {backup.length > 0 && (
          <div className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <dt className="flex shrink-0 items-center gap-2.5 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
              <Users
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: vocalTeamIconColor }}
                aria-hidden="true"
              />
              <span>{t('backup')}</span>
            </dt>
            <dd className="min-w-0 break-words text-slate-700 sm:text-right">
              {backup.join(', ')}
            </dd>
          </div>
        )}

        {hasDressCode && (
          <div className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <dt className="flex shrink-0 items-center gap-2.5 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
              <Shirt
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: dressIconColor }}
                aria-hidden="true"
              />
              <span>{t('dressCode')}</span>
            </dt>

            <dd className="flex min-w-0 flex-col gap-0.5 sm:items-end sm:text-right">
              {isFreeChoice ? (
                <span className="text-sm font-medium text-slate-800">
                  {t('dressCodeFreeChoice')}
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                  {dressCodeColors.length > 0 && (
                    <span
                      className="flex shrink-0 items-center -space-x-1.5"
                      aria-hidden="true"
                    >
                      {dressCodeColors.map((color, index) => (
                        <span
                          key={`${color.label}-${color.hex}-${index}`}
                          title={color.label}
                          className="inline-block h-5 w-5 rounded-full border border-stone-300/70 shadow-xs ring-2 ring-[#FDFBF7]"
                          style={{ backgroundColor: color.hex }}
                        />
                      ))}
                    </span>
                  )}
                  {dressCodeSummary && (
                    <span className="min-w-0 break-words text-sm font-medium text-slate-800">
                      {dressCodeSummary}
                    </span>
                  )}
                </div>
              )}

              {dressCodeNote && (
                <p className="break-words text-xs text-slate-500 italic">
                  {dressCodeNote}
                </p>
              )}
            </dd>
          </div>
        )}

        {hasKeys && (
          <div className="flex flex-wrap items-center justify-between gap-2 py-3.5 text-sm">
            <dt className="flex shrink-0 items-center gap-2.5 text-[11px] font-medium tracking-[0.18em] text-slate-500 uppercase">
              <Music
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: keysIconColor }}
                aria-hidden="true"
              />
              <span>{t('keysSection')}</span>
            </dt>
            <dd className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600 sm:text-sm">
              {plan.adorationKey && (
                <span>
                  {t('adorationKey')}{' '}
                  <strong className="font-semibold text-slate-950">
                    {plan.adorationKey}
                  </strong>
                </span>
              )}
              {plan.adorationKey && plan.kompaKey && (
                <span aria-hidden="true" className="text-stone-300">
                  ·
                </span>
              )}
              {plan.kompaKey && (
                <span>
                  {t('kompaKey')}{' '}
                  <strong className="font-semibold text-slate-950">
                    {plan.kompaKey}
                  </strong>
                </span>
              )}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

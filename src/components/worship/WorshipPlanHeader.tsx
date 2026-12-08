import { useTranslations } from 'next-intl';
import { Mic, Music, Shirt, Users } from 'lucide-react';
import {
  formatDressCodeSummary,
  getContrastTextColor,
  hexToRgba,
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
  locale: 'fr' | 'en';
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
  const dressCodeColors = isFreeChoice
    ? []
    : resolveDressCodeColors(plan.dressCode?.colors, locale);
  const dressCodeSummary = isFreeChoice
    ? ''
    : formatDressCodeSummary(plan.dressCode?.colors, locale);
  const dressCodeNote = plan.dressCode?.variantNote?.trim();
  const hasDressCode = isFreeChoice || dressCodeColors.length > 0;
  const hasKeys = Boolean(plan.adorationKey || plan.kompaKey);

  const shareDressCodeSummary = isFreeChoice
    ? [t('dressCodeFreeChoice'), dressCodeNote].filter(Boolean).join(' — ')
    : dressCodeSummary
      ? [dressCodeSummary, dressCodeNote].filter(Boolean).join(' — ')
      : null;

  const primaryText = getContrastTextColor(theme.primary);
  const isLightHeader = primaryText === '#0F172A';
  const secondaryText = getContrastTextColor(theme.secondary);
  const useGradient =
    theme.primary !== theme.secondary &&
    primaryText === secondaryText &&
    !isVeryLightColor(theme.primary);

  const headerStyle: React.CSSProperties = isVeryLightColor(theme.primary)
    ? {
        backgroundColor:
          theme.primary.toUpperCase() === '#FFFFFF' ? '#F8FAFC' : theme.primary,
        color: '#0F172A',
        borderTop: `4px solid ${theme.accent}`,
      }
    : useGradient
      ? {
          backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
          color: primaryText,
        }
      : {
          backgroundColor: theme.primary,
          color: primaryText,
        };

  const leaderIconColor = theme.accent;
  const vocalTeamIconColor = theme.secondaryAccent;
  const dressIconColor = theme.accent;
  const keysIconColor = theme.secondaryAccent;

  return (
    <section
      className="overflow-hidden rounded-2xl border bg-white shadow-xs"
      style={{ borderColor: hexToRgba(theme.accent, 0.22) }}
    >
      <div
        className={`flex items-start justify-between gap-3 px-4 py-5 sm:px-6 ${
          isLightHeader ? 'border-b border-slate-200/80' : ''
        }`}
        style={headerStyle}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span
              className={
                isLightHeader
                  ? 'inline-flex items-center rounded-full bg-slate-900/8 px-2.5 py-0.5 text-slate-700'
                  : 'inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-white/95 backdrop-blur-xs'
              }
            >
              {formattedDate}
            </span>
            {!isLatest && (
              <span
                className={
                  isLightHeader
                    ? 'inline-flex items-center rounded-full border border-slate-300/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700'
                    : 'inline-flex items-center rounded-full border border-white/25 px-2 py-0.5 text-[11px] font-semibold text-white/90'
                }
              >
                {t('archiveBadge')}
              </span>
            )}
          </div>
          <h1 className="mt-2 break-words text-xl font-bold tracking-tight sm:text-2xl">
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
          contrast={isLightHeader ? 'dark' : 'light'}
        />
      </div>

      <dl className="divide-y divide-slate-100 px-4 py-1 text-sm sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
          <dt className="flex shrink-0 items-center gap-2.5 text-xs font-medium text-slate-600">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg"
              style={{
                backgroundColor: hexToRgba(leaderIconColor, 0.12),
                color: leaderIconColor,
              }}
            >
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span>{t('leader')}</span>
          </dt>
          <dd className="min-w-0 break-words font-semibold text-slate-900">
            {plan.leader}
          </dd>
        </div>

        {choristers.length > 0 && (
          <div className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <dt className="flex shrink-0 items-center gap-2.5 text-xs font-medium text-slate-600">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: hexToRgba(vocalTeamIconColor, 0.12),
                  color: vocalTeamIconColor,
                }}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>{t('choristers')}</span>
            </dt>
            <dd className="min-w-0 break-words text-slate-700 sm:text-right">
              {choristers.join(', ')}
            </dd>
          </div>
        )}

        {backup.length > 0 && (
          <div className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <dt className="flex shrink-0 items-center gap-2.5 text-xs font-medium text-slate-600">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: hexToRgba(vocalTeamIconColor, 0.12),
                  color: vocalTeamIconColor,
                }}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>{t('backup')}</span>
            </dt>
            <dd className="min-w-0 break-words text-slate-700 sm:text-right">
              {backup.join(', ')}
            </dd>
          </div>
        )}

        {(hasDressCode || hasKeys) && (
          <div className="space-y-3 py-3">
            {hasDressCode && (
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <dt className="flex shrink-0 items-center gap-2.5 text-xs font-medium text-slate-600">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: hexToRgba(dressIconColor, 0.12),
                      color: dressIconColor,
                    }}
                  >
                    <Shirt className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>{t('dressCode')}</span>
                </dt>

                <dd className="flex min-w-0 flex-col gap-0.5 sm:items-end sm:text-right">
                  {isFreeChoice ? (
                    <span className="text-sm font-medium text-slate-800">
                      {t('dressCodeFreeChoice')}
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {dressCodeColors.length > 0 && (
                        <span
                          className="flex shrink-0 items-center -space-x-1"
                          aria-hidden="true"
                        >
                          {dressCodeColors.map((color, index) => (
                            <span
                              key={`${color.label}-${color.hex}-${index}`}
                              title={color.label}
                              className="inline-block h-4 w-4 rounded-full border border-slate-300 ring-2 ring-white"
                              style={{ backgroundColor: color.hex }}
                            />
                          ))}
                        </span>
                      )}
                      {dressCodeSummary && (
                        <span className="min-w-0 break-words text-sm font-semibold text-slate-900">
                          {dressCodeSummary}
                        </span>
                      )}
                    </div>
                  )}

                  {dressCodeNote && (
                    <p className="break-words text-xs text-slate-500">
                      {dressCodeNote}
                    </p>
                  )}
                </dd>
              </div>
            )}

            {hasKeys && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <dt className="flex shrink-0 items-center gap-2.5 font-medium text-slate-600">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: hexToRgba(keysIconColor, 0.12),
                      color: keysIconColor,
                    }}
                  >
                    <Music className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>{t('keysSection')}</span>
                </dt>
                <dd className="flex flex-wrap items-center gap-x-2 text-slate-600">
                  {plan.adorationKey && (
                    <span>
                      {t('adorationKey')}{' '}
                      <strong className="font-semibold text-slate-900">
                        {plan.adorationKey}
                      </strong>
                    </span>
                  )}
                  {plan.adorationKey && plan.kompaKey && (
                    <span aria-hidden="true" className="text-slate-300">
                      •
                    </span>
                  )}
                  {plan.kompaKey && (
                    <span>
                      {t('kompaKey')}{' '}
                      <strong className="font-semibold text-slate-900">
                        {plan.kompaKey}
                      </strong>
                    </span>
                  )}
                </dd>
              </div>
            )}
          </div>
        )}
      </dl>
    </section>
  );
}

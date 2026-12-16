'use client';

import { type FormEvent, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import {
  Bell,
  CalendarCheck,
  CalendarRange,
  KeyRound,
  LogOut,
  Music,
  Radio,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { GovernancePanel } from '@/components/admin/GovernancePanel';
import {
  PushNotificationsPanel,
  QuickPushShortcutBar,
} from '@/components/admin/PushNotificationsPanel';
import { SpecialEventsEditor } from '@/components/admin/SpecialEventsEditor';
import { SundayProgramEditor } from '@/components/admin/SundayProgramEditor';
import { WorshipPlanEditor } from '@/components/admin/WorshipPlanEditor';
import { LiveControlPanel } from '@/components/direct/LiveControlPanel';
import { useRouter } from '@/i18n/navigation';
import type { AdminRole, PublicAdminSession } from '@/lib/adminAuth';
import type { LiveServiceResolvedState } from '@/lib/liveService';
import type { SiteSettingsLiveService } from '@/sanity/lib/types';

interface AdminDashboardProps {
  initialSession: PublicAdminSession | null;
  initialLiveService: SiteSettingsLiveService | null;
  initialResolved: LiveServiceResolvedState;
}

type AdminTabId =
  | 'live'
  | 'worship'
  | 'program'
  | 'events'
  | 'push'
  | 'governance';

interface AdminAuthApiResponse {
  ok?: boolean;
  error?: string;
  role?: AdminRole;
  label?: string;
  authMethod?: 'code' | 'google_sso';
}

function getAllowedTabs(role: AdminRole): AdminTabId[] {
  if (role === 'admin') {
    return ['live', 'worship', 'program', 'events', 'push', 'governance'];
  }
  if (role === 'worship_leader') {
    return ['live', 'worship'];
  }
  return ['live'];
}

export function AdminDashboard({
  initialSession,
  initialLiveService,
  initialResolved,
}: AdminDashboardProps) {
  const router = useRouter();
  const t = useTranslations('adminPage');

  const [session, setSession] = useState<PublicAdminSession | null>(
    initialSession,
  );
  const [selectedTab, setSelectedTab] = useState<AdminTabId>('live');
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!code.trim()) {
      setErrorMessage(t('errorEmpty'));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });

      const data = (await response.json()) as AdminAuthApiResponse;

      if (!response.ok || !data.ok || !data.role || !data.label) {
        setErrorMessage(
          data.error === 'invalid_code'
            ? t('errorInvalid')
            : t('errorGeneric'),
        );
        return;
      }

      setSession({
        label: data.label,
        role: data.role,
        authMethod: data.authMethod || 'code',
      });
      setSelectedTab('live');
      setCode('');
      router.refresh();
    } catch {
      setErrorMessage(t('errorGeneric'));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogout() {
    setErrorMessage(null);
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } finally {
      setSession(null);
      setSelectedTab('live');
      router.refresh();
    }
  }

  if (!session) {
    return (
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-sm border border-stone-200 bg-white p-7 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <Image
              src="/images/emblem.png"
              alt="EDPD"
              width={52}
              height={52}
              priority
              className="h-13 w-13 object-contain"
            />

            <p className="mt-5 text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
              {t('loginEyebrow')}
            </p>

            <h1 className="mt-2 font-serif text-2xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {t('loginTitle')}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {t('loginDescription')}
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="admin-access-code"
                className="block text-[11px] font-medium tracking-[0.18em] text-slate-600 uppercase"
              >
                {t('codeLabel')}
              </label>
              <div className="relative mt-2">
                <KeyRound
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="admin-access-code"
                  type="password"
                  autoComplete="off"
                  autoFocus
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={t('codePlaceholder')}
                  className="w-full rounded-sm border border-stone-300 bg-[#FAF8F5] py-3 pr-4 pl-10 text-base font-medium tracking-wider text-slate-950 transition placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#1E1B4B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="rounded-sm border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-brand-primary w-full cursor-pointer justify-center py-3 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? t('submitting') : t('loginSubmit')}
            </button>
          </form>

          <p className="mt-6 border-t border-stone-200 pt-5 text-center text-xs text-slate-500">
            {t('ssoHint')}
          </p>
        </div>
      </div>
    );
  }

  const allowedTabs = getAllowedTabs(session.role);
  const activeTab: AdminTabId = allowedTabs.includes(selectedTab)
    ? selectedTab
    : allowedTabs[0];

  const roleLabel =
    session.role === 'admin'
      ? t('roles.admin')
      : session.role === 'worship_leader'
        ? t('roles.worship_leader')
        : t('roles.live_operator');

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      {/* Editorial Session Header */}
      <header className="rounded-sm border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <p className="text-[11px] font-medium tracking-[0.22em] text-amber-700 uppercase">
                {t('consoleEyebrow')} · {roleLabel}
              </p>
            </div>

            <h1 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {session.label}
            </h1>

            <p className="mt-1.5 text-xs text-slate-500">
              {t('sessionScopeSummary')}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-sm border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-950"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('logout')}</span>
          </button>
        </div>

        {/* Role-Filtered Editorial Tabs */}
        <nav
          aria-label={t('tabsAriaLabel')}
          className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-stone-200 pt-4"
        >
          {allowedTabs.includes('live') && (
            <button
              type="button"
              onClick={() => setSelectedTab('live')}
              className={`inline-flex cursor-pointer items-center gap-2 border-b-2 pb-2 text-sm font-medium transition-colors ${
                activeTab === 'live'
                  ? 'border-[#1E1B4B] text-[#1E1B4B]'
                  : 'border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-900'
              }`}
            >
              <Radio className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('tabs.live')}</span>
            </button>
          )}

          {allowedTabs.includes('worship') && (
            <button
              type="button"
              onClick={() => setSelectedTab('worship')}
              className={`inline-flex cursor-pointer items-center gap-2 border-b-2 pb-2 text-sm font-medium transition-colors ${
                activeTab === 'worship'
                  ? 'border-[#1E1B4B] text-[#1E1B4B]'
                  : 'border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-900'
              }`}
            >
              <Music className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('tabs.worship')}</span>
            </button>
          )}

          {allowedTabs.includes('program') && (
            <button
              type="button"
              onClick={() => setSelectedTab('program')}
              className={`inline-flex cursor-pointer items-center gap-2 border-b-2 pb-2 text-sm font-medium transition-colors ${
                activeTab === 'program'
                  ? 'border-[#1E1B4B] text-[#1E1B4B]'
                  : 'border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-900'
              }`}
            >
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('tabs.program')}</span>
            </button>
          )}

          {allowedTabs.includes('events') && (
            <button
              type="button"
              onClick={() => setSelectedTab('events')}
              className={`inline-flex cursor-pointer items-center gap-2 border-b-2 pb-2 text-sm font-medium transition-colors ${
                activeTab === 'events'
                  ? 'border-[#1E1B4B] text-[#1E1B4B]'
                  : 'border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-900'
              }`}
            >
              <CalendarRange className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('tabs.events')}</span>
            </button>
          )}

          {allowedTabs.includes('push') && (
            <button
              type="button"
              onClick={() => setSelectedTab('push')}
              className={`inline-flex cursor-pointer items-center gap-2 border-b-2 pb-2 text-sm font-medium transition-colors ${
                activeTab === 'push'
                  ? 'border-[#1E1B4B] text-[#1E1B4B]'
                  : 'border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-900'
              }`}
            >
              <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('tabs.push')}</span>
            </button>
          )}

          {allowedTabs.includes('governance') && (
            <button
              type="button"
              onClick={() => setSelectedTab('governance')}
              className={`inline-flex cursor-pointer items-center gap-2 border-b-2 pb-2 text-sm font-medium transition-colors ${
                activeTab === 'governance'
                  ? 'border-[#1E1B4B] text-[#1E1B4B]'
                  : 'border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-900'
              }`}
            >
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('tabs.governance')}</span>
            </button>
          )}
        </nav>
      </header>

      {/* Tab 1: Live Service Control (live_operator | worship_leader | admin) */}
      {activeTab === 'live' && (
        <section aria-label={t('tabs.live')}>
          <QuickPushShortcutBar
            preset="live"
            onSessionExpired={() => setSession(null)}
          />
          <LiveControlPanel
            initialAuthenticated
            initialLiveService={initialLiveService}
            initialResolved={initialResolved}
            embedded
            onSessionExpired={() => setSession(null)}
          />
        </section>
      )}

      {/* Tab 2: Worship Plan & Songs Editor (worship_leader | admin) */}
      {activeTab === 'worship' && allowedTabs.includes('worship') && (
        <section aria-label={t('tabs.worship')}>
          <QuickPushShortcutBar
            preset="worship"
            onSessionExpired={() => setSession(null)}
          />
          <WorshipPlanEditor onSessionExpired={() => setSession(null)} />
        </section>
      )}

      {/* Tab 3: Sunday Program Editor (admin only) */}
      {activeTab === 'program' && allowedTabs.includes('program') && (
        <section aria-label={t('tabs.program')}>
          <SundayProgramEditor onSessionExpired={() => setSession(null)} />
        </section>
      )}

      {/* Tab 4: Special Events & Posters (admin only) */}
      {activeTab === 'events' && allowedTabs.includes('events') && (
        <section aria-label={t('tabs.events')}>
          <SpecialEventsEditor onSessionExpired={() => setSession(null)} />
        </section>
      )}

      {/* Tab 5: Mobile Push Notifications (admin only) */}
      {activeTab === 'push' && allowedTabs.includes('push') && (
        <section aria-label={t('tabs.push')}>
          <PushNotificationsPanel onSessionExpired={() => setSession(null)} />
        </section>
      )}

      {/* Tab 4: Governance & Received Submissions (admin only) */}
      {activeTab === 'governance' && allowedTabs.includes('governance') && (
        <section aria-label={t('tabs.governance')}>
          <GovernancePanel onSessionExpired={() => setSession(null)} />
        </section>
      )}
    </div>
  );
}

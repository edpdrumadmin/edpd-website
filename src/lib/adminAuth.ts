import { cookies } from 'next/headers';
import {
  ADMIN_SESSION_COOKIE_NAME,
  type AdminRole,
  timingSafeStringMatch,
  verifyAdminSessionToken,
  type AdminSession,
} from '@/lib/adminSessionToken';
import { normalizeLiveAdminCode } from '@/lib/liveService';

export * from '@/lib/adminSessionToken';

export async function getAdminSessionFromCookies(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(rawToken);
}

export async function authenticateStaffAccessCode(
  rawCode: string,
): Promise<{ label: string; role: AdminRole } | null> {
  const normalizedInput = normalizeLiveAdminCode(rawCode);
  if (!normalizedInput) {
    return null;
  }

  const roleEnvEntries: Array<{
    envValue: string | undefined;
    role: AdminRole;
    label: string;
  }> = [
    {
      envValue: process.env.ADMIN_ACCESS_CODE,
      role: 'admin',
      label: 'Pasteurs / Secrétariat',
    },
    {
      envValue: process.env.WORSHIP_LEADER_ACCESS_CODE,
      role: 'worship_leader',
      label: 'Directeur de louange',
    },
    {
      envValue: process.env.LIVE_OPERATOR_ACCESS_CODE,
      role: 'live_operator',
      label: 'Équipe technique',
    },
  ];

  for (const entry of roleEnvEntries) {
    const configuredCode = entry.envValue?.trim();
    if (!configuredCode) {
      continue;
    }

    if (
      timingSafeStringMatch(
        normalizedInput,
        normalizeLiveAdminCode(configuredCode),
      )
    ) {
      return {
        label: entry.label,
        role: entry.role,
      };
    }
  }

  return null;
}

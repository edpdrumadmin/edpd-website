import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { defineQuery } from 'next-sanity';
import {
  DEFAULT_LIVE_ADMIN_CODE,
  normalizeLiveAdminCode,
} from '@/lib/liveService';
import { isSanityConfigured } from '@/sanity/env';
import { client } from '@/sanity/lib/client';

export type AdminRole = 'live_operator' | 'worship_leader' | 'admin';
export type AdminAuthMethod = 'code' | 'google_sso';

export interface AdminSession {
  label: string;
  role: AdminRole;
  authMethod: AdminAuthMethod;
  email?: string;
  iat: number;
  exp: number;
}

export interface PublicAdminSession {
  label: string;
  role: AdminRole;
  authMethod: AdminAuthMethod;
  email?: string;
}

interface RawStaffAccessCode {
  label?: string | null;
  code?: string | null;
  role?: string | null;
}

interface AdminCodesQueryResult {
  liveAdminCode?: string | null;
  staffAccessCodes?: RawStaffAccessCode[] | null;
}

export const ADMIN_SESSION_COOKIE_NAME = 'edpd_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 days

const ADMIN_ACCESS_CODES_QUERY = defineQuery(`
  *[_type == "siteSettings"][0] {
    liveAdminCode,
    staffAccessCodes[] {
      label,
      code,
      role
    }
  }
`);

export function isValidAdminRole(value: unknown): value is AdminRole {
  return (
    value === 'live_operator' ||
    value === 'worship_leader' ||
    value === 'admin'
  );
}

export function canAccessLiveControl(role: AdminRole): boolean {
  return (
    role === 'live_operator' || role === 'worship_leader' || role === 'admin'
  );
}

export function canAccessWorshipAdmin(role: AdminRole): boolean {
  return role === 'worship_leader' || role === 'admin';
}

export function canAccessProgramAdmin(role: AdminRole): boolean {
  return role === 'admin';
}

function getSigningKey(): Buffer {
  const secret =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.SANITY_API_WRITE_TOKEN?.trim() ||
    process.env.LIVE_ADMIN_CODE?.trim() ||
    'edpd-admin-session-local-secret';
  return createHash('sha256').update(secret, 'utf8').digest();
}

function hashForTimingSafeCompare(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

function timingSafeStringMatch(a: string, b: string): boolean {
  return timingSafeEqual(
    hashForTimingSafeCompare(a),
    hashForTimingSafeCompare(b),
  );
}

export function signAdminSession(input: {
  label: string;
  role: AdminRole;
  authMethod: AdminAuthMethod;
  email?: string;
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: AdminSession = {
    label: input.label,
    role: input.role,
    authMethod: input.authMethod,
    ...(input.email ? { email: input.email } : {}),
    iat: nowSec,
    exp: nowSec + ADMIN_SESSION_MAX_AGE_SECONDS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const signature = createHmac('sha256', getSigningKey())
    .update(encodedPayload, 'utf8')
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

export function verifyAdminSessionToken(
  token: string | null | undefined,
): AdminSession | null {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const dotIndex = token.indexOf('.');
  if (dotIndex <= 0 || dotIndex === token.length - 1) {
    return null;
  }

  const encodedPayload = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);

  const expectedSig = createHmac('sha256', getSigningKey())
    .update(encodedPayload, 'utf8')
    .digest('base64url');

  if (!timingSafeStringMatch(providedSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as Partial<AdminSession>;

    if (
      typeof parsed.label !== 'string' ||
      !parsed.label.trim() ||
      !isValidAdminRole(parsed.role) ||
      (parsed.authMethod !== 'code' && parsed.authMethod !== 'google_sso') ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.iat !== 'number'
    ) {
      return null;
    }

    if (Math.floor(Date.now() / 1000) >= parsed.exp) {
      return null;
    }

    return {
      label: parsed.label,
      role: parsed.role,
      authMethod: parsed.authMethod,
      ...(typeof parsed.email === 'string' && parsed.email
        ? { email: parsed.email }
        : {}),
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export async function getAdminSessionFromCookies(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(rawToken);
}

export function toPublicAdminSession(
  session: AdminSession | null,
): PublicAdminSession | null {
  if (!session) return null;
  return {
    label: session.label,
    role: session.role,
    authMethod: session.authMethod,
    ...(session.email ? { email: session.email } : {}),
  };
}

export async function authenticateStaffAccessCode(
  rawCode: string,
): Promise<{ label: string; role: AdminRole } | null> {
  const normalizedInput = normalizeLiveAdminCode(rawCode);
  if (!normalizedInput) {
    return null;
  }

  const fallbackLiveAdminCode = normalizeLiveAdminCode(
    process.env.LIVE_ADMIN_CODE || DEFAULT_LIVE_ADMIN_CODE,
  );

  let data: AdminCodesQueryResult | null = null;
  if (isSanityConfigured) {
    try {
      data = await client
        .withConfig({ useCdn: false })
        .fetch<AdminCodesQueryResult | null>(ADMIN_ACCESS_CODES_QUERY);
    } catch (error) {
      console.error('Failed to fetch staffAccessCodes from Sanity:', error);
    }
  }

  // 1. Check staffAccessCodes[] configured in Sanity Studio
  const staffCodes = data?.staffAccessCodes ?? [];
  for (const entry of staffCodes) {
    const entryCode = entry?.code?.trim();
    if (!entryCode || !isValidAdminRole(entry?.role)) {
      continue;
    }

    if (timingSafeStringMatch(normalizedInput, normalizeLiveAdminCode(entryCode))) {
      return {
        label: entry.label?.trim() || 'Équipe EDPD',
        role: entry.role,
      };
    }
  }

  // 2. Fallback compatibility with siteSettings.liveAdminCode (treated as 'admin')
  const configuredLiveAdminCode = data?.liveAdminCode?.trim()
    ? normalizeLiveAdminCode(data.liveAdminCode)
    : fallbackLiveAdminCode;

  if (timingSafeStringMatch(normalizedInput, configuredLiveAdminCode)) {
    return {
      label: 'Administration EDPD',
      role: 'admin',
    };
  }

  return null;
}

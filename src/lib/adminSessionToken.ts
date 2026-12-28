import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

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

export const ADMIN_SESSION_COOKIE_NAME = 'edpd_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 days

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
    process.env.ADMIN_ACCESS_CODE?.trim() ||
    'edpd-admin-session-local-secret';
  return createHash('sha256').update(secret, 'utf8').digest();
}

function hashForTimingSafeCompare(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export function timingSafeStringMatch(a: string, b: string): boolean {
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

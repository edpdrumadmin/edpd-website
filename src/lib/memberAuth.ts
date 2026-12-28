export const MEMBER_ACCESS_COOKIE_NAME = 'edpd_member_auth';
export const MEMBER_ACCESS_COOKIE_VALUE = 'verified';
export const MEMBER_ACCESS_MAX_AGE_SECONDS = 60 * 60 * 24 * 60; // 60 days

export function normalizeAccessCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function sanitizeRedirectPath(
  rawRedirect: string | null | undefined,
  defaultPath = '/programme',
): string {
  const value = rawRedirect?.trim();
  if (!value) {
    return defaultPath;
  }

  // Only allow safe internal relative paths (prevent open redirects)
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return defaultPath;
  }

  return value;
}

export function getConfiguredMemberAccessCode(): string | null {
  const raw = process.env.MEMBER_ACCESS_CODE?.trim();
  return raw ? normalizeAccessCode(raw) : null;
}

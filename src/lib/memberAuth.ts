import { defineQuery } from 'next-sanity';
import { isSanityConfigured } from '@/sanity/env';
import { client } from '@/sanity/lib/client';

export const MEMBER_ACCESS_COOKIE_NAME = 'edpd_member_access';
export const MEMBER_ACCESS_COOKIE_VALUE = 'verified';
export const MEMBER_ACCESS_MAX_AGE_SECONDS = 60 * 60 * 24 * 60; // 60 days

const DEFAULT_FALLBACK_CODE = 'EDPD2026';

const MEMBER_ACCESS_CODE_QUERY = defineQuery(`
  *[_type == "siteSettings"][0].memberAccessCode
`);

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

export async function getConfiguredMemberAccessCode(): Promise<string> {
  const fallback = normalizeAccessCode(
    process.env.MEMBER_ACCESS_CODE || DEFAULT_FALLBACK_CODE,
  );

  if (!isSanityConfigured) {
    return fallback;
  }

  try {
    const freshClient = client.withConfig({ useCdn: false });
    const sanityCode = await freshClient.fetch<string | null>(
      MEMBER_ACCESS_CODE_QUERY,
    );
    const cleaned = sanityCode?.trim();
    return cleaned ? normalizeAccessCode(cleaned) : fallback;
  } catch (error) {
    console.error('Failed to fetch memberAccessCode from Sanity:', error);
    return fallback;
  }
}

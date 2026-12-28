import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';
import {
  ADMIN_SESSION_COOKIE_NAME,
  verifyAdminSessionToken,
} from '@/lib/adminSessionToken';
import {
  MEMBER_ACCESS_COOKIE_NAME,
  MEMBER_ACCESS_COOKIE_VALUE,
} from '@/lib/memberAuth';

export const MEMBER_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 days

export interface MemberTokenPayload {
  scope: 'member';
  iat: number;
  exp: number;
}

function getMemberTokenSigningKey(): Buffer | null {
  const secret =
    process.env.MEMBER_TOKEN_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.SANITY_API_WRITE_TOKEN?.trim();

  if (!secret) {
    return null;
  }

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

/**
 * Signs an HMAC-SHA256 member bearer token (`base64url(payload).base64url(signature)`).
 */
export function signMemberToken(): string {
  const key = getMemberTokenSigningKey();
  if (!key) {
    throw new Error('MEMBER_TOKEN_SECRET is not configured');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const payload: MemberTokenPayload = {
    scope: 'member',
    iat: nowSec,
    exp: nowSec + MEMBER_TOKEN_MAX_AGE_SECONDS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const signature = createHmac('sha256', key)
    .update(encodedPayload, 'utf8')
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

/**
 * Verifies an HMAC-SHA256 member bearer token using constant-time comparison.
 */
export function verifyMemberToken(
  token: string | null | undefined,
): MemberTokenPayload | null {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const key = getMemberTokenSigningKey();
  if (!key) {
    return null;
  }

  const dotIndex = token.indexOf('.');
  if (dotIndex <= 0 || dotIndex === token.length - 1) {
    return null;
  }

  const encodedPayload = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);

  const expectedSig = createHmac('sha256', key)
    .update(encodedPayload, 'utf8')
    .digest('base64url');

  if (!timingSafeStringMatch(providedSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as Partial<MemberTokenPayload>;

    if (
      parsed.scope !== 'member' ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    if (Math.floor(Date.now() / 1000) >= parsed.exp) {
      return null;
    }

    return {
      scope: 'member',
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function readCookieFromRequest(
  request: Request | NextRequest,
  cookieName: string,
): string | null {
  if ('cookies' in request && typeof request.cookies?.get === 'function') {
    return request.cookies.get(cookieName)?.value ?? null;
  }

  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) {
    return null;
  }

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const name = part.slice(0, eqIndex).trim();
    if (name === cookieName) {
      const rawValue = part.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }

  return null;
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader) {
    return null;
  }

  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match?.[1]?.trim() || null;
}

/**
 * Validates member access via either:
 * - the `edpd_member_auth` cookie, or
 * - a signed `Authorization: Bearer <token>` header.
 */
export function hasValidMemberAccess(request: Request | NextRequest): boolean {
  const memberCookie = readCookieFromRequest(
    request,
    MEMBER_ACCESS_COOKIE_NAME,
  );
  if (memberCookie === MEMBER_ACCESS_COOKIE_VALUE) {
    return true;
  }

  const bearerToken = extractBearerToken(request);
  if (bearerToken && verifyMemberToken(bearerToken)) {
    return true;
  }

  return false;
}

/**
 * Validates access via member credentials (cookie or Bearer token) or a valid `/admin` session cookie.
 */
export function hasValidMemberOrAdminRequest(
  request: Request | NextRequest,
): boolean {
  if (hasValidMemberAccess(request)) {
    return true;
  }

  const adminToken = readCookieFromRequest(request, ADMIN_SESSION_COOKIE_NAME);
  return Boolean(verifyAdminSessionToken(adminToken));
}

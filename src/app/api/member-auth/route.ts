import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getConfiguredMemberAccessCode,
  MEMBER_ACCESS_COOKIE_NAME,
  MEMBER_ACCESS_COOKIE_VALUE,
  MEMBER_ACCESS_MAX_AGE_SECONDS,
  normalizeAccessCode,
} from '@/lib/memberAuth';
import {
  MEMBER_TOKEN_MAX_AGE_SECONDS,
  signMemberToken,
} from '@/lib/memberToken';

function hashForTimingSafeCompare(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

function isMobileClientRequest(
  request: Request,
  body?: { mobile?: unknown; client?: unknown },
): boolean {
  const clientHeader = (
    request.headers.get('x-edpd-client') ||
    request.headers.get('x-client-platform') ||
    ''
  )
    .trim()
    .toLowerCase();

  if (
    clientHeader === 'mobile' ||
    clientHeader === 'ios' ||
    clientHeader === 'android' ||
    clientHeader === 'edpd-mobile'
  ) {
    return true;
  }

  if (
    body?.mobile === true ||
    (typeof body?.client === 'string' &&
      body.client.trim().toLowerCase() === 'mobile')
  ) {
    return true;
  }

  try {
    const url = new URL(request.url);
    const mobileParam = (
      url.searchParams.get('mobile') ||
      url.searchParams.get('client') ||
      ''
    )
      .trim()
      .toLowerCase();
    return (
      mobileParam === '1' ||
      mobileParam === 'true' ||
      mobileParam === 'mobile'
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let submittedCode = '';
  let parsedBody: { code?: unknown; mobile?: unknown; client?: unknown } = {};

  try {
    parsedBody = (await request.json()) as {
      code?: unknown;
      mobile?: unknown;
      client?: unknown;
    };
    if (typeof parsedBody?.code === 'string') {
      submittedCode = parsedBody.code;
    }
  } catch {
    const headerCode = request.headers.get('x-member-code');
    if (headerCode) {
      submittedCode = headerCode;
    } else {
      return NextResponse.json(
        { ok: false, error: 'invalid_request' },
        { status: 400 },
      );
    }
  }

  if (!submittedCode) {
    const headerCode = request.headers.get('x-member-code');
    if (headerCode) {
      submittedCode = headerCode;
    }
  }

  const normalizedInput = normalizeAccessCode(submittedCode);
  if (!normalizedInput) {
    return NextResponse.json(
      { ok: false, error: 'empty_code' },
      { status: 400 },
    );
  }

  const expectedCode = getConfiguredMemberAccessCode();
  if (!expectedCode) {
    return NextResponse.json(
      { ok: false, error: 'member_auth_unconfigured' },
      { status: 503 },
    );
  }

  const isMatch = timingSafeEqual(
    hashForTimingSafeCompare(normalizedInput),
    hashForTimingSafeCompare(expectedCode),
  );

  if (!isMatch) {
    return NextResponse.json(
      { ok: false, error: 'invalid_code' },
      { status: 401 },
    );
  }

  let token: string;
  try {
    token = signMemberToken();
  } catch (error) {
    console.error('[api/member-auth] Token signing error:', error);
    return NextResponse.json(
      { ok: false, error: 'member_token_unconfigured' },
      { status: 503 },
    );
  }

  const isMobile = isMobileClientRequest(request, parsedBody);
  const response = NextResponse.json(
    {
      ok: true,
      authenticated: true,
      token,
      expiresIn: MEMBER_TOKEN_MAX_AGE_SECONDS,
      ...(isMobile ? { client: 'mobile' } : {}),
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );

  response.cookies.set({
    name: MEMBER_ACCESS_COOKIE_NAME,
    value: MEMBER_ACCESS_COOKIE_VALUE,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MEMBER_ACCESS_MAX_AGE_SECONDS,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: MEMBER_ACCESS_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });

  return response;
}

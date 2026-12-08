import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getConfiguredMemberAccessCode,
  MEMBER_ACCESS_COOKIE_NAME,
  MEMBER_ACCESS_COOKIE_VALUE,
  MEMBER_ACCESS_MAX_AGE_SECONDS,
  normalizeAccessCode,
} from '@/lib/memberAuth';

function hashForTimingSafeCompare(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export async function POST(request: Request) {
  let submittedCode = '';

  try {
    const body = (await request.json()) as { code?: unknown };
    if (typeof body?.code === 'string') {
      submittedCode = body.code;
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_request' },
      { status: 400 },
    );
  }

  const normalizedInput = normalizeAccessCode(submittedCode);
  if (!normalizedInput) {
    return NextResponse.json(
      { ok: false, error: 'empty_code' },
      { status: 400 },
    );
  }

  const expectedCode = await getConfiguredMemberAccessCode();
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

  const response = NextResponse.json({ ok: true });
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

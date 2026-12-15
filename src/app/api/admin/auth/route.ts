import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  authenticateStaffAccessCode,
  getAdminSessionFromCookies,
  signAdminSession,
  toPublicAdminSession,
} from '@/lib/adminAuth';
import { LIVE_ADMIN_COOKIE_NAME } from '@/lib/liveService';

export async function GET() {
  const session = await getAdminSessionFromCookies();
  return NextResponse.json({
    ok: true,
    authenticated: Boolean(session),
    session: toPublicAdminSession(session),
  });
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

  if (!submittedCode.trim()) {
    return NextResponse.json(
      { ok: false, error: 'empty_code' },
      { status: 400 },
    );
  }

  const matched = await authenticateStaffAccessCode(submittedCode);
  if (!matched) {
    return NextResponse.json(
      { ok: false, error: 'invalid_code' },
      { status: 401 },
    );
  }

  const signedToken = signAdminSession({
    label: matched.label,
    role: matched.role,
    authMethod: 'code',
  });

  const response = NextResponse.json({
    ok: true,
    role: matched.role,
    label: matched.label,
    authMethod: 'code' as const,
  });

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE_NAME,
    value: signedToken,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });

  response.cookies.set({
    name: LIVE_ADMIN_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });

  return response;
}

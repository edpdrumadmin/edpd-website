import 'server-only';
import { cookies } from 'next/headers';
import {
  ADMIN_SESSION_COOKIE_NAME,
  verifyAdminSessionToken,
} from '@/lib/adminSessionToken';
import {
  MEMBER_ACCESS_COOKIE_NAME,
  MEMBER_ACCESS_COOKIE_VALUE,
} from '@/lib/memberAuth';

export async function hasValidMemberOrAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const memberCookie = cookieStore.get(MEMBER_ACCESS_COOKIE_NAME)?.value;
  if (memberCookie === MEMBER_ACCESS_COOKIE_VALUE) {
    return true;
  }

  const adminToken = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return Boolean(verifyAdminSessionToken(adminToken));
}

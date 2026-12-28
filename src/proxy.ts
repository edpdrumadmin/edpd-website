import { NextResponse, type NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import {
  ADMIN_SESSION_COOKIE_NAME,
  verifyAdminSessionToken,
} from './lib/adminSessionToken';
import {
  MEMBER_ACCESS_COOKIE_NAME,
  MEMBER_ACCESS_COOKIE_VALUE,
} from './lib/memberAuth';
import { routing } from './i18n/routing';

const handleI18nRouting = createMiddleware(routing);

const LOCALE_PREFIX_REGEX = /^\/(fr-CA|en-CA|fr|en)(?=\/|$)/i;

function parseRouteInfo(pathname: string) {
  const match = pathname.match(LOCALE_PREFIX_REGEX);
  const rawLocale = match?.[1]?.toLowerCase() ?? null;
  const isEnglish = rawLocale === 'en' || rawLocale === 'en-ca';
  const strippedPath = match
    ? pathname.slice(match[0].length) || '/'
    : pathname;

  const isProtected =
    strippedPath === '/plan-adoration' ||
    strippedPath.startsWith('/plan-adoration/') ||
    strippedPath === '/programme' ||
    strippedPath.startsWith('/programme/') ||
    strippedPath === '/recueil' ||
    strippedPath.startsWith('/recueil/') ||
    strippedPath === '/culte/recueil' ||
    strippedPath.startsWith('/culte/recueil/');

  const isUnlockPage =
    strippedPath === '/acces-membre' ||
    strippedPath.startsWith('/acces-membre/');

  // Public congregation songs page: open without member code, but noindex for lyrics copyright
  const isPublicNoIndexPage =
    strippedPath === '/chants' || strippedPath.startsWith('/chants/');

  const canonicalTargetPath = isEnglish ? `/en${strippedPath}` : strippedPath;

  return {
    isEnglish,
    isProtected,
    isNoIndex: isProtected || isUnlockPage || isPublicNoIndexPage,
    canonicalTargetPath,
  };
}

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const { isEnglish, isProtected, isNoIndex, canonicalTargetPath } =
    parseRouteInfo(pathname);

  if (isProtected) {
    const memberCookieValue = request.cookies.get(
      MEMBER_ACCESS_COOKIE_NAME,
    )?.value;
    const adminTokenValue = request.cookies.get(
      ADMIN_SESSION_COOKIE_NAME,
    )?.value;
    const hasValidAccess =
      memberCookieValue === MEMBER_ACCESS_COOKIE_VALUE ||
      Boolean(verifyAdminSessionToken(adminTokenValue));

    if (!hasValidAccess) {
      const unlockPath = isEnglish ? '/en/acces-membre' : '/acces-membre';
      const redirectUrl = new URL(unlockPath, request.url);
      redirectUrl.searchParams.set(
        'redirect',
        `${canonicalTargetPath}${search}`,
      );

      const redirectResponse = NextResponse.redirect(redirectUrl);
      redirectResponse.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return redirectResponse;
    }
  }

  const response = handleI18nRouting(request);

  if (isNoIndex) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return response;
}

export const config = {
  // Exclude Sanity Studio (/studio), API routes (/api), Next.js internals, and static files
  matcher: ['/((?!api|studio|_next|_vercel|.*\\..*).*)'],
};

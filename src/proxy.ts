import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Exclude Sanity Studio (/studio), API routes (/api), Next.js internals, and static files
  matcher: ['/((?!api|studio|_next|_vercel|.*\\..*).*)'],
};

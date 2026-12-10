import { NextRequest, NextResponse } from 'next/server';
import { isLocale } from '@/lib/i18n';

const COOKIE = 'eb_locale';

function pickLocale(req: NextRequest): string {
  const cookie = req.cookies.get(COOKIE)?.value;
  if (cookie && isLocale(cookie)) return cookie;
  const accept = req.headers.get('accept-language') || '';
  for (const part of accept.split(',')) {
    const tag = part.split(';')[0].trim().toLowerCase();
    const base = tag.split('-')[0];
    if (isLocale(base)) return base;
  }
  return 'en';
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Skip API, admin, account, and static files.
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/account') ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/llms.txt' ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Does the path already start with a locale?
  const segs = pathname.split('/').filter(Boolean);
  if (segs[0] && isLocale(segs[0])) {
    const res = NextResponse.next();
    res.cookies.set(COOKIE, segs[0], { path: '/', maxAge: 60 * 60 * 24 * 365 });
    return res;
  }

  // Otherwise redirect to the visitor's preferred locale prefix.
  const locale = pickLocale(req);
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.png).*)'],
};

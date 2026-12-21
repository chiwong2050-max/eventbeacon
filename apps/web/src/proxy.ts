import { NextRequest, NextResponse } from 'next/server';
import { isLocale } from '@/lib/i18n';

const COOKIE = 'eb_locale';

// Next 16 renamed `middleware` to `proxy`. This runs before routing.
//
// Unprefixed URLs are the canonical English URLs (/, /events, /faq ...): we
// never redirect them, we just tag the request with `x-eb-locale: en`.
//
// /<locale>/... URLs are rewritten to the unprefixed route by the `rewrites()`
// rules in next.config.js, and tagged with `x-eb-locale: <locale>`. We never
// call NextResponse.rewrite() here: behind nginx req.nextUrl points at the
// internal host and a rewrite would proxy to https://localhost.
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const segs = pathname.split('/').filter(Boolean);
  const hasLocale = segs.length > 0 && isLocale(segs[0]);
  const locale = hasLocale ? segs[0] : 'en';
  const rest = hasLocale ? `/${segs.slice(1).join('/')}` : pathname;

  const headers = new Headers(req.headers);
  headers.set('x-eb-locale', locale);
  headers.set('x-eb-path', rest === '' ? '/' : rest);

  const res = NextResponse.next({ request: { headers } });
  if (hasLocale) {
    res.cookies.set(COOKIE, locale, { path: '/', maxAge: 60 * 60 * 24 * 365 });
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.png|apple-touch-icon.png|api/).*)'],
};

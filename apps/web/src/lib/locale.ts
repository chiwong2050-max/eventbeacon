import { headers } from 'next/headers';
import { isLocale, type Locale } from '@/lib/i18n';

// Server-only helpers. proxy.ts sets `x-eb-locale` (the active language) and
// `x-eb-path` (the requested path with any locale prefix removed) on the
// request, so server components can render locale-aware output.
export async function getLocaleInfo(): Promise<{ locale: Locale; path: string }> {
  const h = await headers();
  const raw = h.get('x-eb-locale') || '';
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const path = h.get('x-eb-path') || '/';
  return { locale, path };
}

export async function getLocale(): Promise<Locale> {
  return (await getLocaleInfo()).locale;
}

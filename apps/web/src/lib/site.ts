// Single source of truth for the site's canonical URL.
// Change SITE_URL here when self-hosting (e.g. https://localeventfinder.community).
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://localeventfinder.community';

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

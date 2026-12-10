import type { MetadataRoute } from 'next';
import sql from '@/app/api/utils/sql';
import { SITE_URL } from '@/lib/site';
import { CATEGORIES, CATEGORY_SLUGS } from '@/lib/events';
import { LOCALES, localePath } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

type Row = { suburb: string; state_region: string; country: string };

// hreflang alternates pointing at the same page in every language.
function languagesFor(path: string): Record<string, string> {
  const langs: Record<string, string> = {};
  for (const l of LOCALES) langs[l] = `${SITE_URL}${localePath(l, path)}`;
  langs['x-default'] = `${SITE_URL}${path === '/' ? '/' : path}`;
  return langs;
}

function localize(
  path: string,
  changeFrequency: 'weekly' | 'daily',
  priority: number
): MetadataRoute.Sitemap {
  const langs = languagesFor(path);
  const base: MetadataRoute.Sitemap[number] = {
    url: `${SITE_URL}${path === '/' ? '/' : path}`,
    changeFrequency,
    priority,
    alternates: { languages: langs },
  };
  const localized = LOCALES.filter((l) => l !== 'en').map((l) => ({
    url: `${SITE_URL}${localePath(l, path)}`,
    changeFrequency,
    priority: Math.max(0.5, priority - 0.1),
    alternates: { languages: langs },
  }));
  return [base, ...localized];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;
  const staticPages: MetadataRoute.Sitemap = [
    '/',
    '/events',
    '/calendar',
    '/submit',
    '/host-a-local-event',
    '/about',
    '/faq',
    '/contact',
    '/privacy',
    '/terms',
  ].flatMap((p) => localize(p, 'weekly', p === '/' ? 1 : 0.7));

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.flatMap((c) =>
    localize(`/events/${CATEGORY_SLUGS[c]}`, 'daily', 0.8)
  );

  try {
    const places = (await sql(
      `SELECT suburb, state_region, country FROM places ORDER BY country, state_region, suburb`
    )) as Row[];
    const areaPages: MetadataRoute.Sitemap = places.map((p) => ({
      url: `${base}/events-in/${encodeURIComponent(p.country.toLowerCase().replace(/\s+/g, '-'))}/${encodeURIComponent(
        (p.state_region || '').toLowerCase().replace(/\s+/g, '-')
      )}/${encodeURIComponent(p.suburb.toLowerCase().replace(/\s+/g, '-'))}`,
      changeFrequency: 'daily' as const,
      priority: 0.6,
    }));
    return [...staticPages, ...categoryPages, ...areaPages];
  } catch {
    return [...staticPages, ...categoryPages];
  }
}

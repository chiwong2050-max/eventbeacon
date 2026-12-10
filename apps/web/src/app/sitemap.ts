import type { MetadataRoute } from 'next';
import sql from '@/app/api/utils/sql';
import { SITE_URL } from '@/lib/site';
import { CATEGORIES, CATEGORY_SLUGS } from '@/lib/events';

export const dynamic = 'force-dynamic';

type Row = { suburb: string; state_region: string; country: string };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;
  const staticPages: MetadataRoute.Sitemap = [
    '',
    '/events',
    '/calendar',
    '/submit',
    '/host-a-local-event',
    '/about',
    '/faq',
    '/contact',
    '/privacy',
    '/terms',
  ].map((p) => ({ url: `${base}${p}`, changeFrequency: 'weekly', priority: p === '' ? 1 : 0.7 }));

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.map((c) => ({
    url: `${base}/events/${CATEGORY_SLUGS[c]}`,
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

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

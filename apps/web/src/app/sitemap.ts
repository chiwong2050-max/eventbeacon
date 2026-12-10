import type { MetadataRoute } from 'next';
import sql from '@/app/api/utils/sql';
import { SITE_URL } from '@/lib/site';
import { CATEGORIES, CATEGORY_SLUGS, areaPath } from '@/lib/events';
import { LOCALES, localePath } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

type Row = { suburb: string; state_region: string | null; country: string };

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
  priority: number,
  lastModified?: Date
): MetadataRoute.Sitemap {
  const langs = languagesFor(path);
  const base: MetadataRoute.Sitemap[number] = {
    url: `${SITE_URL}${path === '/' ? '/' : path}`,
    changeFrequency,
    priority,
    ...(lastModified ? { lastModified } : {}),
    alternates: { languages: langs },
  };
  const localized = LOCALES.filter((l) => l !== 'en').map((l) => ({
    url: `${SITE_URL}${localePath(l, path)}`,
    changeFrequency,
    priority: Math.max(0.5, priority - 0.1),
    ...(lastModified ? { lastModified } : {}),
    alternates: { languages: langs },
  }));
  return [base, ...localized];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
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

  try {
    // Category pages: only the ones with at least one upcoming published event.
    const catRows = (await sql(
      `SELECT category, COUNT(*)::int AS n FROM events
       WHERE status='published' AND start_at >= now()
       GROUP BY category`
    )) as { category: string; n: number }[];
    const liveCats = new Set(catRows.filter((r) => r.n > 0).map((r) => r.category));
    for (const c of CATEGORIES) {
      if (liveCats.has(c)) entries.push(...localize(`/events/${CATEGORY_SLUGS[c]}`, 'daily', 0.8));
    }

    // Area pages: only places that currently have an upcoming published event.
    const places = (await sql(
      `SELECT DISTINCT p.suburb, p.state_region, p.country
       FROM places p
       JOIN events e
         ON e.status = 'published' AND e.start_at >= now()
        AND LOWER(e.suburb) = LOWER(p.suburb)
       ORDER BY p.country, p.state_region, p.suburb`
    )) as Row[];
    for (const p of places) {
      entries.push(...localize(areaPath(p.country, p.state_region, p.suburb), 'daily', 0.6));
    }

    // Every upcoming published event page, newest first.
    const events = (await sql(
      `SELECT slug, updated_at FROM events
       WHERE status='published' AND start_at >= now()
       ORDER BY updated_at DESC
       LIMIT 5000`
    )) as { slug: string; updated_at: string | Date | null }[];
    for (const e of events) {
      const lastMod = e.updated_at ? new Date(e.updated_at) : undefined;
      entries.push(...localize(`/event/${e.slug}`, 'weekly', 0.7, lastMod));
    }
  } catch (error) {
    console.error(error);
  }

  return entries;
}

import sql from '@/app/api/utils/sql';
import { SITE_URL } from '@/lib/site';
import { CATEGORIES, CATEGORY_SLUGS, areaPath } from '@/lib/events';
import { LOCALES, localePath } from '@/lib/i18n';

// Google accepts at most 50,000 URLs (and 50 MB uncompressed) per sitemap.
// We use a lower cap so every child sitemap stays comfortably under both limits.
export const MAX_URLS_PER_SITEMAP = 10_000;

// Every path below is listed once per locale (English plus one per translation),
// so this is how many <url> entries one path produces.
const URLS_PER_PATH = LOCALES.length;

// Keep a path's whole set of localized URLs in the same child sitemap.
const PATHS_PER_SITEMAP = Math.floor(MAX_URLS_PER_SITEMAP / URLS_PER_PATH);

const CACHE_TTL_MS = 10 * 60 * 1000;

type ChangeFrequency = 'weekly' | 'daily';

export type PathEntry = {
  path: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  lastModified?: Date;
};

export type SitemapGroup = {
  name: string;
  entries: PathEntry[];
};

type Row = { suburb: string; state_region: string | null; country: string };

// hreflang alternates pointing at the same page in every language.
function languagesFor(path: string): Record<string, string> {
  const langs: Record<string, string> = {};
  for (const l of LOCALES) langs[l] = `${SITE_URL}${localePath(l, path)}`;
  langs['x-default'] = `${SITE_URL}${path === '/' ? '/' : path}`;
  return langs;
}

function pathEntry(
  path: string,
  changeFrequency: ChangeFrequency,
  priority: number,
  lastModified?: Date
): PathEntry {
  return { path, changeFrequency, priority, ...(lastModified ? { lastModified } : {}) };
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

async function loadGroups(): Promise<SitemapGroup[]> {
  const groups: SitemapGroup[] = [];

  const pages = [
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
  ].map((p) => pathEntry(p, 'weekly', p === '/' ? 1 : 0.7));
  groups.push({ name: 'pages', entries: pages });

  const categories: PathEntry[] = [];
  const areas: PathEntry[] = [];
  const events: PathEntry[] = [];

  try {
    // Category pages: only the ones with at least one upcoming published event.
    const catRows = (await sql(
      `SELECT category, COUNT(*)::int AS n FROM events
       WHERE status='published' AND start_at >= now()
       GROUP BY category`
    )) as { category: string; n: number }[];
    const liveCats = new Set(catRows.filter((r) => r.n > 0).map((r) => r.category));
    for (const c of CATEGORIES) {
      if (liveCats.has(c)) categories.push(pathEntry(`/events/${CATEGORY_SLUGS[c]}`, 'daily', 0.8));
    }
  } catch (error) {
    console.error('Sitemap: category query failed', error);
  }

  try {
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
      areas.push(pathEntry(areaPath(p.country, p.state_region, p.suburb), 'daily', 0.6));
    }
  } catch (error) {
    console.error('Sitemap: area query failed', error);
  }

  try {
    // Every upcoming published event page, newest first.
    const rows = (await sql(
      `SELECT slug, updated_at FROM events
       WHERE status='published' AND start_at >= now()
       ORDER BY updated_at DESC
       LIMIT 5000`
    )) as { slug: string; updated_at: string | Date | null }[];
    for (const e of rows) {
      const lastMod = e.updated_at ? new Date(e.updated_at) : undefined;
      events.push(pathEntry(`/event/${e.slug}`, 'weekly', 0.7, lastMod));
    }
  } catch (error) {
    console.error('Sitemap: event query failed', error);
  }

  if (categories.length) groups.push({ name: 'categories', entries: categories });
  chunk(areas, PATHS_PER_SITEMAP).forEach((entries, i) => {
    groups.push({ name: `areas-${i + 1}`, entries });
  });
  chunk(events, PATHS_PER_SITEMAP).forEach((entries, i) => {
    groups.push({ name: `events-${i + 1}`, entries });
  });

  return groups;
}

let cache: { at: number; groups: SitemapGroup[] } | null = null;

/**
 * All sitemap groups, kept in memory for a short while so a crawl of the child
 * sitemaps does not hit the database once per file.
 */
export async function getSitemapGroups(): Promise<SitemapGroup[]> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_TTL_MS) return cache.groups;

  const groups = await loadGroups();
  cache = { at: now, groups };
  return groups;
}

export function groupLastModified(group: SitemapGroup): Date | undefined {
  let latest: Date | undefined;
  for (const entry of group.entries) {
    if (!entry.lastModified) continue;
    const time = entry.lastModified.getTime();
    if (!Number.isNaN(time) && (!latest || time > latest.getTime())) latest = entry.lastModified;
  }
  return latest;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function alternatesFor(path: string): string {
  return Object.entries(languagesFor(path))
    .map(
      ([hreflang, href]) =>
        `<xhtml:link rel="alternate" hreflang="${escapeXml(hreflang)}" href="${escapeXml(href)}" />\n`
    )
    .join('');
}

function renderUrl(
  url: string,
  changeFrequency: ChangeFrequency,
  priority: number,
  alternates: string,
  lastModified?: Date
): string {
  let content = '<url>\n';
  content += `<loc>${escapeXml(url)}</loc>\n`;
  content += alternates;
  if (lastModified) content += `<lastmod>${lastModified.toISOString()}</lastmod>\n`;
  content += `<changefreq>${changeFrequency}</changefreq>\n`;
  content += `<priority>${priority}</priority>\n`;
  content += '</url>\n';
  return content;
}

export function renderUrlset(group: SitemapGroup): string {
  let content = '<?xml version="1.0" encoding="UTF-8"?>\n';
  content += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
  content += ' xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';

  for (const entry of group.entries) {
    const alternates = alternatesFor(entry.path);
    const baseUrl = `${SITE_URL}${entry.path === '/' ? '/' : entry.path}`;
    content += renderUrl(
      baseUrl,
      entry.changeFrequency,
      entry.priority,
      alternates,
      entry.lastModified
    );

    const localizedPriority = Math.max(0.5, entry.priority - 0.1);
    for (const locale of LOCALES) {
      if (locale === 'en') continue;
      content += renderUrl(
        `${SITE_URL}${localePath(locale, entry.path)}`,
        entry.changeFrequency,
        localizedPriority,
        alternates,
        entry.lastModified
      );
    }
  }

  content += '</urlset>\n';
  return content;
}

export function renderSitemapIndex(groups: SitemapGroup[]): string {
  let content = '<?xml version="1.0" encoding="UTF-8"?>\n';
  content += '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const group of groups) {
    const lastModified = groupLastModified(group);
    content += '<sitemap>\n';
    content += `<loc>${escapeXml(`${SITE_URL}/sitemap/${group.name}.xml`)}</loc>\n`;
    if (lastModified) content += `<lastmod>${lastModified.toISOString()}</lastmod>\n`;
    content += '</sitemap>\n';
  }
  content += '</sitemapindex>\n';
  return content;
}

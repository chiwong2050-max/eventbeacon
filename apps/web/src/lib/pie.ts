import { createHash } from 'node:crypto';
import { SITE_URL } from '@/lib/site';

// Text-heavy pages get a free illustrated header card that a background worker
// renders and nginx serves from /_pie/ (800x500 side WebP + 1200x630 og JPG).
// This slug must match the generator exactly, so follow the rule literally:
// strip surrounding slashes, collapse every non-alphanumeric run to "-", trim
// "-", lowercase, and for long paths append the first 8 hex chars of the SHA-1
// of the original path.
export function pieSlug(pathname: string): string {
  let slug =
    pathname
      .replace(/^\/+|\/+$/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || 'home';
  if (slug.length > 80) {
    slug = `${slug.slice(0, 70)}-${createHash('sha1').update(pathname).digest('hex').slice(0, 8)}`;
  }
  return slug;
}

type ManifestEntry = { side?: string; og?: string; alt?: string };

export type PieCard = { slug: string; side: string; og: string; alt: string };

// The manifest lists every page that already has a card. Pages that are not
// listed yet 404 under /_pie/ (the worker renders cards gradually), so we only
// render an image when the slug is there.
const TTL_MS = 10 * 60 * 1000;
const RETRY_MS = 60 * 1000;
let cache: { at: number; data: Record<string, ManifestEntry> | null } = { at: 0, data: null };

async function manifest(): Promise<Record<string, ManifestEntry> | null> {
  const age = Date.now() - cache.at;
  if (cache.at > 0 && age < (cache.data ? TTL_MS : RETRY_MS)) return cache.data;

  // Never let a slow/blocked manifest hold up a page render.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${SITE_URL}/_pie/manifest.json`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    const data = res.ok ? ((await res.json()) as Record<string, ManifestEntry>) : null;
    cache = { at: Date.now(), data };
    return data;
  } catch {
    cache = { at: Date.now(), data: null };
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Card for one page, or null when the worker has not rendered it yet (or the
// manifest is unavailable) — callers then simply render the page without it.
export async function pieCard(pathname: string, fallbackAlt: string): Promise<PieCard | null> {
  const data = await manifest();
  const slug = pieSlug(pathname);
  const entry = data?.[slug];
  if (!entry) return null;
  return {
    slug,
    side: `/_pie/${entry.side || `${slug}-side.webp`}`,
    og: `${SITE_URL}/_pie/${entry.og || `${slug}-og.jpg`}`,
    alt: entry.alt || fallbackAlt,
  };
}

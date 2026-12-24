// Server-side sister-app list from the daily cross-app funnel feed
// (https://tezza.dev/network.json, rebuilt daily). Loaded in the root
// layout with Next's data cache (see the `next.revalidate` below), so the
// browser never fetches the feed and no CSP change is needed. Any feed
// failure falls back to the previously hardcoded footer links.

export type SisterApp = { d: string; n: string; p: string };

const THIS_HOST = 'localeventfinder.community';
const FEED_URL = 'https://tezza.dev/network.json';

// Never link these: parked domains we do not own, AdSense-review sites,
// and other do-not-link domains.
const BLOCKED_HOSTS = new Set([
  THIS_HOST,
  'localeventfinder.com',
  'neighborlocal.com',
  'listenaudio.app',
  'localaus.xyz',
  'ausstay.app',
  'aussiefinder.app',
  'localaus.app',
]);

// The footer links that were hardcoded before the feed, kept as the
// fallback if the feed is unavailable or yields nothing usable.
const FALLBACK_SISTERS: SisterApp[] = [
  {
    d: 'neighborlocal.community',
    n: 'LocalHive',
    p: 'Meet nearby people, join local groups and small local events.',
  },
  {
    d: 'kindnessnearme.org',
    n: 'KindnessNearMe',
    p: 'Find nearby food banks, community meals and op shops.',
  },
  {
    d: 'listnear.app',
    n: 'ListNear',
    p: 'Free local classifieds across the United States.',
  },
  {
    d: 'dealpass.app',
    n: 'DealPass',
    p: 'Free local deals from nearby businesses, shown on your phone.',
  },
];

type FeedSister = { d?: unknown; n?: unknown; p?: unknown; u?: unknown };
type Feed = {
  sites?: Record<string, { sisters?: FeedSister[] } | undefined>;
  aliases?: Record<string, string>;
  excluded?: Record<string, unknown>;
};

function cleanHost(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .replace(/\.$/, '');
}

export async function getSisterApps(): Promise<SisterApp[]> {
  try {
    const res = await fetch(FEED_URL, { next: { revalidate: 86400 } });
    if (!res.ok) return [...FALLBACK_SISTERS];
    const data = (await res.json()) as Feed;
    const aliases = data.aliases ?? {};
    const excluded = new Set(Object.keys(data.excluded ?? {}).map(cleanHost));

    const resolveAlias = (host: string): string => {
      let current = host;
      for (let i = 0; i < 5; i++) {
        const next = cleanHost(aliases[current] ?? '');
        if (!next || next === current) break;
        current = next;
      }
      return current;
    };

    const thisHost = resolveAlias(THIS_HOST);
    const site = data.sites?.[THIS_HOST] ?? data.sites?.[thisHost];
    const rawSisters = site?.sisters ?? [];

    const seen = new Set<string>();
    const sisters: SisterApp[] = [];
    for (const raw of rawSisters) {
      const original = cleanHost(raw?.d);
      const host = resolveAlias(original);
      if (!host || seen.has(host)) continue;
      if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(host)) continue;
      if (host === thisHost || BLOCKED_HOSTS.has(host) || BLOCKED_HOSTS.has(original)) continue;
      if (excluded.has(host) || excluded.has(original)) continue;
      seen.add(host);
      const name = typeof raw?.n === 'string' ? raw.n.trim().slice(0, 80) : '';
      const desc = typeof raw?.p === 'string' ? raw.p.trim().slice(0, 180) : '';
      sisters.push({ d: host, n: name || host, p: desc });
      if (sisters.length >= 5) break;
    }
    return sisters.length > 0 ? sisters : [...FALLBACK_SISTERS];
  } catch {
    return [...FALLBACK_SISTERS];
  }
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import sql from '@/app/api/utils/sql';
import Breadcrumbs from '@/components/Breadcrumbs';
import { placeSlug, regionLabel } from '@/lib/events';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ country: string }> };

function deSlug(s: string): string {
  return decodeURIComponent(s).replace(/-/g, ' ');
}

// A country can arrive spaced ("United States") or as its URL slug
// ("united-states"). Match the stored name in either form, so names that
// really contain a hyphen ("Guinea-Bissau") resolve too.
function countryMatch(col: string): string {
  return `(LOWER(${col}) = LOWER($1) OR LOWER(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(${col}, '\\s*/+\\s*', '-', 'g'), '\\s+', '-', 'g'))) = LOWER($2))`;
}

// Simple {placeholder} interpolation for the dictionary's area-page copy.
function fmt(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

type StateRow = { state_region: string; places: number };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country } = await params;
  const name = deSlug(country);
  const raw = decodeURIComponent(country);
  const locale = await getLocale();
  const pagePath = `/events-in/${placeSlug(name)}`;
  const canonicalPath = localePath(locale, pagePath);
  const url = absoluteUrl(canonicalPath);
  const rows = await sql(
    `SELECT COUNT(*)::int AS total FROM events e
     JOIN places p ON LOWER(p.suburb) = LOWER(e.suburb) AND LOWER(p.country) = LOWER(e.country)
     WHERE e.status='published' AND e.start_at >= now() AND ${countryMatch('p.country')}`,
    [name, raw]
  );
  const total = rows[0]?.total ?? 0;
  const image = {
    url: absoluteUrl('/og-image.png'),
    width: 1200,
    height: 630,
    alt: `Events in ${name} on EventBeacon`,
  };
  if (total === 0)
    return {
      title: `Events in ${name}`,
      robots: { index: false },
      openGraph: { title: `Events in ${name}`, url, images: [image] },
    };
  return {
    title: `Events in ${name}`,
    description: `Find free and local events across ${name}: markets, classes, community and family events. ${total} upcoming event${total === 1 ? '' : 's'} listed. Save favourites free.`,
    alternates: { canonical: canonicalPath },
    openGraph: { title: `Events in ${name}`, url, images: [image] },
  };
}

export default async function CountryPage({ params }: Props) {
  const { country } = await params;
  const locale = await getLocale();
  const dict = getDict(locale);
  const name = deSlug(country);
  const raw = decodeURIComponent(country);

  const states = (await sql(
    `SELECT p.state_region, COUNT(DISTINCT p.id)::int AS places,
            COUNT(DISTINCT e.id) AS events
     FROM places p
     LEFT JOIN events e
       ON LOWER(e.suburb) = LOWER(p.suburb)
      AND LOWER(COALESCE(e.state_region,'')) = LOWER(COALESCE(p.state_region,''))
      AND e.status = 'published' AND e.start_at >= now()
     WHERE ${countryMatch('p.country')} AND p.state_region IS NOT NULL
     GROUP BY p.state_region
     ORDER BY p.state_region`,
    [name, raw]
  )) as (StateRow & { events: number })[];

  // Real totals for the intro (events matched directly on the country column).
  const totals = (await sql(
    `SELECT
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= now() AND ${countryMatch('country')}) AS upcoming,
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= date_trunc('month', now()) AND start_at < date_trunc('month', now()) + interval '1 month' AND ${countryMatch('country')}) AS this_month,
       (SELECT COUNT(*)::int FROM places WHERE ${countryMatch('country')}) AS towns`,
    [name, raw]
  )) as { upcoming: number; this_month: number; towns: number }[];
  const t = totals[0];

  // Most common categories in this country (real values only).
  const topCats = t?.upcoming
    ? ((await sql(
        `SELECT category, COUNT(*)::int AS n FROM events
         WHERE status='published' AND start_at >= now() AND ${countryMatch('country')}
         GROUP BY category ORDER BY n DESC LIMIT 3`,
        [name, raw]
      )) as { category: string; n: number }[])
    : [];

  if (!t || (t.towns === 0 && t.upcoming === 0)) notFound();

  const hasStates = states.length > 0;
  const countrySlug = placeSlug(name);
  const eventWord = (n: number) => (n === 1 ? dict.eventSingular : dict.eventPlural);
  const townWord = (n: number) => (n === 1 ? dict.townSingular : dict.townPlural);

  const intro =
    t.upcoming > 0
      ? `${fmt(dict.areaUpcomingListed, { count: String(t.upcoming), events: eventWord(t.upcoming), place: name })}, ${fmt(dict.areaThisMonth, { count: String(t.this_month) })}, ${fmt(dict.areaAcrossTowns, { count: String(t.towns), towns: townWord(t.towns) })}.`
      : fmt(dict.areaNoneYet, { place: name });
  const introCats =
    topCats.length > 0
      ? ` ${fmt(dict.areaTopCategories, { list: topCats.map((c) => c.category.toLowerCase()).join(', ') })}`
      : '';

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <Breadcrumbs
        locale={locale}
        items={[
          { name: dict.home, href: localePath(locale, '/') },
          { name: fmt(dict.areaEventsIn, { place: name }) },
        ]}
      />
      <h1 className="text-2xl md:text-3xl font-bold">{fmt(dict.areaEventsIn, { place: name })}</h1>
      <p className="text-stone-600 mt-2">
        {intro}
        {introCats}
      </p>

      {t.upcoming === 0 && (
        <div className="mt-6 bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <p className="text-stone-600 mb-4">{dict.areaNothingYet}</p>
          <Link
            href="/submit"
            className="inline-block px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
          >
            {dict.submitEvent}
          </Link>
        </div>
      )}

      {hasStates && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-3">{dict.areaBrowseByState}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {states.map((s) => (
              <li key={s.state_region}>
                <Link
                  href={`/events-in/${countrySlug}/${placeSlug(s.state_region)}`}
                  className="flex items-center justify-between bg-white border border-stone-200 rounded-xl px-4 py-3 hover:bg-stone-50"
                >
                  <span className="font-medium text-sm">{regionLabel(s.state_region)}</span>
                  <span className="text-xs text-stone-400">
                    {Number(s.events)} {eventWord(Number(s.events))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

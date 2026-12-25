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

type Props = { params: Promise<{ country: string; state: string }> };

function deSlug(s: string): string {
  return decodeURIComponent(s).replace(/-/g, ' ');
}

// Region and country names can arrive spaced ("Castilla y León") or as their
// URL slug ("castilla-y-león"). Match the stored name in either form, so names
// that really contain a hyphen ("Nouvelle-Aquitaine") resolve too.
function stateMatch(col: string): string {
  return `(LOWER(${col}) = LOWER($1) OR LOWER(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(${col}, '\\s*/+\\s*', '-', 'g'), '\\s+', '-', 'g'))) = LOWER($3))`;
}

function countryMatch(col: string): string {
  return `(LOWER(${col}) = LOWER($2) OR LOWER(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(${col}, '\\s*/+\\s*', '-', 'g'), '\\s+', '-', 'g'))) = LOWER($4))`;
}

// URL slugs are lower-case; show place names with normal capitalisation.
function titleCase(s: string): string {
  return s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

// Simple {placeholder} interpolation for the dictionary's area-page copy.
function fmt(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const state = deSlug(p.state);
  const country = deSlug(p.country);
  const matchParams = [state, country, decodeURIComponent(p.state), decodeURIComponent(p.country)];
  const regionName = regionLabel(state);
  const countryName = titleCase(country);
  const locale = await getLocale();
  const pagePath = `/events-in/${placeSlug(country)}/${placeSlug(state)}`;
  const canonicalPath = localePath(locale, pagePath);
  const url = absoluteUrl(canonicalPath);
  const rows = await sql(
    `SELECT COUNT(*)::int AS total FROM events
     WHERE status='published' AND start_at >= now() AND ${stateMatch('state_region')} AND ${countryMatch('country')}`,
    matchParams
  );
  const total = rows[0]?.total ?? 0;
  const image = {
    url: absoluteUrl('/og-image.png'),
    width: 1200,
    height: 630,
    alt: `Events in ${regionName} on EventBeacon`,
  };
  if (total === 0)
    return {
      title: `Events in ${regionName}`,
      robots: { index: false },
      openGraph: { title: `Events in ${regionName}`, url, images: [image] },
    };
  return {
    title: `Events in ${regionName}, ${countryName}`,
    description: `Find free and local events across ${regionName}: markets, classes, community and family events. ${total} upcoming event${total === 1 ? '' : 's'} listed. Save favourites free.`,
    alternates: { canonical: canonicalPath },
    openGraph: { title: `Events in ${regionName}, ${countryName}`, url, images: [image] },
  };
}

export default async function StatePage({ params }: Props) {
  const p = await params;
  const locale = await getLocale();
  const dict = getDict(locale);
  const state = deSlug(p.state);
  const country = deSlug(p.country);
  const matchParams = [state, country, decodeURIComponent(p.state), decodeURIComponent(p.country)];
  const regionName = regionLabel(state);
  const countryName = titleCase(country);

  const totals = (await sql(
    `SELECT
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= now() AND ${stateMatch('state_region')} AND ${countryMatch('country')}) AS upcoming,
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= date_trunc('month', now()) AND start_at < date_trunc('month', now()) + interval '1 month' AND ${stateMatch('state_region')} AND ${countryMatch('country')}) AS this_month,
       (SELECT COUNT(*)::int FROM places WHERE ${stateMatch('state_region')} AND ${countryMatch('country')}) AS towns`,
    matchParams
  )) as { upcoming: number; this_month: number; towns: number }[];
  const t = totals[0];
  if (!t || (t.towns === 0 && t.upcoming === 0)) notFound();

  const topCats = t.upcoming
    ? ((await sql(
        `SELECT category, COUNT(*)::int AS n FROM events
         WHERE status='published' AND start_at >= now() AND ${stateMatch('state_region')} AND ${countryMatch('country')}
         GROUP BY category ORDER BY n DESC LIMIT 3`,
        matchParams
      )) as { category: string; n: number }[])
    : [];

  // Towns in this state, with real upcoming event counts.
  const towns = (await sql(
    `SELECT p.suburb, p.postcode,
            (SELECT COUNT(*)::int FROM events e
             WHERE e.status='published' AND e.start_at >= now()
               AND LOWER(e.suburb) = LOWER(p.suburb)
               AND LOWER(COALESCE(e.state_region,'')) = LOWER(COALESCE(p.state_region,''))) AS events
     FROM places p
     WHERE ${stateMatch('p.state_region')} AND ${countryMatch('p.country')}
     ORDER BY p.suburb`,
    matchParams
  )) as { suburb: string; postcode: string | null; events: number }[];

  const countrySlug = placeSlug(country);
  const stateSlug = placeSlug(state);
  const eventWord = (n: number) => (n === 1 ? dict.eventSingular : dict.eventPlural);
  const townWord = (n: number) => (n === 1 ? dict.townSingular : dict.townPlural);

  const intro =
    t.upcoming > 0
      ? `${fmt(dict.areaUpcomingListed, { count: String(t.upcoming), events: eventWord(t.upcoming), place: regionName })}, ${fmt(dict.areaThisMonth, { count: String(t.this_month) })}, ${fmt(dict.areaAcrossTowns, { count: String(t.towns), towns: townWord(t.towns) })}.`
      : fmt(dict.areaNoneYet, { place: regionName });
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
          {
            name: fmt(dict.areaEventsIn, { place: countryName }),
            href: localePath(locale, `/events-in/${countrySlug}`),
          },
          { name: regionName },
        ]}
      />
      <h1 className="text-2xl md:text-3xl font-bold">
        {fmt(dict.areaEventsIn, { place: `${regionName}, ${countryName}` })}
      </h1>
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

      <section className="mt-8">
        <h2 className="text-lg font-semibold mb-3">{dict.areaTownsAndSuburbs}</h2>
        {towns.length === 0 ? (
          <p className="text-sm text-stone-500">{dict.areaNoTowns}</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {towns.map((tw) => (
              <li key={`${tw.suburb}-${tw.postcode || ''}`}>
                <Link
                  href={`/events-in/${countrySlug}/${stateSlug}/${placeSlug(tw.suburb)}`}
                  className="flex items-center justify-between bg-white border border-stone-200 rounded-xl px-4 py-3 hover:bg-stone-50"
                >
                  <span className="font-medium text-sm">
                    {tw.suburb} {tw.postcode || ''}
                  </span>
                  <span className="text-xs text-stone-400">
                    {tw.events} {eventWord(Number(tw.events))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

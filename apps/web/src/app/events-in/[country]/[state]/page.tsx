import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import sql from '@/app/api/utils/sql';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ country: string; state: string }> };

function deSlug(s: string): string {
  return decodeURIComponent(s).replace(/-/g, ' ');
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const state = deSlug(p.state);
  const country = deSlug(p.country);
  const rows = await sql(
    `SELECT COUNT(*)::int AS total FROM events
     WHERE status='published' AND start_at >= now() AND LOWER(state_region) = LOWER($1) AND LOWER(country) = LOWER($2)`,
    [state, country]
  );
  const total = rows[0]?.total ?? 0;
  if (total === 0) return { title: `Events in ${state} — EventBeacon`, robots: { index: false } };
  return {
    title: `Events in ${state}, ${country} — EventBeacon`,
    description: `Browse local events across ${state}. ${total} upcoming event${total === 1 ? '' : 's'} listed.`,
  };
}

export default async function StatePage({ params }: Props) {
  const p = await params;
  const state = deSlug(p.state);
  const country = deSlug(p.country);

  const totals = (await sql(
    `SELECT
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= now() AND LOWER(state_region) = LOWER($1) AND LOWER(country) = LOWER($2)) AS upcoming,
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= date_trunc('month', now()) AND start_at < date_trunc('month', now()) + interval '1 month' AND LOWER(state_region) = LOWER($1) AND LOWER(country) = LOWER($2)) AS this_month,
       (SELECT COUNT(*)::int FROM places WHERE LOWER(state_region) = LOWER($1) AND LOWER(country) = LOWER($2)) AS towns`,
    [state, country]
  )) as { upcoming: number; this_month: number; towns: number }[];
  const t = totals[0];
  if (!t || (t.towns === 0 && t.upcoming === 0)) notFound();

  const topCats = t.upcoming
    ? ((await sql(
        `SELECT category, COUNT(*)::int AS n FROM events
         WHERE status='published' AND start_at >= now() AND LOWER(state_region) = LOWER($1) AND LOWER(country) = LOWER($2)
         GROUP BY category ORDER BY n DESC LIMIT 3`,
        [state, country]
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
     WHERE LOWER(p.state_region) = LOWER($1) AND LOWER(p.country) = LOWER($2)
     ORDER BY p.suburb
     LIMIT 60`,
    [state, country]
  )) as { suburb: string; postcode: string | null; events: number }[];

  const countrySlug = encodeURIComponent(country.toLowerCase().replace(/\s+/g, '-'));

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <Link href={`/events-in/${countrySlug}`} className="text-sm text-[#C2571B] underline">
        ← Events in {country}
      </Link>
      <h1 className="text-2xl md:text-3xl font-bold mt-3">
        Events in {state}, {country}
      </h1>
      <p className="text-stone-600 mt-2">
        {t.upcoming > 0
          ? `${t.upcoming} upcoming event${t.upcoming === 1 ? '' : 's'} listed in ${state} right now, including ${t.this_month} this month, across ${t.towns} town${t.towns === 1 ? '' : 's'} we cover.`
          : `We don't have any events listed in ${state} yet.`}
        {topCats.length > 0 &&
          ` The most common categories are ${topCats.map((c) => c.category.toLowerCase()).join(', ')}.`}
      </p>

      {t.upcoming === 0 && (
        <div className="mt-6 bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <p className="text-stone-600 mb-4">
            Nothing here yet — you can be the first to list a local event.
          </p>
          <Link
            href="/submit"
            className="inline-block px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
          >
            Submit an event
          </Link>
        </div>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-semibold mb-3">Towns and suburbs</h2>
        {towns.length === 0 ? (
          <p className="text-sm text-stone-500">No towns listed for this region yet.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {towns.map((tw) => (
              <li key={`${tw.suburb}-${tw.postcode || ''}`}>
                <Link
                  href={`/events-in/${countrySlug}/${p.state}/${encodeURIComponent(tw.suburb.toLowerCase().replace(/\s+/g, '-'))}`}
                  className="flex items-center justify-between bg-white border border-stone-200 rounded-xl px-4 py-3 hover:bg-stone-50"
                >
                  <span className="font-medium text-sm">
                    {tw.suburb} {tw.postcode || ''}
                  </span>
                  <span className="text-xs text-stone-400">
                    {tw.events} event{tw.events === 1 ? '' : 's'}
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

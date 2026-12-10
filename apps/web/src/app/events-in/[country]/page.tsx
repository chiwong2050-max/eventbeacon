import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import sql from '@/app/api/utils/sql';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ country: string }> };

function deSlug(s: string): string {
  return decodeURIComponent(s).replace(/-/g, ' ');
}

type StateRow = { state_region: string; places: number };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country } = await params;
  const name = deSlug(country);
  const rows = await sql(
    `SELECT COUNT(*)::int AS total FROM events e
     JOIN places p ON LOWER(p.suburb) = LOWER(e.suburb) AND LOWER(p.country) = LOWER(e.country)
     WHERE e.status='published' AND e.start_at >= now() AND LOWER(p.country) = LOWER($1)`,
    [name]
  );
  const total = rows[0]?.total ?? 0;
  if (total === 0) return { title: `Events in ${name} — EventBeacon`, robots: { index: false } };
  return {
    title: `Events in ${name} — EventBeacon`,
    description: `Browse local events across ${name} by state or region. ${total} upcoming event${total === 1 ? '' : 's'} listed.`,
  };
}

export default async function CountryPage({ params }: Props) {
  const { country } = await params;
  const name = deSlug(country);

  const states = (await sql(
    `SELECT p.state_region, COUNT(DISTINCT p.id)::int AS places,
            COUNT(DISTINCT e.id) AS events
     FROM places p
     LEFT JOIN events e
       ON LOWER(e.suburb) = LOWER(p.suburb)
      AND LOWER(COALESCE(e.state_region,'')) = LOWER(COALESCE(p.state_region,''))
      AND e.status = 'published' AND e.start_at >= now()
     WHERE LOWER(p.country) = LOWER($1) AND p.state_region IS NOT NULL
     GROUP BY p.state_region
     ORDER BY p.state_region`,
    [name]
  )) as (StateRow & { events: number })[];

  // Real totals for the intro (events matched directly on the country column).
  const totals = (await sql(
    `SELECT
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= now() AND LOWER(country) = LOWER($1)) AS upcoming,
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= date_trunc('month', now()) AND start_at < date_trunc('month', now()) + interval '1 month' AND LOWER(country) = LOWER($1)) AS this_month,
       (SELECT COUNT(*)::int FROM places WHERE LOWER(country) = LOWER($1)) AS towns`,
    [name]
  )) as { upcoming: number; this_month: number; towns: number }[];
  const t = totals[0];

  // Most common categories in this country (real values only).
  const topCats = t?.upcoming
    ? ((await sql(
        `SELECT category, COUNT(*)::int AS n FROM events
         WHERE status='published' AND start_at >= now() AND LOWER(country) = LOWER($1)
         GROUP BY category ORDER BY n DESC LIMIT 3`,
        [name]
      )) as { category: string; n: number }[])
    : [];

  if (!t || (t.towns === 0 && t.upcoming === 0)) notFound();

  const hasStates = states.length > 0;

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl md:text-3xl font-bold">Events in {name}</h1>
      <p className="text-stone-600 mt-2">
        {t.upcoming > 0
          ? `${t.upcoming} upcoming event${t.upcoming === 1 ? '' : 's'} listed in ${name} right now, including ${t.this_month} this month, across ${t.towns} town${t.towns === 1 ? '' : 's'} we cover.`
          : `We don't have any events listed in ${name} yet.`}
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

      {hasStates && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-3">Browse by state or region</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {states.map((s) => (
              <li key={s.state_region}>
                <Link
                  href={`/events-in/${country}/${encodeURIComponent(s.state_region.toLowerCase().replace(/\s+/g, '-'))}`}
                  className="flex items-center justify-between bg-white border border-stone-200 rounded-xl px-4 py-3 hover:bg-stone-50"
                >
                  <span className="font-medium text-sm">{s.state_region}</span>
                  <span className="text-xs text-stone-400">
                    {Number(s.events)} event{Number(s.events) === 1 ? '' : 's'}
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

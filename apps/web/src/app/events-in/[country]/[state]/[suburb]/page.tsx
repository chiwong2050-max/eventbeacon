import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import sql from '@/app/api/utils/sql';
import EventCard from '@/components/EventCard';
import NewsletterSignup from '@/components/NewsletterSignup';
import { SITE_URL } from '@/lib/site';
import { PAGE_SIZE, type EventRow, type Place } from '@/lib/events';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ country: string; state: string; suburb: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function deSlug(s: string): string {
  return decodeURIComponent(s).replace(/-/g, ' ');
}

async function getPlace(country: string, state: string, suburb: string): Promise<Place | null> {
  const rows = await sql(
    `SELECT * FROM places WHERE LOWER(suburb) = LOWER($1) AND LOWER(state_region) = LOWER($2) AND LOWER(country) = LOWER($3) LIMIT 1`,
    [deSlug(suburb), deSlug(state), deSlug(country)]
  );
  return (rows[0] as Place) || null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const place = await getPlace(p.country, p.state, p.suburb);
  if (!place) return { title: 'Area not found — EventBeacon', robots: { index: false } };
  const countRows = await sql(
    `SELECT COUNT(*)::int AS total FROM events WHERE status='published' AND start_at >= now() AND LOWER(suburb) = LOWER($1)`,
    [place.suburb]
  );
  const total = countRows[0]?.total ?? 0;
  if (total === 0)
    return {
      title: `Events in ${place.suburb} — EventBeacon`,
      robots: { index: false },
      alternates: { canonical: `/events-in/${p.country}/${p.state}/${p.suburb}` },
    };
  return {
    title: `Events in ${place.suburb}${place.state_region ? `, ${place.state_region}` : ''}`,
    description: `Find free and local events in ${place.suburb}. ${total} event${total === 1 ? '' : 's'} listed.`,
    alternates: { canonical: `/events-in/${p.country}/${p.state}/${p.suburb}` },
    openGraph: {
      title: `Events in ${place.suburb}`,
      description: `${total} upcoming local event${total === 1 ? '' : 's'} listed.`,
      url: `/events-in/${p.country}/${p.state}/${p.suburb}`,
    },
    twitter: {
      card: 'summary',
      title: `Events in ${place.suburb}`,
      description: `${total} upcoming local event${total === 1 ? '' : 's'} listed.`,
    },
  };
}

export default async function AreaPage({ params, searchParams }: Props) {
  const p = await params;
  const sp = await searchParams;
  const page = Math.max(
    1,
    parseInt((Array.isArray(sp.page) ? sp.page[0] : sp.page) || '1', 10) || 1
  );
  const place = await getPlace(p.country, p.state, p.suburb);
  if (!place) notFound();

  const suburbWhere = `status='published' AND start_at >= now() AND LOWER(suburb) = LOWER($1)`;

  const totals = (await sql(
    `SELECT
       (SELECT COUNT(*)::int FROM events WHERE ${suburbWhere}) AS upcoming,
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= date_trunc('month', now()) AND start_at < date_trunc('month', now()) + interval '1 month' AND LOWER(suburb) = LOWER($1)) AS this_month`,
    [place.suburb]
  )) as { upcoming: number; this_month: number }[];
  const t = totals[0] || { upcoming: 0, this_month: 0 };
  const total = t.upcoming;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const events = total
    ? ((await sql(
        `SELECT id, slug, title, start_at, end_at, timezone, venue_name, suburb, state_region, country,
                category, is_free, price_note, source_name, source_url, image_url, latitude, longitude
         FROM events
         WHERE ${suburbWhere}
         ORDER BY start_at ASC
         LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
        [place.suburb]
      )) as EventRow[])
    : [];

  const topCats = total
    ? ((await sql(
        `SELECT category, COUNT(*)::int AS n FROM events
         WHERE ${suburbWhere}
         GROUP BY category ORDER BY n DESC LIMIT 3`,
        [place.suburb]
      )) as { category: string; n: number }[])
    : [];

  // Nearby areas: other places in the same state, closest first (real coordinates).
  let nearby: { suburb: string; state_region: string; distance_km: number }[] = [];
  if (place.latitude && place.longitude) {
    nearby = (await sql(
      `SELECT suburb, state_region,
              (6371 * 2 * asin(sqrt(
                power(sin(radians(latitude - ${place.latitude}) / 2), 2) +
                cos(radians(${place.latitude})) * cos(radians(latitude)) *
                power(sin(radians(longitude - ${place.longitude}) / 2), 2)
              ))) AS distance_km
       FROM places
       WHERE id != ${place.id} AND LOWER(state_region) = LOWER('${place.state_region || ''}')
         AND LOWER(country) = LOWER('${place.country}')
       ORDER BY distance_km ASC
       LIMIT 6`
    )) as { suburb: string; state_region: string; distance_km: number }[];
  }

  const pageNumbers: number[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i <= 3 || i > pages - 2 || Math.abs(i - page) <= 1) pageNumbers.push(i);
    else if (pageNumbers[pageNumbers.length - 1] !== -1) pageNumbers.push(-1);
  }

  const countrySlug = encodeURIComponent(deSlug(p.country).toLowerCase().replace(/\s+/g, '-'));

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: deSlug(p.country),
        item: `${SITE_URL}/events-in/${countrySlug}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: deSlug(p.state),
        item: `${SITE_URL}/events-in/${countrySlug}/${p.state}`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: place.suburb,
        item: `${SITE_URL}/events-in/${countrySlug}/${p.state}/${p.suburb}`,
      },
    ],
  };

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Link
        href={`/events-in/${countrySlug}/${p.state}`}
        className="text-sm text-[#C2571B] underline"
      >
        ← Events in {deSlug(p.state)}
      </Link>
      <h1 className="text-2xl md:text-3xl font-bold mt-3">
        Events in {place.suburb}
        {place.state_region ? `, ${place.state_region}` : ''}
      </h1>
      <p className="text-stone-600 mt-2">
        {total > 0
          ? `${total} upcoming event${total === 1 ? '' : 's'} listed in ${place.suburb} right now, including ${t.this_month} this month.`
          : `We don't have any events listed in ${place.suburb} yet.`}
        {topCats.length > 0 &&
          ` The most common categories are ${topCats.map((c) => c.category.toLowerCase()).join(', ')}.`}
      </p>

      {total === 0 ? (
        <div className="mt-6 bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <p className="text-stone-600 mb-4">
            Nothing here yet — if you run or know of a local event, you can list it free.
          </p>
          <Link
            href="/submit"
            className="inline-block px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
          >
            Submit an event
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-6">
            {events.map((ev) => (
              <EventCard key={ev.id} ev={ev} />
            ))}
          </div>
          {pages > 1 && (
            <nav className="flex flex-wrap justify-center gap-1 mt-8" aria-label="Pages">
              {pageNumbers.map((n, i) =>
                n === -1 ? (
                  <span key={`g${i}`} className="px-2 text-stone-400">
                    …
                  </span>
                ) : n === page ? (
                  <span key={n} className="px-3 py-1.5 rounded-lg bg-[#C2571B] text-white text-sm">
                    {n}
                  </span>
                ) : (
                  <Link
                    key={n}
                    href={`/events-in/${p.country}/${p.state}/${p.suburb}?page=${n}`}
                    className="px-3 py-1.5 rounded-lg border border-stone-300 text-sm hover:bg-stone-50"
                  >
                    {n}
                  </Link>
                )
              )}
            </nav>
          )}
        </>
      )}

      {topCats.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-3">Browse by category in {place.suburb}</h2>
          <div className="flex flex-wrap gap-2">
            {topCats.map((c) => (
              <Link
                key={c.category}
                href={`/events/${c.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                className="text-sm px-3 py-1.5 rounded-full border border-stone-300 hover:bg-stone-50"
              >
                {c.category} ({c.n})
              </Link>
            ))}
          </div>
        </section>
      )}

      {nearby.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-3">Nearby areas</h2>
          <div className="flex flex-wrap gap-2">
            {nearby.map((n) => (
              <Link
                key={`${n.suburb}-${n.state_region}`}
                href={`/events-in/${countrySlug}/${p.state}/${encodeURIComponent(n.suburb.toLowerCase().replace(/\s+/g, '-'))}`}
                className="text-sm px-3 py-1.5 rounded-full border border-stone-300 hover:bg-stone-50"
              >
                {n.suburb}{' '}
                <span className="text-stone-400">{Number(n.distance_km).toFixed(0)} km</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <NewsletterSignup />
      </section>
    </main>
  );
}

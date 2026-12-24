import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import sql from '@/app/api/utils/sql';
import AreaAlert from '@/components/AreaAlert';
import Breadcrumbs from '@/components/Breadcrumbs';
import EventCard from '@/components/EventCard';
import { categoryFromSlug, PAGE_SIZE, areaPath, type EventRow } from '@/lib/events';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// "Business and networking" → "Business & Networking" for titles.
function categoryTitle(name: string): string {
  return name
    .split(' ')
    .map((word) => (word === 'and' ? '&' : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: slug } = await params;
  const name = categoryFromSlug(slug);
  if (!name) return { title: 'Category not found', robots: { index: false } };
  const countRows = await sql(
    `SELECT COUNT(*)::int AS total FROM events WHERE status='published' AND start_at >= now() AND category = $1`,
    [name]
  );
  const total = countRows[0]?.total ?? 0;
  if (total === 0) return { title: `${name} events`, robots: { index: false } };
  const locale = await getLocale();
  const dict = getDict(locale);
  const title = `${categoryTitle(name)} Events Near You - Free Listings`;
  const description =
    slug === 'business-and-networking'
      ? `Networking, professional and industry events near you, including property networking: ${total} upcoming business events. Browse free.`
      : dict.categoryMetaDescription
          .replace('{category}', name.toLowerCase())
          .replace('{count}', String(total))
          .replace('{events}', total === 1 ? dict.eventSingular : dict.eventPlural);
  const image = absoluteUrl('/og-image.png');
  const branded = `${title} — EventBeacon`;
  return {
    // The layout adds " — EventBeacon"; only keep it when the title still fits.
    title: branded.length <= 65 ? title : { absolute: title },
    description,
    alternates: { canonical: absoluteUrl(localePath(locale, `/events/${slug}`)) },
    openGraph: {
      title: branded.length <= 65 ? branded : title,
      description,
      url: absoluteUrl(localePath(locale, `/events/${slug}`)),
      images: [{ url: image, width: 1200, height: 630, alt: `${name} events near you` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: branded.length <= 65 ? branded : title,
      description,
      images: [{ url: image, alt: `${name} events near you` }],
    },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category: slug } = await params;
  const sp = await searchParams;
  const locale = await getLocale();
  const dict = getDict(locale);
  const page = Math.max(
    1,
    parseInt((Array.isArray(sp.page) ? sp.page[0] : sp.page) || '1', 10) || 1
  );
  const name = categoryFromSlug(slug);
  if (!name) notFound();

  const catWhere = `status='published' AND start_at >= now() AND category = $1`;

  const totals = (await sql(
    `SELECT
       (SELECT COUNT(*)::int FROM events WHERE ${catWhere}) AS upcoming,
       (SELECT COUNT(*)::int FROM events WHERE status='published' AND start_at >= date_trunc('month', now()) AND start_at < date_trunc('month', now()) + interval '1 month' AND category = $1) AS this_month`,
    [name]
  )) as { upcoming: number; this_month: number }[];
  const t = totals[0] || { upcoming: 0, this_month: 0 };
  const total = t.upcoming;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const events = total
    ? ((await sql(
        `SELECT id, slug, title, start_at, end_at, timezone, venue_name, suburb, state_region, country,
                category, is_free, price_note, source_name, source_url, image_url, latitude, longitude
         FROM events
         WHERE ${catWhere}
         ORDER BY start_at ASC
         LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
        [name]
      )) as EventRow[])
    : [];

  // Top suburbs for this category (real counts).
  const topSuburbs = total
    ? ((await sql(
        `SELECT suburb, state_region, country, COUNT(*)::int AS n FROM events
         WHERE ${catWhere} AND suburb IS NOT NULL
         GROUP BY suburb, state_region, country ORDER BY n DESC LIMIT 6`,
        [name]
      )) as { suburb: string; state_region: string | null; country: string; n: number }[])
    : [];

  const pageNumbers: number[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i <= 3 || i > pages - 2 || Math.abs(i - page) <= 1) pageNumbers.push(i);
    else if (pageNumbers[pageNumbers.length - 1] !== -1) pageNumbers.push(-1);
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <Breadcrumbs
        locale={locale}
        items={[
          { name: dict.home, href: localePath(locale, '/') },
          { name: dict.eventsTitle, href: localePath(locale, '/events') },
          { name: `${name} events` },
        ]}
      />
      <h1 className="text-2xl md:text-3xl font-bold">{name} events</h1>
      <p className="text-stone-600 mt-2">
        {total > 0
          ? `${total} upcoming ${name.toLowerCase()} event${total === 1 ? '' : 's'} listed right now, including ${t.this_month} this month.`
          : `We don't have any ${name.toLowerCase()} events listed yet.`}
      </p>
      {slug === 'business-and-networking' && locale === 'en' && (
        <p className="text-stone-600 mt-2">
          Meetups, talks, workshops and property networking for founders, freelancers and local
          businesses.
        </p>
      )}

      <AreaAlert locale={locale} label={name} categorySlug={slug} />

      {total === 0 ? (
        <div className="mt-6 bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <p className="text-stone-600 mb-4">
            Nothing here yet — if you run one, you can list it free.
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
              <EventCard key={ev.id} ev={ev} locale={locale} />
            ))}
          </div>
          {pages > 1 && (
            <nav className="flex flex-wrap justify-center gap-1 mt-8" aria-label={dict.pagesLabel}>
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
                    href={`/events/${slug}?page=${n}`}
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

      {topSuburbs.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-3">Where these events happen</h2>
          <div className="flex flex-wrap gap-2">
            {topSuburbs.map((s) => (
              <Link
                key={`${s.suburb}-${s.state_region || ''}`}
                href={areaPath(s.country, s.state_region, s.suburb)}
                className="text-sm px-3 py-1.5 rounded-full border border-stone-300 hover:bg-stone-50"
              >
                {s.suburb}
                {s.state_region ? `, ${s.state_region}` : ''}{' '}
                <span className="text-stone-400">({s.n})</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

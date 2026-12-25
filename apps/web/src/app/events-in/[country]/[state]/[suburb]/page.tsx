import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import sql from '@/app/api/utils/sql';
import AreaAlert from '@/components/AreaAlert';
import EventCard from '@/components/EventCard';
import NewsletterSignup from '@/components/NewsletterSignup';
import PieSideImage from '@/components/PieSideImage';
import { SITE_URL, absoluteUrl } from '@/lib/site';
import { pieCard } from '@/lib/pie';
import {
  PAGE_SIZE,
  areaPath,
  cityRegionLabel,
  placeSlug,
  regionLabel,
  type EventRow,
  type Place,
} from '@/lib/events';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ country: string; state: string; suburb: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function deSlug(s: string): string {
  return decodeURIComponent(s).replace(/-/g, ' ');
}

// Title with the words people search for, kept under about 65 characters.
function cityPageTitle(city: string, region: string): string {
  const base = region ? `Events in ${city}, ${region}` : `Events in ${city}`;
  const full = `${base}: Calendar, Things to Do & What's On`;
  if (full.length <= 65) return full;
  const short = `${base}: Calendar & What's On`;
  if (short.length <= 65) return short;
  return base;
}

// Simple {placeholder} interpolation for the dictionary's area-page copy.
function fmt(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

async function getPlace(country: string, state: string, suburb: string): Promise<Place | null> {
  // Match either the legacy URL form (hyphens stood for spaces) or the stored
  // place slug, so names that already contain a hyphen ("Mt Coot-tha" →
  // "mt-coot-tha") resolve instead of 404-ing.
  const rows = await sql(
    `SELECT * FROM places
     WHERE (
       LOWER(country) = LOWER($1)
       OR LOWER(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(country, '\\s*/+\\s*', '-', 'g'), '\\s+', '-', 'g'))) = LOWER($4)
     ) AND (
       LOWER(state_region) = LOWER($2)
       OR LOWER(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(state_region, '\\s*/+\\s*', '-', 'g'), '\\s+', '-', 'g'))) = LOWER($5)
     ) AND (
       LOWER(suburb) = LOWER($3)
       OR LOWER(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(suburb, '\\s*/+\\s*', '-', 'g'), '\\s+', '-', 'g'))) = LOWER($6)
     )
     LIMIT 1`,
    [
      deSlug(country),
      deSlug(state),
      deSlug(suburb),
      decodeURIComponent(country),
      decodeURIComponent(state),
      decodeURIComponent(suburb),
    ]
  );
  return (rows[0] as Place) || null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const place = await getPlace(p.country, p.state, p.suburb);
  if (!place) return { title: 'Area not found', robots: { index: false } };
  const countRows = await sql(
    `SELECT COUNT(*)::int AS total FROM events WHERE status='published' AND start_at >= now() AND LOWER(suburb) = LOWER($1)`,
    [place.suburb]
  );
  const total = countRows[0]?.total ?? 0;
  const locale = await getLocale();
  const pagePath = areaPath(place.country, place.state_region, place.suburb);
  const canonicalPath = localePath(locale, pagePath);
  const url = absoluteUrl(canonicalPath);
  const fallbackImage = {
    url: absoluteUrl('/og-image.png'),
    width: 1200,
    height: 630,
    alt: `${place.suburb} events on EventBeacon`,
  };
  if (total === 0)
    return {
      title: `Events in ${place.suburb}`,
      robots: { index: false },
      alternates: { canonical: canonicalPath },
      openGraph: { title: `Events in ${place.suburb}`, url, images: [fallbackImage] },
    };
  // Header card for this area page, when the worker has rendered one (English
  // pages only — the translated URLs have no cards).
  const card =
    locale === 'en'
      ? await pieCard(
          areaPath(place.country, place.state_region, place.suburb),
          `${place.suburb} - illustrated header image`
        )
      : null;
  const region = cityRegionLabel(place.suburb, place.state_region, place.country);
  const title = cityPageTitle(place.suburb, region);
  const labelled = `Events in ${place.suburb}${region ? `, ${region}` : ''}`;
  const description = `${place.suburb} events calendar: ${total} upcoming event${total === 1 ? '' : 's'}, including concerts, markets, classes and community events. Save favourites free.`;
  const image = card ? { url: card.og, width: 1200, height: 630, alt: card.alt } : fallbackImage;
  return {
    // The layout adds " — EventBeacon"; only keep it when the title still fits.
    title: `${title} — EventBeacon`.length <= 65 ? title : { absolute: title },
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: labelled,
      description: `${total} upcoming local event${total === 1 ? '' : 's'} listed.`,
      url,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: labelled,
      description: `${total} upcoming local event${total === 1 ? '' : 's'} listed.`,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}

export default async function AreaPage({ params, searchParams }: Props) {
  const p = await params;
  const sp = await searchParams;
  const locale = await getLocale();
  const dict = getDict(locale);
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

  const sideCard =
    locale === 'en'
      ? await pieCard(
          areaPath(place.country, place.state_region, place.suburb),
          `${place.suburb} - illustrated header image`
        )
      : null;

  const pageNumbers: number[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i <= 3 || i > pages - 2 || Math.abs(i - page) <= 1) pageNumbers.push(i);
    else if (pageNumbers[pageNumbers.length - 1] !== -1) pageNumbers.push(-1);
  }

  const countrySlug = placeSlug(p.country);
  const eventWord = (n: number) => (n === 1 ? dict.eventSingular : dict.eventPlural);

  const intro =
    total > 0
      ? `${fmt(dict.areaUpcomingListed, { count: String(total), events: eventWord(total), place: place.suburb })}, ${fmt(dict.areaThisMonth, { count: String(t.this_month) })}.`
      : fmt(dict.areaNoneYet, { place: place.suburb });
  const introCats =
    topCats.length > 0
      ? ` ${fmt(dict.areaTopCategories, { list: topCats.map((c) => c.category.toLowerCase()).join(', ') })}`
      : '';

  const region = cityRegionLabel(place.suburb, place.state_region, place.country);
  const regionName = regionLabel(p.state);
  const showRegionCrumb = regionName.toLowerCase() !== regionLabel(place.suburb).toLowerCase();
  const crumbItems = [
    { name: 'Home', item: `${SITE_URL}/` },
    { name: place.country, item: `${SITE_URL}/events-in/${countrySlug}` },
    ...(showRegionCrumb
      ? [
          {
            name: regionName,
            item: `${SITE_URL}/events-in/${countrySlug}/${placeSlug(p.state)}`,
          },
        ]
      : []),
    {
      name: place.suburb,
      item: `${SITE_URL}${areaPath(p.country, place.state_region, place.suburb)}`,
    },
  ];
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbItems.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      ...crumb,
    })),
  };

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Link
        href={`/events-in/${countrySlug}/${placeSlug(p.state)}`}
        className="text-sm text-[#C2571B] underline"
      >
        ← {fmt(dict.areaEventsIn, { place: regionName })}
      </Link>
      <h1 className="text-2xl md:text-3xl font-bold mt-3">
        {fmt(dict.areaEventsIn, {
          place: region ? `${place.suburb}, ${region}` : place.suburb,
        })}
      </h1>
      <p className="text-stone-600 mt-2">
        {intro}
        {introCats}
      </p>

      {sideCard && <PieSideImage side={sideCard.side} alt={sideCard.alt} />}

      <AreaAlert
        locale={locale}
        label={place.suburb}
        suburb={place.suburb}
        placePath={areaPath(place.country, place.state_region, place.suburb)}
      />

      {total === 0 ? (
        <div className="mt-6 bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <p className="text-stone-600 mb-4">{dict.areaNothingYet}</p>
          <Link
            href="/submit"
            className="inline-block px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
          >
            {dict.submitEvent}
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
                    href={`${areaPath(p.country, place.state_region, place.suburb)}?page=${n}`}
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
          <h2 className="text-lg font-semibold mb-3">
            {fmt(dict.areaBrowseCategoryIn, { place: place.suburb })}
          </h2>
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
          <h2 className="text-lg font-semibold mb-3">{dict.areaNearby}</h2>
          <div className="flex flex-wrap gap-2">
            {nearby.map((n) => (
              <Link
                key={`${n.suburb}-${n.state_region}`}
                href={areaPath(p.country, place.state_region, n.suburb)}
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
        <NewsletterSignup locale={locale} />
      </section>
    </main>
  );
}

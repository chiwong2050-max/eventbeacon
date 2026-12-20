import type { Metadata } from 'next';
import sql from '@/app/api/utils/sql';
import ResultsClient from '@/components/ResultsClient';
import { CATEGORIES, PAGE_SIZE, type EventRow } from '@/lib/events';
import { containsRudeWords } from '@/lib/profanity';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';
import { SITE_URL, absoluteUrl } from '@/lib/site';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] || '' : v || '';
}

// Filters that turn /events into a filtered view (never indexed on its own).
const QUERY_KEYS = [
  'q',
  'cat',
  'free',
  'sort',
  'page',
  'lat',
  'lon',
  'distance',
  'when',
  'on',
  'place',
];

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const q = first(sp.q);
  const locale = await getLocale();
  const dict = getDict(locale);
  // The plain list is indexable; any filtered view canonicalises to it and
  // stays out of the index (its results are a duplicate of the parent page).
  const hasQuery = QUERY_KEYS.some((k) => first(sp[k]) !== '');
  const canonical = `${SITE_URL}${localePath(locale, '/events')}`;
  const description = dict.eventsDescription;
  return {
    title: q ? `${dict.eventsMatching} “${q}”` : dict.eventsTitle,
    description,
    alternates: { canonical },
    openGraph: {
      url: canonical,
      description,
      images: [
        {
          url: absoluteUrl('/og-image.png'),
          width: 1200,
          height: 630,
          alt: 'EventBeacon logo',
        },
      ],
    },
    robots: hasQuery ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export default async function EventsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const locale = await getLocale();
  const dict = getDict(locale);
  const q = first(sp.q);
  const catParam = first(sp.cat);
  const cats = catParam
    ? catParam.split(',').filter((c) => (CATEGORIES as readonly string[]).includes(c))
    : [];
  const freeOnly = first(sp.free) === '1';
  const sort = first(sp.sort) || 'soonest';
  const page = Math.max(1, parseInt(first(sp.page) || '1', 10) || 1);
  const lat = parseFloat(first(sp.lat));
  const lon = parseFloat(first(sp.lon));
  const distance = parseInt(first(sp.distance) || '10', 10) || 10;
  const when = first(sp.when);
  const on = first(sp.on);
  const placeLabel = first(sp.place);
  const hasLocation = Number.isFinite(lat) && Number.isFinite(lon);

  const values: unknown[] = [];
  let n = 0;
  const add = (v: unknown) => {
    values.push(v);
    return `$${++n}`;
  };
  const where: string[] = ["status = 'published'", "start_at >= now() - interval '6 hours'"];
  if (q) {
    const p = add(`%${q.toLowerCase()}%`);
    where.push(
      `(LOWER(title) LIKE ${p} OR LOWER(description) LIKE ${p} OR LOWER(COALESCE(organiser_name,'')) LIKE ${p})`
    );
  }
  if (cats.length > 0) {
    const placeholders = cats.map((c) => add(c)).join(',');
    where.push(`category IN (${placeholders})`);
  }
  if (freeOnly) where.push('is_free = true');
  if (/^\d{4}-\d{2}-\d{2}$/.test(on)) {
    where.push(`start_at::date = ${add(on)}::date`);
  } else if (when === 'today') where.push(`start_at::date = (now() AT TIME ZONE 'utc')::date`);
  else if (when === 'weekend')
    where.push(
      `EXTRACT(DOW FROM start_at) IN (0,6) AND start_at >= now() AND start_at < now() + interval '7 days'`
    );
  else if (when === 'week') where.push(`start_at < now() + interval '7 days'`);
  else if (when === 'month') where.push(`start_at < now() + interval '31 days'`);

  const distanceSql = hasLocation
    ? `(6371 * 2 * asin(sqrt(
        power(sin(radians(latitude - ${lat}) / 2), 2) +
        cos(radians(${lat})) * cos(radians(latitude)) *
        power(sin(radians(longitude - ${lon}) / 2), 2)
      )))`
    : 'NULL';
  // Distance is a real filter: only events within the chosen radius.
  if (hasLocation) where.push(`${distanceSql} <= ${add(distance)}`);

  const whereSql = where.join(' AND ');
  const orderBy =
    sort === 'nearest' && hasLocation
      ? `${distanceSql} ASC NULLS LAST`
      : sort === 'az'
        ? 'LOWER(title) ASC'
        : 'start_at ASC';

  let total = 0;
  let events: EventRow[] = [];
  try {
    const countRows = await sql(
      `SELECT COUNT(*)::int AS total FROM events WHERE ${whereSql}`,
      values
    );
    total = countRows[0]?.total ?? 0;
    events = (await sql(
      `SELECT id, slug, title, start_at, end_at, timezone, venue_name, suburb, state_region, country,
              category, is_free, price_note, source_name, source_url, image_url, latitude, longitude,
              ${distanceSql} AS distance_km
       FROM events
       WHERE ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      values
    )) as EventRow[];
  } catch (error) {
    console.error(error);
  }

  const center = hasLocation ? { lat, lon } : null;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const fewResults = hasLocation && total < 5 && distance < 50;

  // Feed link mirrors the current search filters.
  const feedParams = new URLSearchParams();
  if (q) feedParams.set('q', q);
  if (catParam) feedParams.set('cat', catParam);
  if (freeOnly) feedParams.set('free', '1');
  if (hasLocation) {
    feedParams.set('lat', String(lat));
    feedParams.set('lon', String(lon));
    feedParams.set('distance', String(distance));
  }
  if (when) feedParams.set('when', when);
  if (on) feedParams.set('on', on);
  const feedUrl = `/api/feed/ics?${feedParams.toString()}`;

  const rudeQuery = containsRudeWords(q);

  const countLine = rudeQuery
    ? dict.searchNoMatches
    : hasLocation
      ? `${total} ${dict.eventsListed} · ${placeLabel || ''}`
      : `${total} ${dict.eventsListed}`;

  const emptySite = total === 0;

  return (
    <main className="max-w-5xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-4">
        {rudeQuery
          ? dict.eventsTitle
          : q
            ? `${dict.eventsMatching} “${q}”`
            : dict.eventsTitle}
      </h1>

      {emptySite && !rudeQuery ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <p className="text-stone-600">{dict.noEventsYet}</p>
          <Link
            href={localePath(locale, '/submit')}
            className="inline-block mt-4 px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
          >
            {dict.submitEvent}
          </Link>
        </div>
      ) : rudeQuery ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <p className="text-stone-600">{dict.searchNoMatches}</p>
          <div className="flex flex-wrap justify-center gap-2 mt-3">
            {['markets', 'music', 'family', 'free'].map((s) => (
              <Link
                key={s}
                href={`${localePath(locale, '/events')}?q=${encodeURIComponent(s)}`}
                className="text-sm px-3 py-1.5 rounded-full border border-stone-300 hover:bg-stone-50"
              >
                {s}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <ResultsClient
          events={events}
          page={page}
          pages={pages}
          center={center}
          countLine={countLine}
          hasLocation={hasLocation}
          distance={distance}
          fewResults={fewResults}
          locale={locale}
        />
      )}

      {/* Subscribe to this search — a calendar feed built from these results */}
      <section className="mt-8 bg-amber-50 border border-amber-200 rounded-2xl p-4">
        <p className="text-sm font-semibold text-stone-800">{dict.subscribeTitle}</p>
        <p className="text-sm text-stone-600 mt-1">{dict.subscribeBody}</p>
        <a
          href={feedUrl}
          className="inline-block mt-2 text-sm text-[#C2571B] underline"
          download="eventbeacon.ics"
        >
          {dict.subscribeDownload}
        </a>
      </section>
    </main>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import sql from '@/app/api/utils/sql';
import EventMap from '@/components/EventMapLazy';
import EventActions from '@/components/EventActions';
import Breadcrumbs from '@/components/Breadcrumbs';
import PieSideImage from '@/components/PieSideImage';
import { SITE_URL } from '@/lib/site';
import { pieCard } from '@/lib/pie';
import { areaPath, formatEventDate, formatEventTime, type EventRow } from '@/lib/events';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

async function getEvent(slug: string): Promise<EventRow | null> {
  try {
    const rows = await sql(`SELECT * FROM events WHERE slug = $1 AND status = 'published'`, [slug]);
    return (rows[0] as EventRow) || null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

// Fallback card image per category (generated flat cards, no fake photos).
const CATEGORY_IMAGES: Record<string, string> = {
  'Markets and food': '/anything-uploads/dc5b612f-44e9-4bfb-9a40-2355d03ccad1.jpg',
  'Music and arts': '/anything-uploads/7e7ea8fa-a355-405a-bc49-4ad92a48115b.jpg',
  'Sport and fitness': '/anything-uploads/990e2f48-75f3-449e-9877-4fa4af887896.jpg',
  'Outdoors and nature': '/anything-uploads/4ca02d09-2b12-4997-93e2-e964a47c7437.jpg',
  'Family and kids': '/anything-uploads/1e014f22-c0c0-4a95-b552-30dc95983dcf.jpg',
  'Classes and workshops':
    '/anything-uploads/03934cab-7bd1-490c-88ff-d363c6a1e9c3.jpg',
  'Community and charity':
    '/anything-uploads/8cccc973-cd78-4c7d-8901-9da64f54268f.jpg',
  'Business and networking':
    '/anything-uploads/8d8edf9c-0dff-484e-acaf-d83a144ca2e3.jpg',
  'Health and wellbeing': '/anything-uploads/c9eb4b8f-ad8c-434e-b573-00babd92b0ef.jpg',
  Technology: '/anything-uploads/707bef2f-fdf4-4d71-b284-f01004b18439.jpg',
};
const DEFAULT_CARD = '/anything-uploads/0a7db28d-d99b-4754-bd87-b4d7828bf127.jpg';

// Two events can share a title, so the <title> also carries the date and town.
// The town is dropped first when the title would get too long.
function eventPageTitle(ev: EventRow): string {
  const start = new Date(ev.start_at);
  let date: string;
  try {
    date = new Intl.DateTimeFormat('en-AU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: ev.timezone,
    }).format(start);
  } catch {
    date = start.toISOString().slice(0, 10);
  }
  const withPlace = ev.suburb ? `${ev.title} · ${date} · ${ev.suburb}` : `${ev.title} · ${date}`;
  if (withPlace.length <= 65) return withPlace;
  return `${ev.title} · ${date}`;
}

// Aim for a 110–155 character meta description: the event's own facts first,
// then what the page offers. A long title is dropped before the facts are trimmed.
function eventMetaDescription(ev: EventRow): string {
  const place = [ev.venue_name, ev.suburb].filter(Boolean).join(', ') || 'See listing for details';
  const price = ev.is_free ? 'Free event' : ev.price_note || 'Paid event';
  const facts = `${formatEventDate(ev.start_at, ev.timezone)} · ${place}. ${price}.`;
  const offers = ' See event details, map, directions and more nearby events.';
  const max = 155;
  const withTitle = `${ev.title} · ${facts}${offers}`;
  if (withTitle.length <= max) return withTitle;
  const withoutTitle = `${facts}${offers}`;
  if (withoutTitle.length <= max) return withoutTitle;
  return `${withoutTitle.slice(0, max - 1).trimEnd()}…`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEvent(slug);
  const locale = await getLocale();
  if (!ev) return { title: 'Event not found', robots: { index: false } };

  const description = eventMetaDescription(ev);
  // Prefer the event's own photo, then the free page card (English pages only),
  // then the shared category/site image.
  const card =
    locale === 'en'
      ? await pieCard(`/event/${ev.slug}`, `${ev.title} - illustrated header image`)
      : null;
  const image = ev.image_url || card?.og || CATEGORY_IMAGES[ev.category] || DEFAULT_CARD;
  const url = `${SITE_URL}/event/${ev.slug}`;

  return {
    title: eventPageTitle(ev),
    description,
    alternates: { canonical: url },
    openGraph: {
      title: ev.title,
      description,
      type: 'article',
      url,
      images: [{ url: image, width: 1200, height: 630, alt: ev.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: ev.title,
      description,
      images: [{ url: image, alt: ev.title }],
    },
    robots: { index: true, follow: true },
  };
}

function shortTz(tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-AU', {
      timeZone: tz,
      timeZoneName: 'short',
    }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value || tz;
  } catch {
    return tz;
  }
}

export default async function EventDetailPage({ params }: Props) {
  const { slug } = await params;
  const ev = await getEvent(slug);
  if (!ev) notFound();

  const locale = await getLocale();
  const dict = getDict(locale);

  const isPast = new Date(ev.end_at || ev.start_at).getTime() < Date.now() - 6 * 3600 * 1000;

  // More events nearby (same suburb, upcoming, excluding this one)
  let nearby: EventRow[] = [];
  if (ev.suburb) {
    try {
      nearby = (await sql(
        `SELECT * FROM events
         WHERE status = 'published' AND id != $1 AND suburb = $2 AND start_at > now()
         ORDER BY start_at ASC LIMIT 4`,
        [ev.id, ev.suburb]
      )) as EventRow[];
    } catch (error) {
      console.error(error);
    }
  }

  // More from this organiser
  let organiserEvents: EventRow[] = [];
  if (ev.organiser_name) {
    try {
      organiserEvents = (await sql(
        `SELECT * FROM events
         WHERE status = 'published' AND id != $1 AND LOWER(organiser_name) = LOWER($2) AND start_at > now()
         ORDER BY start_at ASC LIMIT 4`,
        [ev.id, ev.organiser_name]
      )) as EventRow[];
    } catch (error) {
      console.error(error);
    }
  }

  const cardImage = ev.image_url || CATEGORY_IMAGES[ev.category] || DEFAULT_CARD;
  const eventUrl = `${SITE_URL}/event/${ev.slug}`;
  const sideCard =
    locale === 'en'
      ? await pieCard(`/event/${ev.slug}`, `${ev.title} - illustrated header image`)
      : null;

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: ev.title,
    startDate: ev.start_at,
    endDate: ev.end_at || undefined,
    eventStatus: isPast ? 'https://schema.org/EventScheduled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: ev.venue_name || ev.suburb || undefined,
      address: {
        '@type': 'PostalAddress',
        streetAddress: ev.address_text || undefined,
        addressLocality: ev.suburb || undefined,
        addressRegion: ev.state_region || undefined,
        postalCode: ev.postcode || undefined,
        addressCountry: ev.country || undefined,
      },
      geo:
        ev.latitude && ev.longitude
          ? { '@type': 'GeoCoordinates', latitude: ev.latitude, longitude: ev.longitude }
          : undefined,
    },
    image: [cardImage],
    description: ev.description || undefined,
    organizer: ev.organiser_name
      ? { '@type': 'Organization', name: ev.organiser_name, url: ev.source_url || undefined }
      : undefined,
    offers: {
      '@type': 'Offer',
      url: ev.source_url || eventUrl,
      availability: 'https://schema.org/InStock',
      ...(ev.is_free
        ? { price: 0, priceCurrency: 'AUD' }
        : ev.price_note
          ? { description: ev.price_note }
          : {}),
    },
    url: eventUrl,
  };

  const start = new Date(ev.start_at);
  const weekday = start.toLocaleDateString('en-AU', { weekday: 'short', timeZone: ev.timezone });
  const day = start.toLocaleDateString('en-AU', { day: 'numeric', timeZone: ev.timezone });
  const month = start.toLocaleDateString('en-AU', { month: 'short', timeZone: ev.timezone });
  const year = start.toLocaleDateString('en-AU', { year: 'numeric', timeZone: ev.timezone });
  const fullDate = formatEventDate(ev.start_at, ev.timezone);
  const tzName = shortTz(ev.timezone);
  const timeLine = ev.end_at
    ? `${formatEventTime(ev.start_at, ev.timezone)} – ${formatEventTime(ev.end_at, ev.timezone)} (${tzName}, ${ev.timezone})`
    : `${formatEventTime(ev.start_at, ev.timezone)} (${tzName}, ${ev.timezone})`;

  const directionsUrl =
    ev.latitude && ev.longitude
      ? `https://www.google.com/maps/dir/?api=1&destination=${ev.latitude},${ev.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          [ev.venue_name, ev.address_text, ev.suburb, ev.state_region].filter(Boolean).join(', ')
        )}`;

  const nearbyList = nearby.length > 0 && (
    <ul className="flex flex-col gap-2">
      {nearby.map((n) => (
        <li key={n.id}>
          <Link
            href={`/event/${n.slug}`}
            className="block bg-white border border-stone-200 rounded-xl px-4 py-3 hover:bg-stone-50"
          >
            <p className="font-medium text-sm">{n.title}</p>
            <p className="text-xs text-stone-500 mt-0.5">
              {formatEventDate(n.start_at, n.timezone)} · {n.venue_name || n.suburb}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );

  const organiserList = organiserEvents.length > 0 && (
    <ul className="flex flex-col gap-2">
      {organiserEvents.map((n) => (
        <li key={n.id}>
          <Link
            href={`/event/${n.slug}`}
            className="block bg-white border border-stone-200 rounded-xl px-4 py-3 hover:bg-stone-50"
          >
            <p className="font-medium text-sm">{n.title}</p>
            <p className="text-xs text-stone-500 mt-0.5">
              {formatEventDate(n.start_at, n.timezone)} · {n.venue_name || n.suburb}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <main className="max-w-3xl mx-auto px-4 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Breadcrumbs
        locale={locale}
        items={[
          { name: dict.home, href: localePath(locale, '/') },
          { name: dict.eventsTitle, href: localePath(locale, '/events') },
          ...(ev.suburb
            ? [
                {
                  name: dict.areaEventsIn.replace('{place}', ev.suburb),
                  href: areaPath(ev.country || 'australia', ev.state_region, ev.suburb),
                },
              ]
            : []),
          { name: ev.title },
        ]}
      />

      {isPast && (
        <div className="mt-4 bg-stone-100 border border-stone-300 rounded-2xl p-4">
          <p className="font-semibold text-stone-800">{dict.eventEndedTitle}</p>
          <p className="text-sm text-stone-600 mt-1">
            {dict.eventEndedBody} {fullDate}.{' '}
            <Link href={localePath(locale, '/events')} className="text-[#C2571B] underline">
              {dict.eventBrowseUpcoming}
            </Link>
            .
          </p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-5 mt-6">
        {/* Clear date block */}
        <div className="flex sm:flex-col items-center sm:items-stretch justify-center bg-[#C2571B] text-white rounded-2xl px-5 py-3 sm:w-24 sm:text-center shrink-0">
          <span className="text-xs uppercase tracking-wide sm:mt-1">{weekday}</span>
          <span className="text-3xl font-bold sm:mt-1 ml-3 sm:ml-0">{day}</span>
          <span className="text-sm sm:mt-0.5 ml-3 sm:ml-0">
            {month} {year}
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#C2571B]">{ev.category}</p>
          <h1 className="text-2xl md:text-3xl font-bold mt-1">{ev.title}</h1>
          <p className="text-stone-700 mt-2">{timeLine}</p>
          <p className="text-stone-700">
            {ev.venue_name}
            {ev.venue_name && ev.address_text ? ', ' : ''}
            {ev.address_text}
          </p>
          <p className="text-stone-700">
            {ev.suburb}
            {ev.state_region ? `, ${ev.state_region}` : ''} {ev.postcode || ''} {ev.country}
          </p>
          <p className="mt-2">
            {ev.is_free ? (
              <span className="text-green-700 font-medium">{dict.eventFree}</span>
            ) : (
              <span className="text-stone-700">{ev.price_note || dict.eventPaid}</span>
            )}
          </p>
        </div>
      </div>

      {sideCard && <PieSideImage side={sideCard.side} alt={sideCard.alt} />}

      <EventActions ev={ev} isPast={isPast} locale={locale} />

      {ev.description && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold mb-2">{dict.eventAbout}</h2>
          <p className="text-stone-700 whitespace-pre-line">{ev.description}</p>
        </section>
      )}

      {ev.organiser_name && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold mb-2">{dict.eventOrganiser}</h2>
          <p className="text-stone-700">{ev.organiser_name}</p>
        </section>
      )}

      {ev.latitude && ev.longitude && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold mb-2">{dict.eventMap}</h2>
          <EventMap events={[ev]} center={{ lat: ev.latitude, lon: ev.longitude }} locale={locale} />
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-[#C2571B] underline mt-2"
          >
            {dict.eventDirections}
          </a>
        </section>
      )}

      {nearbyList && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-2">{dict.eventMoreNearby}</h2>
          {nearbyList}
        </section>
      )}

      {organiserList && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-2">{dict.eventMoreOrganiser}</h2>
          {organiserList}
        </section>
      )}

      <section className="mt-8 bg-stone-50 border border-stone-200 rounded-2xl p-4">
        <p className="text-sm text-stone-600">
          {dict.eventListingFrom} <strong>{ev.source_name || 'EventBeacon'}</strong>.{' '}
          {dict.eventListingNoTickets}
        </p>
        {ev.source_url && (
          <a
            href={ev.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-3 px-6 py-3 rounded-full bg-[#C2571B] text-white font-semibold hover:bg-[#a94a16]"
          >
            {dict.eventViewOn} {ev.source_name || 'EventBeacon'}
          </a>
        )}
        {/* Imported (e.g. council) events credit their data source and licence. */}
        {ev.source?.startsWith('import-') && (
          <p className="text-xs text-stone-500 mt-2">
            {dict.eventSource}{' '}
            {ev.source_url ? (
              <a
                href={ev.source_url}
                target="_blank"
                rel="noopener nofollow"
                className="underline"
              >
                {ev.source_name}
              </a>
            ) : (
              ev.source_name
            )}
          </p>
        )}
      </section>
    </main>
  );
}

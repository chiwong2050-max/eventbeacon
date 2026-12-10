export const CATEGORIES = [
  'Markets and food',
  'Music and arts',
  'Sport and fitness',
  'Outdoors and nature',
  'Family and kids',
  'Classes and workshops',
  'Community and charity',
  'Business and networking',
  'Health and wellbeing',
  'Technology',
] as const;

export const CATEGORY_SLUGS: Record<string, string> = {
  'Markets and food': 'markets-and-food',
  'Music and arts': 'music-and-arts',
  'Sport and fitness': 'sport-and-fitness',
  'Outdoors and nature': 'outdoors-and-nature',
  'Family and kids': 'family-and-kids',
  'Classes and workshops': 'classes-and-workshops',
  'Community and charity': 'community-and-charity',
  'Business and networking': 'business-and-networking',
  'Health and wellbeing': 'health-and-wellbeing',
  Technology: 'technology',
};

export function categoryFromSlug(slug: string): string | null {
  const entry = Object.entries(CATEGORY_SLUGS).find(([, s]) => s === slug);
  return entry ? entry[0] : null;
}

export const PAGE_SIZE = 20;

export type EventRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  start_at: string;
  end_at: string | null;
  timezone: string;
  venue_name: string | null;
  address_text: string | null;
  suburb: string | null;
  state_region: string | null;
  country: string | null;
  postcode: string | null;
  latitude: number | null;
  longitude: number | null;
  category: string;
  is_free: boolean;
  price_note: string | null;
  organiser_name: string | null;
  source: string;
  source_name: string | null;
  source_url: string | null;
  image_url: string | null;
  status: string;
  distance_km?: number | null;
};

export type Place = {
  id: number;
  suburb: string;
  state_region: string | null;
  country: string;
  postcode: string | null;
  latitude: number;
  longitude: number;
};

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

// URL slug for a place name: lower-cased, with runs of whitespace turned into
// hyphens. Hyphens already in the name are kept ("Mt Coot-tha" → "mt-coot-tha")
// so the generated slug matches the stored name instead of turning every
// hyphen back into a space.
export function placeSlug(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, '-');
}

// Canonical path of a suburb's area page.
export function areaPath(country: string, state: string | null, suburb: string): string {
  return `/events-in/${placeSlug(country)}/${placeSlug(state || '')}/${placeSlug(suburb)}`;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function formatEventDate(dateIso: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-AU', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone,
    }).format(new Date(dateIso));
  } catch {
    return new Date(dateIso).toISOString();
  }
}

export function formatEventTime(dateIso: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-AU', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone,
    }).format(new Date(dateIso));
  } catch {
    return new Date(dateIso).toISOString();
  }
}

export function formatDistance(km: number | null | undefined): string {
  if (km === null || km === undefined) return '';
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km.toFixed(1)} km away`;
}

export function googleCalendarUrl(ev: EventRow): string {
  const start = new Date(ev.start_at);
  const end = ev.end_at ? new Date(ev.end_at) : new Date(start.getTime() + 2 * 3600 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: ev.description || '',
    location: [ev.venue_name, ev.address_text, ev.suburb].filter(Boolean).join(', '),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function icsForEvent(ev: EventRow): string {
  return icsForEvents([ev]);
}

export function icsForEvents(events: EventRow[]): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const vevents = events.map((ev) => {
    const start = new Date(ev.start_at);
    const end = ev.end_at ? new Date(ev.end_at) : new Date(start.getTime() + 2 * 3600 * 1000);
    return [
      'BEGIN:VEVENT',
      `UID:${ev.slug}@eventbeacon`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${esc(ev.title)}`,
      `DESCRIPTION:${esc(ev.description || '')}`,
      `LOCATION:${esc([ev.venue_name, ev.address_text, ev.suburb].filter(Boolean).join(', '))}`,
      'END:VEVENT',
    ].join('\r\n');
  });
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventBeacon//EN',
    'X-WR-CALNAME:EventBeacon',
    ...vevents,
    'END:VCALENDAR',
  ].join('\r\n');
}

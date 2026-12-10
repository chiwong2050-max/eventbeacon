import Link from 'next/link';
import { formatEventDate, formatDistance, type EventRow } from '@/lib/events';
import { getDict, type Locale } from '@/lib/i18n';

export default function EventCard({ ev, locale = 'en' }: { ev: EventRow; locale?: Locale }) {
  const dict = getDict(locale);
  const dist = ev.distance_km != null ? formatDistance(Number(ev.distance_km)) : '';
  return (
    <Link
      href={`/event/${ev.slug}`}
      className="block bg-white border border-stone-200 rounded-2xl p-4 hover:border-[#C2571B] hover:shadow-sm transition"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#C2571B]">{ev.category}</p>
          <h3 className="text-base font-semibold text-stone-900 mt-0.5">{ev.title}</h3>
          <p className="text-sm text-stone-600 mt-1">{formatEventDate(ev.start_at, ev.timezone)}</p>
          <p className="text-sm text-stone-600">
            {ev.venue_name ? `${ev.venue_name}, ` : ''}
            {ev.suburb}
            {ev.state_region ? `, ${ev.state_region}` : ''}
          </p>
          <p className="text-sm mt-1">
            {ev.is_free ? (
              <span className="text-green-700 font-medium">{dict.eventFree}</span>
            ) : (
              <span className="text-stone-600">{ev.price_note || dict.eventPaid}</span>
            )}
            {dist && <span className="text-stone-500"> · {dist}</span>}
          </p>
        </div>
        {ev.image_url && (
          // Lazy-loaded with fixed dimensions so there is no layout shift.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ev.image_url}
            alt={`${dict.cardImageAlt} ${ev.title}`}
            width={80}
            height={80}
            loading="lazy"
            decoding="async"
            className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
          />
        )}
      </div>
    </Link>
  );
}

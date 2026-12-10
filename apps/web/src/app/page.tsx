import Link from 'next/link';
import sql from '@/app/api/utils/sql';
import SearchForm from '@/components/SearchForm';
import EventCard from '@/components/EventCard';
import NewsletterSignup from '@/components/NewsletterSignup';
import { CATEGORIES, CATEGORY_SLUGS, type EventRow } from '@/lib/events';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let total = 0;
  let events: EventRow[] = [];
  try {
    const countRows = await sql(
      `SELECT COUNT(*)::int AS total FROM events WHERE status = 'published' AND start_at >= now()`
    );
    total = countRows[0]?.total ?? 0;
    events = (await sql(
      `SELECT id, slug, title, start_at, end_at, timezone, venue_name, suburb, state_region, country,
              category, is_free, price_note, source_name, source_url, image_url, latitude, longitude
       FROM events
       WHERE status = 'published' AND start_at >= now()
       ORDER BY start_at ASC
       LIMIT 6`
    )) as EventRow[];
  } catch (error) {
    console.error(error);
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <section className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-stone-900">Find events near you</h1>
        <p className="text-stone-600 mt-2 max-w-xl mx-auto">
          Free local events — markets, classes, meetups and community days. We link to the
          organiser&apos;s page and never sell tickets.
        </p>
      </section>

      <SearchForm />

      <section className="mt-10">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-xl font-semibold">Coming up near you</h2>
          <p className="text-sm text-stone-500">
            {total > 0 ? `${total} event${total === 1 ? '' : 's'} listed` : ''}
          </p>
        </div>
        {events.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center">
            <p className="text-stone-600">
              No events listed yet. Be the first —{' '}
              <Link href="/submit" className="text-[#C2571B] underline">
                submit a local event
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <EventCard key={ev.id} ev={ev} />
            ))}
          </div>
        )}
        <div className="text-center mt-6">
          <Link
            href="/events"
            className="inline-block px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
          >
            See all events
          </Link>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold mb-3">Browse by category</h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <Link
              key={c}
              href={`/events/${CATEGORY_SLUGS[c]}`}
              className="text-sm px-3 py-1.5 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50"
            >
              {c}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <NewsletterSignup />
      </section>
    </main>
  );
}

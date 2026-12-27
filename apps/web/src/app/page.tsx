import Link from 'next/link';
import sql from '@/app/api/utils/sql';
import SearchForm from '@/components/SearchForm';
import EventCard from '@/components/EventCard';
import NewsletterSignup from '@/components/NewsletterSignup';
import { CATEGORIES, CATEGORY_SLUGS, placeSlug, type EventRow } from '@/lib/events';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

// Short FAQ near the bottom of the homepage. The same questions feed the
// FAQPage JSON-LD, so the visible text and the structured data always match.
const HOME_FAQS = [
  {
    q: 'Is EventBeacon free?',
    a: 'Yes. Browsing is free, and listing a local event is free too. We never sell tickets or take a cut.',
  },
  {
    q: 'How do I submit an event?',
    a: 'Use the Submit an event page. A person checks every listing before it appears, usually within a day or two.',
  },
  {
    q: 'Do you sell tickets?',
    a: "No. Each event links to the organiser's own page, where you can book or find out more.",
  },
  {
    q: 'How do I report an event?',
    a: 'Open the event page and choose Report this event, or send us a note from the form in the footer.',
  },
  {
    q: 'Do I need an account?',
    a: 'No. You can browse, search, save events and submit listings without signing up.',
  },
];

export default async function HomePage() {
  const locale = await getLocale();
  const dict = getDict(locale);

  // The homepage is the root of the site, so its breadcrumb trail is just
  // Home. Rendered as JSON-LD only: a visible breadcrumb would be redundant
  // above the hero.
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: dict.home,
        item: absoluteUrl(localePath(locale, '/')),
      },
    ],
  };

  let total = 0;
  let events: EventRow[] = [];
  let countries: { country: string; places: number }[] = [];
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
    // Entry point for the area pages: every country with places, so the
    // country → region → town pages are reachable by crawlers from the homepage.
    countries = (await sql(
      `SELECT country, COUNT(*)::int AS places FROM places
       WHERE country IS NOT NULL AND country <> ''
       GROUP BY country ORDER BY places DESC, country`
    )) as { country: string; places: number }[];
  } catch (error) {
    console.error(error);
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <section className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-stone-900">{dict.homeTitle}</h1>
        <p className="text-stone-600 mt-2 max-w-xl mx-auto">{dict.homeIntro}</p>
      </section>

      <SearchForm locale={locale} />

      <section className="mt-6">
        <h2 className="text-xl font-semibold mb-3">{dict.homeExploreTitle}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: '/browse', label: dict.navBrowse },
            { href: '/calendar', label: dict.navCalendar },
            { href: '/saved', label: dict.navSaved },
            { href: '/host-a-local-event', label: dict.navHost },
          ].map((item) => (
            <Link
              key={item.href}
              href={localePath(locale, item.href)}
              className="block bg-white border border-stone-200 rounded-2xl p-4 font-semibold hover:border-[#C2571B] hover:shadow-sm transition"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      {/* layout-batch1-20261228: long homepage sections kept in the page (SEO links intact) behind one closed toggle so phones see search + explore first. Undo: bash /root/bk/layout-batch1-20261228/UNDO.sh --yes */}
      <details className="mt-8 rounded-2xl border border-stone-200 bg-white px-4 py-1">
        <summary className="cursor-pointer py-3 text-lg font-semibold text-stone-900">More events, categories &amp; FAQ</summary>
      <section className="mt-10">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-xl font-semibold">{dict.comingUp}</h2>
          <p className="text-sm text-stone-500">
            {total > 0 ? `${total} ${dict.eventsListed}` : ''}
          </p>
        </div>
        {events.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center">
            <p className="text-stone-600">
              {dict.noEventsYet}{' '}
              <Link href={localePath(locale, '/submit')} className="text-[#C2571B] underline">
                {dict.submitFirst}
              </Link>
              .
            </p>
            <Link
              href={localePath(locale, '/submit')}
              className="inline-block mt-4 px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
            >
              {dict.submitEvent}
            </Link>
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
            href={localePath(locale, '/events')}
            className="inline-block px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
          >
            {dict.seeAllEvents}
          </Link>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold mb-3">{dict.browseByCategory}</h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <Link
              key={c}
              href={localePath(locale, `/events/${CATEGORY_SLUGS[c]}`)}
              className="text-sm px-3 py-1.5 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50"
            >
              {c}
            </Link>
          ))}
        </div>
      </section>

      {countries.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold mb-3">{dict.areaBrowseByCountry}</h2>
          <div className="flex flex-wrap gap-2">
            {countries.map((c) => (
              <Link
                key={c.country}
                href={localePath(locale, `/events-in/${placeSlug(c.country)}`)}
                className="text-sm px-3 py-1.5 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50"
              >
                {c.country}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-12">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: HOME_FAQS.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            }),
          }}
        />
        <h2 className="text-xl font-semibold mb-3">{dict.faqTitle}</h2>
        <div className="flex flex-col gap-4">
          {HOME_FAQS.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold">{f.q}</h3>
              <p className="text-stone-700 mt-1">{f.a}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-stone-600">
          <Link href={localePath(locale, '/faq')} className="text-[#C2571B] underline">
            {dict.footerFaq}
          </Link>
          {' · '}
          <Link href={localePath(locale, '/submit')} className="text-[#C2571B] underline">
            {dict.submitEvent}
          </Link>
        </p>
      </section>

      <section className="mt-12">
        <NewsletterSignup locale={locale} />
      </section>
      </details>
    </main>
  );
}

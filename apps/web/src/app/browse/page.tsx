import type { Metadata } from 'next';
import Link from 'next/link';
import { CATEGORIES, CATEGORY_SLUGS } from '@/lib/events';

export const metadata: Metadata = {
  title: 'Browse',
  description:
    'All the main sections of EventBeacon: events, calendar, areas, categories, and more.',
  alternates: { canonical: '/browse' },
};

const SECTIONS = [
  {
    href: '/events',
    title: 'All events',
    desc: 'Browse upcoming events with filters for category, distance and date.',
  },
  {
    href: '/calendar',
    title: 'Event calendar',
    desc: 'A month view showing how many events are on each day near a chosen place.',
  },
  {
    href: '/events',
    title: 'Browse by area',
    desc: 'Search anywhere in the world — pick a country, region or town to see upcoming events.',
  },
  {
    href: '/submit',
    title: 'Submit an event',
    desc: 'List your local event free — reviewed by our team before it appears.',
  },
  {
    href: '/host-a-local-event',
    title: 'Host a local event',
    desc: 'Plain tips and a printable checklist for running a small local event.',
  },
  { href: '/saved', title: 'Saved events', desc: 'Events you saved on this device.' },
  { href: '/about', title: 'About', desc: 'What EventBeacon is and how listings work.' },
  { href: '/faq', title: 'FAQ', desc: 'How the site works, privacy, and how to report a problem.' },
  { href: '/contact', title: 'Contact', desc: 'How to reach the team.' },
  { href: '/privacy', title: 'Privacy', desc: 'What is stored and what is never done with it.' },
  { href: '/terms', title: 'Terms', desc: 'The simple terms for using EventBeacon.' },
];

export default function BrowsePage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <nav aria-label="Breadcrumb" className="text-sm mb-4">
        <Link href="/" className="text-[#C2571B] underline">
          Home
        </Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Browse</span>
      </nav>
      <h1 className="text-2xl md:text-3xl font-bold">Browse EventBeacon</h1>
      <p className="text-stone-600 mt-2 mb-6">Every main section of the site, in one place.</p>

      <ul className="grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="block bg-white border border-stone-200 rounded-2xl p-4 hover:border-[#C2571B] hover:shadow-sm transition"
            >
              <p className="font-semibold">{s.title}</p>
              <p className="text-sm text-stone-600 mt-1">{s.desc}</p>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-10">
        <h2 className="text-xl font-semibold mb-3">Event categories</h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <Link
              key={c}
              href={`/events/${CATEGORY_SLUGS[c]}`}
              className="text-sm px-3 py-1.5 rounded-full border border-stone-300 hover:bg-stone-50"
            >
              {c}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

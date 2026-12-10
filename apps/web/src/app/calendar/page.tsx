import type { Metadata } from 'next';
import CalendarClient from '@/components/CalendarClient';

export const metadata: Metadata = {
  title: 'Event calendar',
  description: 'See how many events are on each day near you, and browse day by day.',
  alternates: { canonical: '/calendar' },
  openGraph: { title: 'Event calendar — EventBeacon', url: '/calendar' },
};

export default function CalendarPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-2">Event calendar</h1>
      <p className="text-stone-600 mb-6">
        Pick a place, then see how many events are on each day. Tap a day to see the list.
      </p>
      <CalendarClient />
    </main>
  );
}

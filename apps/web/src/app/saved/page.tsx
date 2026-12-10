'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import EventCard from '@/components/EventCard';
import type { EventRow } from '@/lib/events';

export default function SavedPage() {
  const [events, setEvents] = useState<EventRow[] | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const slugs: string[] = JSON.parse(localStorage.getItem('eventbeacon_saved') || '[]');
        if (slugs.length === 0) {
          setEvents([]);
          return;
        }
        const rows = await Promise.all(
          slugs.map(async (slug) => {
            const res = await fetch(`/api/events/by-slug?slug=${encodeURIComponent(slug)}`);
            if (!res.ok) return null;
            const data = await res.json();
            return data.event as EventRow;
          })
        );
        setEvents(rows.filter((e): e is EventRow => e !== null));
      } catch {
        setEvents([]);
      }
    }
    load();
  }, []);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold">Saved events</h1>
      <p className="text-stone-600 mt-2 mb-6">
        Saved events are kept on this device only — we don&apos;t keep an account of them.
      </p>
      {events === null ? (
        <p className="text-stone-500">Loading…</p>
      ) : events.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center">
          <p className="text-stone-600">
            You haven&apos;t saved any events yet. Tap &quot;Save&quot; on any event to keep it
            here.{' '}
            <Link href="/events" className="text-[#C2571B] underline">
              Browse events
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard key={ev.id} ev={ev} />
          ))}
        </div>
      )}
    </main>
  );
}

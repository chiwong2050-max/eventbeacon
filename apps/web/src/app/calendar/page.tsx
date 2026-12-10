import type { Metadata } from 'next';
import CalendarClient from '@/components/CalendarClient';
import { getLocale } from '@/lib/locale';
import { getDict } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Event calendar',
  description: 'See how many events are on each day near you, and browse day by day.',
  alternates: { canonical: '/calendar' },
  openGraph: { title: 'Event calendar — EventBeacon', url: '/calendar' },
};

export default async function CalendarPage() {
  const locale = await getLocale();
  const dict = getDict(locale);
  return (
    <main className="max-w-5xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-2">{dict.calendarTitle}</h1>
      <p className="text-stone-600 mb-6">{dict.calendarSubtitle}</p>
      <CalendarClient locale={locale} />
    </main>
  );
}

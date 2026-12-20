import type { Metadata } from 'next';
import CalendarClient from '@/components/CalendarClient';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';
import { absoluteUrl } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const canonical = absoluteUrl(localePath(locale, '/calendar'));
  return {
    title: { absolute: 'Event calendar — EventBeacon' },
    description: 'See how many events are on each day near you, and browse day by day.',
    alternates: { canonical: localePath(locale, '/calendar') },
    openGraph: {
      title: 'Event calendar — EventBeacon',
      url: canonical,
      images: [{ url: absoluteUrl('/og-image.png'), width: 1200, height: 630 }],
    },
  };
}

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

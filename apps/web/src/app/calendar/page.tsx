import type { Metadata } from 'next';
import Breadcrumbs from '@/components/Breadcrumbs';
import CalendarClient from '@/components/CalendarClient';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';
import { absoluteUrl } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = getDict(locale);
  const canonical = absoluteUrl(localePath(locale, '/calendar'));
  // Plain title: the root layout's template adds "— EventBeacon" once.
  const title = dict.calendarTitle;
  return {
    title,
    description: 'See how many events are on each day near you, and browse day by day.',
    alternates: { canonical: localePath(locale, '/calendar') },
    openGraph: {
      title: `${title} — EventBeacon`,
      url: canonical,
      images: [
        {
          url: absoluteUrl('/og-image.png'),
          width: 1200,
          height: 630,
          alt: 'EventBeacon logo',
        },
      ],
    },
  };
}

export default async function CalendarPage() {
  const locale = await getLocale();
  const dict = getDict(locale);
  return (
    <main className="max-w-5xl mx-auto px-4 py-6">
      <Breadcrumbs
        locale={locale}
        items={[{ name: dict.home, href: localePath(locale, '/') }, { name: dict.navCalendar }]}
      />
      <h1 className="text-2xl font-bold mb-2">{dict.calendarTitle}</h1>
      <p className="text-stone-600 mb-6">{dict.calendarSubtitle}</p>
      <CalendarClient locale={locale} />
    </main>
  );
}

import type { Metadata } from 'next';
import Breadcrumbs from '@/components/Breadcrumbs';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';
import { absoluteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = getDict(locale);
  return {
    title: dict.faqTitle,
    description: 'How EventBeacon works: listing events, privacy, reporting problems, and contact.',
    alternates: { canonical: localePath(locale, '/faq') },
    openGraph: {
      title: dict.faqTitle,
      url: localePath(locale, '/faq'),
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

const GROUPS: { heading: string; faqs: { q: string; a: string }[] }[] = [
  {
    heading: 'What EventBeacon does',
    faqs: [
      {
        q: 'Is EventBeacon free?',
        a: "Yes — for everyone. Browsing is free, and listing a local event is free too. We don't sell tickets or take a cut of anything.",
      },
      {
        q: 'Do you sell tickets?',
        a: "No. Every event links to the organiser's own page, where you can book or find out more.",
      },
      {
        q: 'What kinds of events are listed?',
        a: 'Small, local, family-friendly events: markets, classes, meetups, sport, music, community days and similar. Every listing is checked by a person before it appears.',
      },
      {
        q: 'How do listings get on the site?',
        a: 'Three ways: people submit them (we review each one), organisers list them directly, and some come from public community calendars. Each listing shows its source.',
      },
    ],
  },
  {
    heading: 'Finding events',
    faqs: [
      {
        q: 'How do I search for my area?',
        a: "Type your town or postcode (like London, Austin or Melbourne) into the location box and pick from the list. 'Near me' is a quick option if your browser can share your location, but typing works everywhere.",
      },
      {
        q: 'Can I browse without typing?',
        a: 'Yes. Use the browse link under the location box to pick a country, then a state, then a town. There is also a month calendar that shows how many events are on each day.',
      },
      {
        q: 'What happens to events that are over?',
        a: 'They stay online for 90 days with an "Ended" label, then are removed. They never appear in upcoming lists or search results.',
      },
    ],
  },
  {
    heading: 'Privacy and your data',
    faqs: [
      {
        q: 'Do I need an account?',
        a: 'No. You can browse, search, save events and submit listings without an account.',
      },
      {
        q: 'Are my saved events private?',
        a: "Saved events are stored only on your device. We don't create an account for you or sync them anywhere.",
      },
      {
        q: 'What do you store about me?',
        a: 'As little as possible. The Privacy page lists exactly what is stored for each feature — and what we never do with it.',
      },
    ],
  },
  {
    heading: 'Problems and contact',
    faqs: [
      {
        q: 'Something looks wrong — how do I report it?',
        a: "Every event page has a 'Report this event' button. You can also use the form in the footer of any page.",
      },
      {
        q: 'How do I suggest an idea?',
        a: 'Use the "Report a problem / Suggest an idea" form in the footer of any page. Pick "Idea" and tell us what you would add.',
      },
      {
        q: 'How do I contact the team?',
        a: 'The Contact page has a short form. We read every message and reply when a reply is useful.',
      },
      {
        q: 'An event I submitted is not showing. Why?',
        a: 'New submissions wait for a quick check by our team — usually a day or two. If it was not approved, it did not meet the event rules: family-friendly, real, and not selling tickets here.',
      },
      {
        q: 'Can I remove my event?',
        a: 'Yes. Contact us with the event name and we will take it down.',
      },
    ],
  },
];

export default async function FaqPage() {
  const locale = await getLocale();
  const dict = getDict(locale);
  const heads = [dict.faqGroup1, dict.faqGroup2, dict.faqGroup3, dict.faqGroup4];
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: GROUPS.flatMap((g) =>
      g.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      }))
    ),
  };

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Breadcrumbs
        locale={locale}
        items={[{ name: dict.home, href: localePath(locale, '/') }, { name: dict.footerFaq }]}
      />
      <h1 className="text-3xl font-bold">{dict.faqTitle}</h1>
      {GROUPS.map((g, gi) => (
        <section key={g.heading} className="mt-8">
          <h2 className="text-xl font-semibold mb-3">{heads[gi] || g.heading}</h2>
          <div className="flex flex-col gap-4">
            {g.faqs.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold">{f.q}</h3>
                <p className="text-stone-700 mt-1">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

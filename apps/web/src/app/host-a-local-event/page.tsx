import type { Metadata } from 'next';
import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';
import { absoluteUrl } from '@/lib/site';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const canonical = absoluteUrl(localePath(locale, '/host-a-local-event'));
  return {
    title: 'Host a local event',
    description:
      'Why small local events matter, simple tips for running one, and a printable checklist.',
    alternates: { canonical: localePath(locale, '/host-a-local-event') },
    openGraph: {
      title: 'Host a local event — EventBeacon',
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

const CHECKLIST = [
  'Pick a public place anyone can reach — a park, library, hall or community room.',
  'Set a date and time (a couple of hours on a weekend morning works well).',
  'Write a short title and description people will understand at a glance.',
  'List it here free, and share the link with neighbours, groups and noticeboards.',
  'Bring whatever you need: sign-in sheet, name tags, water, a first-aid kit.',
  'Welcome people as they arrive — a friendly hello keeps first-timers coming back.',
  'Afterwards, thank everyone and note what to do differently next time.',
];

export default async function HostPage() {
  const locale = await getLocale();
  const dict = getDict(locale);
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <Breadcrumbs
        locale={locale}
        items={[{ name: dict.home, href: localePath(locale, '/') }, { name: dict.footerHost }]}
      />
      <h1 className="text-3xl font-bold">Host a local event</h1>

      <div className="mt-6 flex flex-col gap-4 text-stone-700">
        <p>
          Small local events are often the ones people remember. A market two streets away, a
          library workshop, a park run, a school fete — these are the events where you actually meet
          the people who live around you, without a long trip or a big ticket price.
        </p>
        <p>
          You don&apos;t need a big budget or a committee to run one. A public spot, a set time and
          a way for people to find you is enough. Some of the best-attended local events started
          with one person and a folding table.
        </p>
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-semibold mb-3">Simple tips for running one</h2>
        <ul className="flex flex-col gap-2 text-stone-700 list-disc list-inside">
          <li>
            <strong>Choose a public place</strong> — somewhere anyone can get to without permission
            or a key: a park, a library, a plaza, a community hall.
          </li>
          <li>
            <strong>Set a time</strong> — a fixed start and finish. Two hours on a Saturday morning
            is plenty for a first event.
          </li>
          <li>
            <strong>Share the link</strong> — list it here free, then post the link in local groups,
            on noticeboards, and with anyone who might come.
          </li>
          <li>
            <strong>Keep it welcoming</strong> — greet people as they arrive, make it easy to join
            in, and thank everyone for coming.
          </li>
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold mb-3">Printable checklist</h2>
        <div className="bg-white border border-stone-200 rounded-2xl p-5">
          <ul className="flex flex-col gap-2 text-stone-700">
            {CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="inline-block w-4 h-4 border border-stone-400 rounded mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-stone-400 mt-2">
          Tip: use your browser&apos;s Print function (Ctrl+P / Cmd+P) to print this checklist.
        </p>
      </section>

      <section className="mt-10 flex flex-col sm:flex-row gap-3">
        <a
          href="https://neighborlocal.community"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block px-6 py-3 rounded-full bg-[#C2571B] text-white font-semibold text-center hover:bg-[#a94a16]"
        >
          Create a local event on NeighborLocal
        </a>
        <Link
          href="/submit"
          className="inline-block px-6 py-3 rounded-full border border-stone-300 text-stone-700 font-medium text-center hover:bg-stone-50"
        >
          Submit an event (free, on this site)
        </Link>
      </section>

      <p className="text-sm text-stone-500 mt-6">
        Either way, listing is free. We review every submission before it appears, and we never sell
        tickets — people book and find details on the organiser&apos;s own page.
      </p>
    </main>
  );
}

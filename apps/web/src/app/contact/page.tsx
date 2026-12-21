import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import ContactForm from '@/components/ContactForm';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';

export default async function ContactPage() {
  const locale = await getLocale();
  const dict = getDict(locale);

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <Breadcrumbs
        locale={locale}
        items={[{ name: dict.home, href: localePath(locale, '/') }, { name: dict.footerContact }]}
      />
      <h1 className="text-3xl font-bold">Contact</h1>
      <p className="text-stone-600 mt-2 mb-6">
        Questions, corrections or kind words — we read everything.
      </p>

      <section className="mb-8 bg-white border border-stone-200 rounded-2xl p-5">
        <h2 className="text-xl font-semibold">What to contact us about</h2>
        <ul className="mt-3 flex flex-col gap-3 text-stone-700">
          <li>
            <strong>Suggest an event.</strong> Know about a market, class or community day that
            isn&apos;t listed? Send it in through the{' '}
            <Link href={localePath(locale, '/submit')} className="text-[#C2571B] underline">
              submit form
            </Link>{' '}
            and we&apos;ll review it.
          </li>
          <li>
            <strong>Report a wrong event.</strong> If a date, venue or price is wrong, open the
            event page and use <em>Report event</em>, or send us the link with what needs fixing.
          </li>
          <li>
            <strong>Organiser questions.</strong> Listing, editing or removing your own events, or
            correcting your organiser details? Tell us which event and what to change.
          </li>
          <li>
            <strong>Privacy.</strong> Ask what data we hold about you or how to have it removed.
            Our{' '}
            <Link href={localePath(locale, '/privacy')} className="text-[#C2571B] underline">
              privacy policy
            </Link>{' '}
            explains what we store.
          </li>
        </ul>
        <p className="mt-4 text-sm text-stone-500">
          We usually reply within a day or two. Prefer email? Write to{' '}
          <a className="underline" href="mailto:support@localeventfinder.community">
            support@localeventfinder.community
          </a>
          .
        </p>
      </section>

      <h2 className="text-xl font-semibold mb-3">Send us a message</h2>
      <ContactForm />
    </main>
  );
}

import Breadcrumbs from '@/components/Breadcrumbs';
import { getLocale } from '@/lib/locale';
import { getDict, localePath } from '@/lib/i18n';

export const metadata = {
  title: 'Privacy Policy',
  description: 'What EventBeacon stores, what it never does, and how to contact us.',
  alternates: { canonical: '/privacy' },
};

export default async function PrivacyPage() {
  const locale = await getLocale();
  const dict = getDict(locale);
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <Breadcrumbs
        locale={locale}
        items={[{ name: dict.home, href: localePath(locale, '/') }, { name: dict.footerPrivacy }]}
      />
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <div className="mt-6 flex flex-col gap-4 text-stone-700">
        <p>We keep things simple: we collect as little as possible.</p>
        <p>
          <strong>What we collect.</strong> If you submit an event, report a listing, or send us
          feedback, we store what you type (including an optional email address) so we can review
          and respond. We also store a rough IP address with submissions to rate-limit spam.
        </p>
        <p>
          <strong>Saved events.</strong> Events you save are stored only in your own browser. We
          never see them and they aren&apos;t linked to any account.
        </p>
        <p>
          <strong>Location.</strong> If you use &quot;Near me&quot;, your browser shares your
          location with the site to find nearby events. We use it only to show events near you. We
          don&apos;t store it and we never sell it. The suburb or postcode you type when you sign up
          for the weekly email is used only to pick the events we send you.
        </p>
        <p>
          <strong>Weekend events emails.</strong> If you sign up for the weekly events email, we
          store your email address, the suburb or postcode you picked, and the dates you signed up
          and (if you later leave) unsubscribed. We use this only to send you the weekly list for
          your area. Every email includes an unsubscribe link, and you can also unsubscribe via the
          link at the bottom of any email. We don&apos;t share or sell this list.
        </p>
        <p>
          <strong>What we don&apos;t do.</strong> We don&apos;t sell your data, and you don&apos;t
          need an account to use the site. If ads are shown, they are served by Google and its
          partners as described under &quot;Advertising and cookies&quot; below.
        </p>

        <h2 className="text-xl font-semibold text-stone-900 mt-4">Advertising and cookies</h2>
        <p>
          This site may show advertising, for example Google AdSense. Advertising is how a free
          directory like this one can keep running.
        </p>
        <p>
          Third-party vendors, including Google, use cookies (and similar technologies) to serve ads
          based on a person&apos;s prior visits to this site or other sites.
        </p>
        <p>
          Google&apos;s use of advertising cookies enables it and its partners to serve ads based on
          visits to this site and/or other sites on the Internet.
        </p>
        <p>
          You can opt out of personalised advertising by visiting{' '}
          <a
            className="underline"
            href="https://adssettings.google.com"
            rel="noopener noreferrer"
            target="_blank"
          >
            Google Ads Settings
          </a>
          , and you can opt out of some third-party vendors&apos; use of cookies for personalised
          advertising at{' '}
          <a
            className="underline"
            href="https://www.aboutads.info/choices/"
            rel="noopener noreferrer"
            target="_blank"
          >
            aboutads.info/choices
          </a>{' '}
          (
          <a
            className="underline"
            href="https://optout.networkadvertising.org"
            rel="noopener noreferrer"
            target="_blank"
          >
            optout.networkadvertising.org
          </a>{' '}
          also works). Google explains this further in{' '}
          <a
            className="underline"
            href="https://policies.google.com/technologies/partner-sites"
            rel="noopener noreferrer"
            target="_blank"
          >
            How Google uses information from sites or apps that use our services
          </a>
          .
        </p>
        <p>
          You can also block or delete cookies in your browser settings. If you do, some features
          &mdash; such as saved items &mdash; may work less well.
        </p>

        <h3 className="text-lg font-semibold text-stone-900">Cookies and similar technologies</h3>
        <ul className="list-disc pl-5 flex flex-col gap-2">
          <li>
            <strong>Saved settings and favourites.</strong> These stay in your own browser: a{' '}
            <code>eb_locale</code> cookie that remembers your language for a year, the events you
            save, your larger-text setting, and the last place you searched. Reporting a listing
            also stores a random id in your browser so we can count separate reports without
            accounts.
          </li>
          <li>
            <strong>Analytics.</strong> The site is served through Cloudflare, which gives us
            privacy-respecting, cookieless traffic statistics. It doesn&apos;t use cookies and
            doesn&apos;t build a profile of you across other sites.
          </li>
          <li>
            <strong>Advertising.</strong> If ads are shown, Google and its ad partners may set
            cookies so they can serve and measure ads, as described above.
          </li>
          <li>
            <strong>Signing in.</strong> Only if you create an account: a session cookie keeps you
            signed in until you sign out.
          </li>
        </ul>

        <h3 className="text-lg font-semibold text-stone-900">
          Visitors in the EEA, UK and Switzerland
        </h3>
        <p>
          Where the law requires it, advertising and cookies are only used after you give your
          consent.
        </p>

        <p>
          <strong>Contact.</strong> Email{' '}
          <a className="underline" href="mailto:support@localeventfinder.community">
            support@localeventfinder.community
          </a>{' '}
          or use the form on our{' '}
          <a className="underline" href="/contact">
            Contact
          </a>{' '}
          page to ask about data we hold about you.
        </p>
        <p className="text-sm text-stone-500">Last updated: 13 December 2026</p>
      </div>
    </main>
  );
}

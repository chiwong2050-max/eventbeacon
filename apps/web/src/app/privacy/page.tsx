export const metadata = {
  title: 'Privacy Policy',
  description: 'What EventBeacon stores, what it never does, and how to contact us.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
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
          location with the site to find nearby events. We use it only for that search — we
          don&apos;t store it.
        </p>
        <p>
          <strong>Weekend events emails.</strong> If you sign up for the weekly events email, we
          store your email address, the suburb or postcode you picked, and the dates you signed up
          and (if you later leave) unsubscribed. We use this only to send you the weekly list for
          your area. Every email includes an unsubscribe link, and you can also unsubscribe via the
          link at the bottom of any email. We don&apos;t share or sell this list.
        </p>
        <p>
          <strong>What we don&apos;t do.</strong> We don&apos;t sell your data, run advertising
          trackers, or require an account.
        </p>
        <p>
          <strong>Contact.</strong> To ask about data we hold about you, use the form on our Contact
          page.
        </p>
      </div>
    </main>
  );
}

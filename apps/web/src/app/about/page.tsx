export const metadata = {
  title: 'About',
  description: 'What EventBeacon is, how listings work, and how we keep it free and local.',
  alternates: { canonical: '/about' },
  openGraph: { title: 'About EventBeacon', url: '/about' },
};

export default function AboutPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold">About EventBeacon</h1>
      <div className="mt-6 flex flex-col gap-4 text-stone-700">
        <p>
          EventBeacon is a free directory of local events — markets, classes, meetups, sport, music,
          community days and workshops. We help you find what&apos;s on near you, with a gentle
          nudge toward small, community-run events close to home.
        </p>
        <p>
          We are a directory, not a ticket seller. Every listing links to the organiser&apos;s own
          page, with a clear credit to where the listing came from. Listings are reviewed by people,
          and we only publish real, family-friendly events.
        </p>
        <p>
          We show honest numbers only. When we say an area has 12 events listed, that&apos;s the
          real count from our database — no padding, no invented popularity.
        </p>
      </div>
    </main>
  );
}

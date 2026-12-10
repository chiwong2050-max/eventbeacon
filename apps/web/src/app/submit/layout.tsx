import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Submit an event — free',
  description:
    'List your local event free. Reviewed by our team, linked to your own page, no tickets sold here.',
  alternates: { canonical: '/submit' },
  robots: { index: true, follow: true },
};

export default function SubmitLayout({ children }: { children: React.ReactNode }) {
  return children;
}

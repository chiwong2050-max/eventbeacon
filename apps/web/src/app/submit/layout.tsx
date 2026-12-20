import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site';

const title = 'Submit an event — free';
const description =
  'List your local event free. Reviewed by our team, linked to your own page, no tickets sold here.';
const image = absoluteUrl('/og-image.png');

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/submit' },
  openGraph: {
    title: `${title} — EventBeacon`,
    description,
    url: '/submit',
    images: [{ url: image, width: 1200, height: 630, alt: 'EventBeacon logo' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} — EventBeacon`,
    images: [{ url: image, alt: 'EventBeacon logo' }],
  },
  robots: { index: true, follow: true },
};

export default function SubmitLayout({ children }: { children: React.ReactNode }) {
  return children;
}

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Saved events',
  description: 'Events you saved on this device.',
  alternates: { canonical: '/saved' },
  robots: { index: false },
};

export default function SavedLayout({ children }: { children: React.ReactNode }) {
  return children;
}

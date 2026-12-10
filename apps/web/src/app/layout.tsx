import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import './global.css';
import { Providers } from './providers';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { SITE_URL } from '@/lib/site';
import { LOCALES, isLocale, dirFor, type Locale } from '@/lib/i18n';

// Read the locale from the request path (set by middleware) so the <html>
// lang/dir attributes and hreflang tags are server-rendered.
function localeFromHeaders(): Locale {
  const h = headers();
  const pathname = h.get('x-invoke-path') || h.get('x-middleware-pathname') || '';
  const first = pathname.split('/').filter(Boolean)[0] || '';
  return isLocale(first) ? first : 'en';
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'EventBeacon — Find events near you',
    template: '%s — EventBeacon',
  },
  description:
    'A free directory of local events: markets, classes, meetups, sport, music and community days. We link to organisers — we never sell tickets.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'EventBeacon',
    url: SITE_URL,
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: '/favicon.png',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const locale = localeFromHeaders();
  const dir = dirFor(locale);
  const siteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'EventBeacon',
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/events?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'EventBeacon',
    url: SITE_URL,
    description:
      'A free directory of local events. We link to the organiser page — we never sell tickets.',
  };
  return (
    <html lang={locale} dir={dir}>
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css"
        />
        {/* hreflang tags: one per locale plus x-default */}
        {LOCALES.map((l) => (
          <link key={l} rel="alternate" hrefLang={l} href={`${SITE_URL}/${l}`} />
        ))}
        <link rel="alternate" hrefLang="x-default" href={SITE_URL} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify([siteJsonLd, orgJsonLd]) }}
        />
      </head>
      <body className="bg-[#FAF7F2] text-stone-900 min-h-screen flex flex-col">
        {/* Skip link: first thing keyboard users reach */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:text-stone-900 focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg focus:border focus:border-[#C2571B]"
        >
          Skip to content
        </a>
        <Providers>
          <SiteHeader />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </Providers>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('eb_larger_text')==='1')document.documentElement.classList.add('larger-text')}catch(e){}`,
          }}
        />
      </body>
    </html>
  );
}

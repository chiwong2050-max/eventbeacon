import type { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import './global.css';
import { Providers } from './providers';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { SITE_URL, absoluteUrl } from '@/lib/site';
import { LOCALES, isCompleteLocale, getDict, dirFor } from '@/lib/i18n';
import { getLocaleInfo } from '@/lib/locale';
import { getSisterApps } from '@/lib/sister-apps';

// Tint mobile browser UI with the EventBeacon brand colour.
export const viewport: Viewport = {
  themeColor: '#C2571B',
};

// Read the locale (and the locale-stripped path) from the request headers set
// by proxy.ts, so <html lang/dir>, canonical and hreflang are server-rendered.
export async function generateMetadata(): Promise<Metadata> {
  const { locale, path } = await getLocaleInfo();
  const dict = getDict(locale);
  const clean = path && path !== '/' ? path : '';
  const canonicalPath = `${locale === 'en' ? '' : `/${locale}`}${clean}` || '/';
  const canonical = `${SITE_URL}${canonicalPath}`;

  // hreflang: one alternate per language whose dictionary is complete. Each one
  // points at the same page in that language (e.g. /es/events), not just /es.
  const languages: Record<string, string> = {};
  for (const l of LOCALES) {
    if (isCompleteLocale(l)) languages[l] = `${l === 'en' ? '' : `/${l}`}${clean}` || '/';
  }
  languages['x-default'] = clean || '/';

  // Shared social image: shown on every page that doesn't supply its own.
  const siteImage = absoluteUrl('/og-image.png');

  // Keep the existing English homepage title unchanged; give other languages
  // their own translated title (used for <title> and og:title).
  const homeTitle =
    locale === 'en'
      ? 'EventBeacon — Find events near you'
      : `${dict.homeTitle} — EventBeacon`;

  // English keeps the original meta description; other languages reuse the
  // translated homepage intro from the dictionary so inner pages inherit it too.
  const description =
    locale === 'en'
      ? 'A free directory of local events: markets, classes, meetups, sport, music and community days. We link to organisers — we never sell tickets.'
      : dict.homeIntro;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: homeTitle,
      template: '%s — EventBeacon',
    },
    description,
    alternates: { canonical: canonicalPath, languages },
    openGraph: {
      type: 'website',
      siteName: 'EventBeacon',
      url: canonical,
      title: homeTitle,
      description,
      images: [{ url: siteImage, width: 1200, height: 630, alt: 'EventBeacon logo' }],
    },
    twitter: { card: 'summary_large_image', images: [{ url: siteImage, alt: 'EventBeacon logo' }] },
    icons: {
      icon: '/favicon.png',
      apple: '/apple-touch-icon.png',
    },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale } = await getLocaleInfo();
  const sisters = await getSisterApps();
  const dict = getDict(locale);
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
          {dict.skipToContent}
        </a>
        <Providers>
          <SiteHeader locale={locale} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter locale={locale} sisters={sisters} />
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

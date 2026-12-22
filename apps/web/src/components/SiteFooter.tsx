'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { getDict, localePath, isLocale, LOCALES, LOCALE_NAMES, type Locale } from '@/lib/i18n';

export default function SiteFooter({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const dict = getDict(locale);
  // The path without its language prefix, so the language links point at this
  // same page in each language (and are crawlable <a> links, not just hreflang).
  const segments = pathname.split('/').filter(Boolean);
  const rest = segments[0] && isLocale(segments[0]) ? `/${segments.slice(1).join('/')}` : pathname;
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, email, page_url: pathname, kind: 'feedback' }),
      });
      if (!res.ok) throw new Error('send failed');
      setState('sent');
      setMessage('');
      setEmail('');
    } catch {
      setState('error');
    }
  }

  return (
    <footer className="mt-12 border-t border-stone-200 bg-stone-50">
      <div className="max-w-5xl mx-auto px-4 py-8 grid gap-8 md:grid-cols-2">
        <div>
          <p className="font-semibold mb-2">{dict.footerReportTitle}</p>
          {state === 'sent' ? (
            <p className="text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
              {dict.footerThanks}
            </p>
          ) : (
            <form onSubmit={send} className="flex flex-col gap-2 max-w-md">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                placeholder={dict.footerReportPlaceholder}
                className="border border-stone-300 rounded-lg px-3 py-2 text-sm min-h-[70px]"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={dict.footerEmailPlaceholder}
                className="border border-stone-300 rounded-lg px-3 py-2 text-sm"
              />
              {state === 'error' && <p className="text-red-600 text-sm">{dict.footerError}</p>}
              <button
                type="submit"
                disabled={state === 'sending'}
                className="self-start text-sm px-4 py-2 rounded-full border border-stone-300 hover:bg-white disabled:opacity-50"
              >
                {state === 'sending' ? dict.footerSending : dict.footerSend}
              </button>
            </form>
          )}
        </div>
        <div className="text-sm text-stone-600 flex flex-col gap-2">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href={localePath(locale, '/about')} className="hover:underline">
              {dict.footerAbout}
            </Link>
            <Link href={localePath(locale, '/faq')} className="hover:underline">
              {dict.footerFaq}
            </Link>
            <Link href={localePath(locale, '/terms')} className="hover:underline">
              {dict.footerTerms}
            </Link>
            <Link href={localePath(locale, '/privacy')} className="hover:underline">
              {dict.footerPrivacy}
            </Link>
            <Link href={localePath(locale, '/contact')} className="hover:underline">
              {dict.footerContact}
            </Link>
            <Link href={localePath(locale, '/submit')} className="hover:underline">
              {dict.footerSubmit}
            </Link>
            <Link href={localePath(locale, '/host-a-local-event')} className="hover:underline">
              {dict.footerHost}
            </Link>
            {/* Served by our own server as static pages, so a plain link, not a route. */}
            <a href="/cards/" className="hover:underline">
              Cards
            </a>
          </div>
          <p>{dict.footerBlurb}</p>
          <nav aria-label={dict.languageAria} className="flex flex-wrap gap-x-3 gap-y-1">
            {LOCALES.map((l) => (
              <Link
                key={l}
                href={localePath(l, rest || '/')}
                hrefLang={l}
                className={l === locale ? 'font-semibold text-stone-800' : 'hover:underline'}
              >
                {LOCALE_NAMES[l]}
              </Link>
            ))}
          </nav>
          <p>© {new Date().getFullYear()} EventBeacon · localeventfinder.community</p>
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-4 pb-8">
        <p className="text-sm font-semibold mb-2">Related Apps</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
          <a
            href="https://neighborlocal.community"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            LocalHive
          </a>
          <a
            href="https://kindnessnearme.org"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            KindnessNearMe
          </a>
          <a
            href="https://listnear.app"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            ListNear
          </a>
          <a
            href="https://dealpass.app"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            DealPass
          </a>
        </div>
      </div>
    </footer>
  );
}

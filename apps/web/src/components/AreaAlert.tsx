'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { getDict, localePath, type Locale } from '@/lib/i18n';

// "My Cities" is a browser-only list — nothing is sent anywhere and no account is
// needed, so a visitor can save an area (or a category) without giving an email.
const STORE_KEY = 'eb_my_cities';

type SavedCity = { label: string; path: string };

function readCities(): SavedCity[] {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter(
      (c): c is SavedCity => !!c && typeof c === 'object' && typeof (c as SavedCity).path === 'string'
    );
  } catch {
    return [];
  }
}

type Props = {
  locale: Locale;
  /** City or category name shown in the heading. */
  label: string;
  /** Canonical area path, e.g. /events-in/spain/catalonia/barcelona (city alerts). */
  placePath?: string;
  /** Category slug, e.g. music-and-arts (category alerts). */
  categorySlug?: string;
  /** City name, saved in the legacy suburb column for city alerts. */
  suburb?: string | null;
};

export default function AreaAlert({ locale, label, placePath, categorySlug, suburb }: Props) {
  const dict = getDict(locale);
  const target = placePath || (categorySlug ? `/events/${categorySlug}` : null);

  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState(''); // honeypot: humans never see or fill this
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  // Read the browser-only list after mount so the server and client markup match.
  useEffect(() => {
    if (target) setSaved(readCities().some((c) => c.path === target));
  }, [target]);

  function toggleSaved() {
    if (!target) return;
    const list = readCities().filter((c) => c.path !== target);
    const next = saved ? list : [...list, { label, path: target }];
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      // Storage blocked (private mode): keep the button working for this page view.
    }
    setSaved(!saved);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          consent: true,
          website,
          suburb: suburb || null,
          place_slug: placePath || null,
          category: categorySlug || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || dict.newsletterFailed);
      setState('sent');
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : dict.newsletterFailed);
    }
  }

  return (
    <div className="mt-5 bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5">
      <p className="font-semibold text-stone-800">Get free weekly events in {label}</p>

      {state === 'sent' ? (
        <p className="flex items-center gap-2 text-green-800 mt-2">
          <Check size={18} className="shrink-0" />
          <span>
            {dict.signupDone} {dict.signupDoneNote} {label}.
          </span>
        </p>
      ) : (
        <form onSubmit={submit} className="mt-3 flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={dict.emailPlaceholder}
            className="flex-1 border border-stone-300 rounded-lg px-3 py-2 bg-white"
          />
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          <button
            type="submit"
            disabled={state === 'sending'}
            className="px-5 py-2 rounded-full bg-[#C2571B] text-white text-sm font-medium hover:bg-[#a94a16] disabled:opacity-50"
          >
            {state === 'sending' ? dict.signingUp : dict.signupFree}
          </button>
        </form>
      )}

      {state === 'error' && <p className="text-sm text-red-600 mt-2">{error}</p>}

      <p className="text-xs text-stone-600 mt-2">
        {dict.consentLine}{' '}
        <Link href={localePath(locale, '/privacy')} className="underline">
          {dict.footerPrivacy}
        </Link>
      </p>

      {target && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSaved}
            className="text-sm px-4 py-2 rounded-full border border-stone-300 bg-white hover:bg-stone-50"
          >
            {saved ? 'Saved to My Cities ✓' : 'Save to My Cities'}
          </button>
          {saved && (
            <span className="text-xs text-stone-500">
              Only in this browser — no email needed. Press again to remove.
            </span>
          )}
        </div>
      )}
    </div>
  );
}

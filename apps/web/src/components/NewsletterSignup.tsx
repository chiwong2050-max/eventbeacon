'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import LocationPicker, { recallPlace } from '@/components/LocationPicker';
import type { Place } from '@/lib/events';

export default function NewsletterSignup() {
  const [email, setEmail] = useState('');
  const [place, setPlace] = useState<Place | null>(null);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  // Pre-fill the last used place on mount.
  useState(() => {
    const last = recallPlace();
    if (last) setPlace(last.place);
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) {
      setError('Please tick the consent box to sign up.');
      return;
    }
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          consent,
          suburb: place?.suburb || null,
          postcode: place?.postcode || null,
          latitude: place?.latitude ?? null,
          longitude: place?.longitude ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sending failed');
      setState('sent');
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : 'Sending failed. Please try again.');
    }
  }

  if (state === 'sent') {
    return (
      <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-green-100 mb-2">
          <Check size={20} className="text-green-700" />
        </div>
        <p className="font-semibold text-stone-800">You&apos;re on the list!</p>
        <p className="text-sm text-stone-600 mt-1">
          We&apos;ll email you a weekly list of free events near {place ? place.suburb : 'you'} once
          it&apos;s ready.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col gap-3"
    >
      <p className="font-semibold text-stone-800">Weekend events near me</p>
      <p className="text-sm text-stone-600 -mt-2">
        Get a free weekly email with what&apos;s on near you.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="flex-1 border border-stone-300 rounded-lg px-3 py-2"
        />
        <div className="flex-1">
          <LocationPicker
            value={place ? `${place.suburb} ${place.postcode || ''}`.trim() : ''}
            onChange={(p) => setPlace(p)}
          />
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm text-stone-700">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1"
        />
        <span>Send me a weekly list of events near me. I can unsubscribe any time.</span>
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={state === 'sending'}
        className="self-start px-5 py-2 rounded-full bg-[#C2571B] text-white text-sm font-medium hover:bg-[#a94a16] disabled:opacity-50"
      >
        {state === 'sending' ? 'Signing up…' : 'Sign up free'}
      </button>
    </form>
  );
}

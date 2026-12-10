'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

export default function SiteFooter() {
  const pathname = usePathname();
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
          <p className="font-semibold mb-2">Report a problem / Suggest an idea</p>
          {state === 'sent' ? (
            <p className="text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
              Thanks — your message was sent. We read every one.
            </p>
          ) : (
            <form onSubmit={send} className="flex flex-col gap-2 max-w-md">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                placeholder="What did you find, or what should we add?"
                className="border border-stone-300 rounded-lg px-3 py-2 text-sm min-h-[70px]"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email (optional)"
                className="border border-stone-300 rounded-lg px-3 py-2 text-sm"
              />
              {state === 'error' && (
                <p className="text-red-600 text-sm">Sending failed. Please try again.</p>
              )}
              <button
                type="submit"
                disabled={state === 'sending'}
                className="self-start text-sm px-4 py-2 rounded-full border border-stone-300 hover:bg-white disabled:opacity-50"
              >
                {state === 'sending' ? 'Sending...' : 'Send'}
              </button>
            </form>
          )}
        </div>
        <div className="text-sm text-stone-600 flex flex-col gap-2">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/about" className="hover:underline">
              About
            </Link>
            <Link href="/faq" className="hover:underline">
              FAQ
            </Link>
            <Link href="/terms" className="hover:underline">
              Terms
            </Link>
            <Link href="/privacy" className="hover:underline">
              Privacy
            </Link>
            <Link href="/contact" className="hover:underline">
              Contact
            </Link>
            <Link href="/submit" className="hover:underline">
              Submit an event
            </Link>
            <Link href="/host-a-local-event" className="hover:underline">
              Host a local event
            </Link>
          </div>
          <p>
            EventBeacon is a free directory of local events. We link to the organiser&apos;s page —
            we never sell tickets.
          </p>
          <p>© 2023 EventBeacon · localeventfinder.community</p>
        </div>
      </div>
    </footer>
  );
}

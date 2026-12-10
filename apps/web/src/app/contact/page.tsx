'use client';

import { useState } from 'react';

export default function ContactPage() {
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
        body: JSON.stringify({ message, email, kind: 'feedback', page_url: '/contact' }),
      });
      if (!res.ok) throw new Error();
      setState('sent');
    } catch {
      setState('error');
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold">Contact</h1>
      <p className="text-stone-600 mt-2 mb-6">
        Questions, corrections or kind words — we read everything.
      </p>
      {state === 'sent' ? (
        <p className="text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
          Thanks — your message was sent. We&apos;ll get back to you if you left an email.
        </p>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-3 max-w-md">
          <textarea
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Your message"
            className="border border-stone-300 rounded-lg px-3 py-2 min-h-[110px]"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email (optional)"
            className="border border-stone-300 rounded-lg px-3 py-2"
          />
          {state === 'error' && (
            <p className="text-red-600 text-sm">Sending failed. Please try again.</p>
          )}
          <button
            type="submit"
            disabled={state === 'sending'}
            className="self-start px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16] disabled:opacity-50"
          >
            {state === 'sending' ? 'Sending...' : 'Send'}
          </button>
        </form>
      )}
    </main>
  );
}

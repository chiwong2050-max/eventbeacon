'use client';

import { useEffect, useState } from 'react';

export default function UnsubscribePage() {
  const [state, setState] = useState<'working' | 'done' | 'error'>('working');

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token');
    if (!token) {
      setState('error');
      return;
    }
    fetch(`/api/newsletter?unsubscribe=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d) => setState(d.ok ? 'done' : 'error'))
      .catch(() => setState('error'));
  }, []);

  return (
    <main className="max-w-md mx-auto px-4 py-16 text-center">
      {state === 'working' && <p className="text-stone-600">Working…</p>}
      {state === 'done' && (
        <>
          <h1 className="text-2xl font-bold">You&apos;re unsubscribed</h1>
          <p className="text-stone-600 mt-2">
            You won&apos;t receive any more emails from us. If you change your mind, you can sign up
            again any time.
          </p>
        </>
      )}
      {state === 'error' && (
        <>
          <h1 className="text-2xl font-bold">Link not recognised</h1>
          <p className="text-stone-600 mt-2">
            This unsubscribe link looks broken or has already been used. If you keep getting emails,
            contact us and we&apos;ll sort it out.
          </p>
        </>
      )}
    </main>
  );
}

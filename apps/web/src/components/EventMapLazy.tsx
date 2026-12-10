'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { getDict, type Locale } from '@/lib/i18n';
import type { Props } from './EventMap';

// Leaflet touches `window` as soon as it loads, which breaks server rendering.
// Load the map only in the browser.
const EventMap = dynamic(() => import('./EventMap'), { ssr: false });

export default function EventMapLazy({ locale = 'en', ...rest }: Props) {
  const dict = getDict(locale);
  return (
    <Suspense
      fallback={
        <div className="w-full h-72 rounded-xl bg-stone-100" aria-label={dict.mapLoading} />
      }
    >
      <EventMap {...rest} locale={locale} />
    </Suspense>
  );
}

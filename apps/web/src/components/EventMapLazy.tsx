'use client';

import dynamic from 'next/dynamic';

// Leaflet touches `window` as soon as it loads, which breaks server rendering.
// Load the map only in the browser.
const EventMap = dynamic(() => import('./EventMap'), {
  ssr: false,
  loading: () => <div className="w-full h-72 rounded-xl bg-stone-100" aria-label="Loading map" />,
});

export default EventMap;

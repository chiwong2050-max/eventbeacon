'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { EventRow } from '@/lib/events';
import { getDict, type Dict, type Locale } from '@/lib/i18n';

export type Props = {
  events: EventRow[];
  center: { lat: number; lon: number } | null;
  onSearchArea?: (lat: number, lon: number) => void;
  locale?: Locale;
};

// Fix Leaflet's default icon paths under bundlers.
const pinIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function ZoomButtons({ dict }: { dict: Dict }) {
  const map = useMap();
  return (
    <div className="absolute right-2 top-2 z-[500] flex flex-col gap-1">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        aria-label={dict.mapZoomIn}
        className="w-8 h-8 bg-white border border-stone-300 rounded-lg shadow text-stone-700 text-lg leading-none"
      >
        +
      </button>
      <button
        type="button"
        onClick={() => map.zoomOut()}
        aria-label={dict.mapZoomOut}
        className="w-8 h-8 bg-white border border-stone-300 rounded-lg shadow text-stone-700 text-lg leading-none"
      >
        −
      </button>
    </div>
  );
}

function SearchAreaButton({
  onSearchArea,
  dict,
}: {
  onSearchArea: (lat: number, lon: number) => void;
  dict: Dict;
}) {
  const map = useMap();
  return (
    <button
      type="button"
      onClick={() => {
        const c = map.getCenter();
        onSearchArea(c.lat, c.lng);
      }}
      className="absolute left-1/2 -translate-x-1/2 top-2 z-[500] text-xs px-3 py-1.5 bg-white border border-stone-300 rounded-full shadow text-stone-700"
    >
      {dict.mapSearchArea}
    </button>
  );
}

// Real OpenStreetMap map. One finger scrolls the page; two fingers move the
// map (dragging disabled on touch). Pins capped at 100.
export default function EventMap({ events, center, onSearchArea, locale = 'en' }: Props) {
  const dict = getDict(locale);
  const [hint, setHint] = useState(true);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const hide = () => setHint(false);
    el.addEventListener('touchstart', hide, { once: true });
    el.addEventListener('mousedown', hide, { once: true });
    return () => {
      el.removeEventListener('touchstart', hide);
      el.removeEventListener('mousedown', hide);
    };
  }, []);

  // Never load more than 100 pins at once.
  const pins = events.filter((e) => e.latitude != null && e.longitude != null).slice(0, 100);
  const first = pins[0];
  const mapCenter: [number, number] = center
    ? [center.lat, center.lon]
    : first
      ? [first.latitude!, first.longitude!]
      : [-37.8136, 144.9631]; // Melbourne fallback
  const zoom = pins.length === 1 ? 14 : 11;

  return (
    <div ref={wrapRef} className="relative">
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        scrollWheelZoom={false}
        dragging={false}
        touchZoom={true}
        doubleClickZoom={true}
        zoomControl={false}
        style={{ height: 320, borderRadius: 16 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {pins.map((ev) => (
          <Marker key={ev.id} position={[ev.latitude!, ev.longitude!]} icon={pinIcon}>
            <Popup>
              <strong>{ev.title}</strong>
              <br />
              {ev.start_at.slice(0, 10)}
              <br />
              <Link href={`/event/${ev.slug}`} className="text-[#C2571B] underline">
                {dict.mapView}
              </Link>
            </Popup>
          </Marker>
        ))}
        <ZoomButtons dict={dict} />
        {onSearchArea && <SearchAreaButton onSearchArea={onSearchArea} dict={dict} />}
      </MapContainer>
      {hint && (
        <p className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs bg-white/90 rounded-full px-3 py-1 text-stone-600 shadow z-[500] pointer-events-none">
          {dict.mapTwoFingers}
        </p>
      )}
    </div>
  );
}

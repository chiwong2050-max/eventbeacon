'use client';

import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CATEGORIES, type EventRow } from '@/lib/events';

const pinIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function DraggablePin({
  position,
  onMove,
}: {
  position: [number, number];
  onMove: (lat: number, lon: number) => void;
}) {
  const markerRef = useRef<L.Marker>(null);
  const map = useMap();

  useEffect(() => {
    map.setView(position);
  }, [position, map]);

  useMapEvents({
    click(e) {
      onMove(e.latlng.lat, e.latlng.lng);
    },
  });

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={pinIcon}
      draggable
      eventHandlers={{
        dragend() {
          const ll = markerRef.current?.getLatLng();
          if (ll) onMove(ll.lat, ll.lng);
        },
      }}
    />
  );
}

type Props = {
  ev: EventRow;
  token: string;
  onClose: () => void;
  onSaved: () => void;
};

export default function EditEventModal({ ev, token, onClose, onSaved }: Props) {
  const [form, setForm] = useState({ ...ev });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key: string, value: unknown) => setForm((f) => ({ ...f, [key]: value }));

  async function save() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ action: 'edit-event', event: form }),
      });
      if (!res.ok) throw new Error('Save failed');
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  const inputCls = 'border border-stone-300 rounded-lg px-3 py-2 w-full text-sm';
  const hasPin = form.latitude != null && form.longitude != null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-auto">
      <div className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Edit event</h2>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 text-xl">
            ×
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="sm:col-span-2">
            <span className="text-xs font-medium text-stone-600">Title</span>
            <input
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label>
            <span className="text-xs font-medium text-stone-600">Starts</span>
            <input
              type="datetime-local"
              value={String(form.start_at).slice(0, 16)}
              onChange={(e) => set('start_at', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label>
            <span className="text-xs font-medium text-stone-600">Ends</span>
            <input
              type="datetime-local"
              value={form.end_at ? String(form.end_at).slice(0, 16) : ''}
              onChange={(e) => set('end_at', e.target.value || null)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label>
            <span className="text-xs font-medium text-stone-600">Category</span>
            <select
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
              className={`mt-1 ${inputCls}`}
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="text-xs font-medium text-stone-600">Venue</span>
            <input
              value={form.venue_name || ''}
              onChange={(e) => set('venue_name', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label>
            <span className="text-xs font-medium text-stone-600">Suburb</span>
            <input
              value={form.suburb || ''}
              onChange={(e) => set('suburb', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label>
            <span className="text-xs font-medium text-stone-600">Postcode</span>
            <input
              value={form.postcode || ''}
              onChange={(e) => set('postcode', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label>
            <span className="text-xs font-medium text-stone-600">State/Region</span>
            <input
              value={form.state_region || ''}
              onChange={(e) => set('state_region', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label>
            <span className="text-xs font-medium text-stone-600">Country</span>
            <input
              value={form.country || ''}
              onChange={(e) => set('country', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label className="sm:col-span-2">
            <span className="text-xs font-medium text-stone-600">Organiser page URL</span>
            <input
              value={form.source_url || ''}
              onChange={(e) => set('source_url', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label className="sm:col-span-2">
            <span className="text-xs font-medium text-stone-600">Description</span>
            <textarea
              value={form.description || ''}
              onChange={(e) => set('description', e.target.value)}
              className={`mt-1 ${inputCls} min-h-[80px]`}
            />
          </label>
        </div>

        {/* Map pin picker */}
        <div className="mt-4">
          <p className="text-xs font-medium text-stone-600 mb-2">
            Map pin (click to move, drag to fine-tune)
          </p>
          {hasPin ? (
            <MapContainer
              center={[form.latitude!, form.longitude!]}
              zoom={14}
              style={{ height: 240, borderRadius: 12 }}
              zoomControl={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <DraggablePin
                position={[form.latitude!, form.longitude!]}
                onMove={(lat, lon) => {
                  set('latitude', lat);
                  set('longitude', lon);
                }}
              />
            </MapContainer>
          ) : (
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 text-sm text-stone-500">
              No pin set. Add a latitude and longitude below, or type a suburb and save — the
              importer will geocode it.
              <div className="flex gap-2 mt-2">
                <input
                  value={form.latitude ?? ''}
                  onChange={(e) => set('latitude', e.target.value ? Number(e.target.value) : null)}
                  placeholder="Latitude"
                  className={inputCls}
                />
                <input
                  value={form.longitude ?? ''}
                  onChange={(e) => set('longitude', e.target.value ? Number(e.target.value) : null)}
                  placeholder="Longitude"
                  className={inputCls}
                />
              </div>
            </div>
          )}
        </div>

        {error && <p className="text-red-600 text-sm mt-3">{error}</p>}

        <div className="flex justify-end gap-2 mt-5">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-stone-300 text-sm"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="px-5 py-2 rounded-full bg-[#C2571B] text-white text-sm font-medium disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

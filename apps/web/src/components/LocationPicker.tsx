'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronRight, MapPin } from 'lucide-react';
import type { Place } from '@/lib/events';

type Props = {
  value: string;
  onChange: (place: Place | null, display: string) => void;
};

const LAST_KEY = 'eventbeacon_last_place';

export function rememberPlace(place: Place, display: string) {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify({ place, display }));
  } catch {
    // storage unavailable — no problem
  }
}

export function recallPlace(): { place: Place; display: string } | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function LocationPicker({ value, onChange }: Props) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Place | null>(null);
  const [geoError, setGeoError] = useState('');
  const [highlight, setHighlight] = useState(-1);
  const [browse, setBrowse] = useState<'closed' | 'countries' | 'states' | 'towns'>('closed');
  const [countries, setCountries] = useState<{ country: string; places: number }[]>([]);
  const [states, setStates] = useState<{ state_region: string; places: number }[]>([]);
  const [towns, setTowns] = useState<Place[]>([]);
  const [browseCountry, setBrowseCountry] = useState('');
  const [browseState, setBrowseState] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  // Type-ahead suggestions
  useEffect(() => {
    if (query.length < 2 || picked) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(query)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setResults(data.places || []);
      } catch {
        setResults([]);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [query, picked]);

  // Browse data
  useEffect(() => {
    if (browse === 'countries') {
      fetch('/api/places?browse=countries')
        .then((r) => r.json())
        .then((d) => setCountries(d.countries || []))
        .catch(() => setCountries([]));
    }
    if (browse === 'states' && browseCountry) {
      fetch(`/api/places?browse=states&q=${encodeURIComponent(browseCountry)}`)
        .then((r) => r.json())
        .then((d) => setStates(d.states || []))
        .catch(() => setStates([]));
    }
    if (browse === 'towns' && browseCountry && browseState) {
      fetch(
        `/api/places?browse=towns&country=${encodeURIComponent(browseCountry)}&state=${encodeURIComponent(browseState)}`
      )
        .then((r) => r.json())
        .then((d) => setTowns(d.towns || []))
        .catch(() => setTowns([]));
    }
  }, [browse, browseCountry, browseState]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
        setBrowse('closed');
      }
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  function pick(place: Place) {
    setPicked(place);
    const display = `${place.suburb} ${place.postcode || ''}`.trim();
    setQuery(display);
    setOpen(false);
    setBrowse('closed');
    setHighlight(-1);
    rememberPlace(place, display);
    onChange(place, display);
  }

  function nearMe() {
    if (!navigator.geolocation) {
      setGeoError(
        "Your browser can't share your location. Please type a suburb or postcode instead."
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoError('');
        setPicked(null);
        setQuery('');
        setBrowse('closed');
        onChange(
          {
            id: -1,
            suburb: 'Near me',
            state_region: null,
            country: '',
            postcode: null,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          },
          'Near me'
        );
      },
      () =>
        setGeoError(
          "We couldn't get your location — permission was blocked. Please type a suburb or postcode instead."
        ),
      { timeout: 8000 }
    );
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, results.length - 1));
      setOpen(true);
    } else if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, -1));
    } else if (e.key === 'Enter' && highlight >= 0 && results[highlight]) {
      e.preventDefault();
      pick(results[highlight]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setBrowse('closed');
    }
  }

  const showSuggestions = open && !picked && results.length > 0 && browse === 'closed';

  return (
    <div className="relative" ref={boxRef}>
      <label className="block text-xs font-medium text-stone-600 mb-1">
        Type a suburb or postcode and pick from the list
      </label>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPicked(null);
            setOpen(true);
            setBrowse('closed');
            onChange(null, e.target.value);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="e.g. Carlton 3053 · Ponsonby 1011 · Camden NW1 · Austin 78701"
          className="flex-1 border border-stone-300 rounded-lg px-3 py-2"
          role="combobox"
          aria-expanded={showSuggestions}
          aria-autocomplete="list"
          autoComplete="off"
        />
        <button
          type="button"
          onClick={nearMe}
          className="text-sm px-3 py-2 rounded-lg border border-stone-300 hover:bg-stone-50 whitespace-nowrap"
        >
          <MapPin size={14} className="inline mr-1 -mt-0.5" />
          Near me
        </button>
      </div>
      {geoError && <p className="text-xs text-red-600 mt-1">{geoError}</p>}

      {showSuggestions && (
        <ul
          className="absolute z-20 mt-1 w-full bg-white border border-stone-200 rounded-lg shadow-lg max-h-60 overflow-auto"
          role="listbox"
        >
          {results.map((p, i) => (
            <li key={p.id} role="option" aria-selected={i === highlight}>
              <button
                type="button"
                onClick={() => pick(p)}
                onMouseEnter={() => setHighlight(i)}
                className={`w-full text-left px-3 py-2 text-sm ${
                  i === highlight ? 'bg-amber-50' : ''
                }`}
              >
                {p.suburb}
                {p.state_region ? `, ${p.state_region}` : ''} {p.postcode || ''}{' '}
                <span className="text-stone-400">{p.country}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Hierarchical browse for people who prefer clicking */}
      <button
        type="button"
        onClick={() => {
          setBrowse(browse === 'closed' ? 'countries' : 'closed');
          setOpen(false);
        }}
        className="text-xs text-[#C2571B] underline mt-1.5"
      >
        Or browse by country → state → town
      </button>

      {browse !== 'closed' && (
        <div className="mt-2 border border-stone-200 rounded-xl bg-white p-3">
          {browse === 'countries' && (
            <ul className="flex flex-col gap-1">
              {countries.map((c) => (
                <li key={c.country}>
                  <button
                    type="button"
                    onClick={() => {
                      setBrowseCountry(c.country);
                      setBrowse('states');
                    }}
                    className="w-full flex items-center justify-between text-sm px-3 py-2 rounded-lg hover:bg-stone-50"
                  >
                    <span>{c.country}</span>
                    <ChevronRight size={14} className="text-stone-400" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {browse === 'states' && (
            <div>
              <button
                type="button"
                onClick={() => setBrowse('countries')}
                className="text-xs text-[#C2571B] underline mb-2"
              >
                ← All countries
              </button>
              <ul className="flex flex-col gap-1">
                {states.map((s) => (
                  <li key={s.state_region}>
                    <button
                      type="button"
                      onClick={() => {
                        setBrowseState(s.state_region);
                        setBrowse('towns');
                      }}
                      className="w-full flex items-center justify-between text-sm px-3 py-2 rounded-lg hover:bg-stone-50"
                    >
                      <span>{s.state_region}</span>
                      <ChevronRight size={14} className="text-stone-400" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {browse === 'towns' && (
            <div>
              <button
                type="button"
                onClick={() => setBrowse('states')}
                className="text-xs text-[#C2571B] underline mb-2"
              >
                ← {browseCountry}
              </button>
              <ul className="grid sm:grid-cols-2 gap-1 max-h-60 overflow-auto">
                {towns.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => pick(t)}
                      className="w-full text-left text-sm px-3 py-2 rounded-lg hover:bg-stone-50"
                    >
                      {t.suburb} {t.postcode || ''}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

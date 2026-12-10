'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { List, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import EventCard from './EventCard';
import EventMap from './EventMapLazy';
import { CATEGORIES, type EventRow } from '@/lib/events';
import { getDict, getUi, localePath, type Locale } from '@/lib/i18n';

type Props = {
  events: EventRow[];
  page: number;
  pages: number;
  center: { lat: number; lon: number } | null;
  countLine: string;
  hasLocation: boolean;
  distance: number;
  fewResults: boolean;
  locale?: Locale;
};

export default function ResultsClient(props: Props) {
  const { events, page, pages, center, countLine, hasLocation, distance, fewResults } = props;
  const locale = props.locale || 'en';
  const dict = getDict(locale);
  const ui = getUi(locale);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [view, setView] = useState<'list' | 'map'>('list');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const DATE_CHIPS = [
    { key: 'today', label: ui.dateToday },
    { key: 'weekend', label: ui.dateWeekend },
    { key: 'week', label: ui.dateWeek },
    { key: 'month', label: ui.dateMonth },
  ];

  const activeCats = (searchParams.get('cat') || '').split(',').filter(Boolean);
  const when = searchParams.get('when') || '';
  const on = searchParams.get('on') || '';
  const freeOnly = searchParams.get('free') === '1';
  const sort = searchParams.get('sort') || 'soonest';

  function pushParams(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === null || v === '') params.delete(k);
      else params.set(k, v);
    }
    params.delete('page'); // any filter change resets to page 1
    router.push(`${localePath(locale, '/events')}?${params.toString()}`);
  }

  function toggleCat(cat: string) {
    const next = activeCats.includes(cat)
      ? activeCats.filter((c) => c !== cat)
      : [...activeCats, cat];
    pushParams({ cat: next.join(',') || null });
  }

  const pageNumbers: number[] = [];
  for (let p = 1; p <= pages; p++) {
    if (p <= 3 || p > pages - 2 || Math.abs(p - page) <= 1) pageNumbers.push(p);
    else if (pageNumbers[pageNumbers.length - 1] !== -1) pageNumbers.push(-1);
  }

  function pageUrl(p: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(p));
    return `${localePath(locale, '/events')}?${params.toString()}`;
  }

  const hasActiveFilters =
    activeCats.length > 0 || freeOnly || when || on || (hasLocation && distance !== 10);

  const filterPanel = (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-medium text-stone-600 mb-1.5">{dict.filterCategory}</p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => toggleCat(c)}
              className={`text-sm px-3 py-1.5 rounded-full border ${
                activeCats.includes(c)
                  ? 'bg-[#C2571B] text-white border-[#C2571B]'
                  : 'border-stone-300 text-stone-700 hover:bg-stone-50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-stone-600 mb-1.5">{dict.filterWhen}</p>
        <div className="flex flex-wrap gap-2 items-center">
          {DATE_CHIPS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => pushParams({ when: when === c.key ? null : c.key, on: null })}
              className={`text-sm px-3 py-1.5 rounded-full border ${
                when === c.key
                  ? 'bg-[#C2571B] text-white border-[#C2571B]'
                  : 'border-stone-300 text-stone-700 hover:bg-stone-50'
              }`}
            >
              {c.label}
            </button>
          ))}
          <input
            type="date"
            value={on}
            onChange={(e) => pushParams({ on: e.target.value || null, when: null })}
            className="text-sm border border-stone-300 rounded-full px-3 py-1.5"
            aria-label={dict.pickDate}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={freeOnly}
            onChange={(e) => pushParams({ free: e.target.checked ? '1' : null })}
          />
          <span className="text-stone-700">{dict.filterFreeOnly}</span>
        </label>

        {hasLocation && (
          <label className="flex items-center gap-2 text-sm">
            <span className="text-stone-600">{dict.filterWithin}</span>
            <select
              value={distance}
              onChange={(e) => pushParams({ distance: e.target.value })}
              className="border border-stone-300 rounded-lg px-2 py-1.5"
            >
              {[1, 2, 5, 10, 25, 50].map((d) => (
                <option key={d} value={d}>
                  {d} km
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex items-center gap-2 text-sm">
          <span className="text-stone-600">{dict.sortLabel}</span>
          <select
            value={sort}
            onChange={(e) => pushParams({ sort: e.target.value })}
            className="border border-stone-300 rounded-lg px-2 py-1.5"
          >
            <option value="soonest">{dict.sortSoonest}</option>
            {hasLocation && <option value="nearest">{dict.sortNearest}</option>}
            <option value="az">{dict.sortAz}</option>
          </select>
        </label>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              const params = new URLSearchParams();
              if (searchParams.get('q')) params.set('q', searchParams.get('q')!);
              if (center) {
                params.set('lat', String(center.lat));
                params.set('lon', String(center.lon));
              }
              if (searchParams.get('place')) params.set('place', searchParams.get('place')!);
              router.push(`${localePath(locale, '/events')}?${params.toString()}`);
            }}
            className="text-sm text-[#C2571B] underline"
          >
            {dict.clearFilters}
          </button>
        )}
      </div>
    </div>
  );

  const resultsArea =
    view === 'map' ? (
      <EventMap events={events} center={center} locale={locale} />
    ) : events.length === 0 ? (
      <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center">
        <p className="text-stone-600">
          {dict.noEventsMatched}{' '}
          <Link href={localePath(locale, '/submit')} className="text-[#C2571B] underline">
            {dict.submitEvent}
          </Link>
          .
        </p>
      </div>
    ) : (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((ev) => (
          <EventCard key={ev.id} ev={ev} locale={locale} />
        ))}
      </div>
    );

  return (
    <div>
      {/* Mobile: collapsed filter bar. Desktop: always-visible panel. */}
      <div className="md:hidden mb-3">
        <button
          type="button"
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          className="w-full flex items-center justify-between border border-stone-300 rounded-xl px-4 py-2.5 bg-white text-sm"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal size={15} />
            {dict.filters}
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-[#C2571B]" aria-hidden="true" />
            )}
          </span>
          {filtersOpen ? <X size={15} /> : <span className="text-stone-400">{dict.show}</span>}
        </button>
        {filtersOpen && (
          <div className="border border-t-0 border-stone-300 rounded-b-xl bg-white p-4">
            {filterPanel}
          </div>
        )}
      </div>

      <div className="hidden md:block bg-white border border-stone-200 rounded-2xl p-4 mb-4">
        {filterPanel}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-base font-semibold text-stone-900">{countLine}</p>
        <div className="flex rounded-full border border-stone-300 overflow-hidden text-sm">
          <button
            onClick={() => setView('list')}
            className={`px-3 py-1.5 flex items-center gap-1 ${view === 'list' ? 'bg-[#C2571B] text-white' : 'bg-white'}`}
          >
            <List size={14} /> {dict.viewList}
          </button>
          <button
            onClick={() => setView('map')}
            className={`px-3 py-1.5 flex items-center gap-1 ${view === 'map' ? 'bg-[#C2571B] text-white' : 'bg-white'}`}
          >
            <MapIcon size={14} /> {dict.viewMap}
          </button>
        </div>
      </div>

      {resultsArea}

      {fewResults && view === 'list' && (
        <div className="text-center mt-6">
          <button
            type="button"
            onClick={() => pushParams({ distance: '50' })}
            className="px-5 py-2.5 rounded-full border border-[#C2571B] text-[#C2571B] font-medium hover:bg-amber-50"
          >
            {dict.showFurtherAway}
          </button>
        </div>
      )}

      {pages > 1 && (
        <nav className="flex flex-wrap justify-center items-center gap-1 mt-8" aria-label={dict.pagesLabel}>
          {pageNumbers.map((p, i) =>
            p === -1 ? (
              <span key={`gap-${i}`} className="px-2 text-stone-400">
                …
              </span>
            ) : p === page ? (
              <span key={p} className="px-3 py-1.5 rounded-lg bg-[#C2571B] text-white text-sm">
                {p}
              </span>
            ) : (
              <Link
                key={p}
                href={pageUrl(p)}
                className="px-3 py-1.5 rounded-lg border border-stone-300 text-sm hover:bg-stone-50"
              >
                {p}
              </Link>
            )
          )}
        </nav>
      )}
    </div>
  );
}

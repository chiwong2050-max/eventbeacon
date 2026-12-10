'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarPlus } from 'lucide-react';
import LocationPicker, { recallPlace } from '@/components/LocationPicker';
import EventCard from '@/components/EventCard';
import { getDict, type Locale } from '@/lib/i18n';
import { PAGE_SIZE, type EventRow, type Place } from '@/lib/events';

// 2020-06-01 was a Monday — the grid below is Monday-first.
const WEEK_START_UTC = Date.UTC(2020, 5, 1);
const DAY_MS = 24 * 60 * 60 * 1000;

function weekdayNames(locale: Locale, width: 'short' | 'long'): string[] {
  const fmt = new Intl.DateTimeFormat(locale, { weekday: width, timeZone: 'UTC' });
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(WEEK_START_UTC + i * DAY_MS)));
}

function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function monthLabel(locale: Locale, y: number, m: number): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

// Weekday of the 1st of the month, without using Date (0=Monday … 6=Sunday).
function firstWeekday(y: number, m: number): number {
  let Y = y;
  let M = m;
  if (M < 3) {
    M += 12;
    Y -= 1;
  }
  const K = Y % 100;
  const J = Math.floor(Y / 100);
  const h =
    (1 + Math.floor((13 * (M + 1)) / 5) + K + Math.floor(K / 4) + Math.floor(J / 4) + 5 * J) % 7;
  return (h + 5) % 7; // Zeller: 0=Saturday → convert to 0=Monday
}

// Build a month grid of days (Monday-first), padded with nulls.
function buildGrid(y: number, m: number): (number | null)[] {
  const daysInMonth = [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  const lead = firstWeekday(y, m);
  const cells: (number | null)[] = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function isoDay(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export default function CalendarClient({ locale = 'en' }: { locale?: Locale }) {
  const dict = getDict(locale);
  const weekdays = useMemo(() => weekdayNames(locale, 'short'), [locale]);
  // "Today" is only known after mount (avoids server/client mismatch).
  const [now, setNow] = useState<Date | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [month, setMonth] = useState<number | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [dayEvents, setDayEvents] = useState<EventRow[]>([]);
  const [dayTotal, setDayTotal] = useState(0);
  const [dayPage, setDayPage] = useState(1);
  const [dayLoading, setDayLoading] = useState(false);
  const [grid, setGrid] = useState<(number | null)[]>([]);
  const [label, setLabel] = useState('');
  const [dayLabel, setDayLabel] = useState('');
  const todayIso = now ? isoDay(now.getFullYear(), now.getMonth() + 1, now.getDate()) : '';

  // Restore last used place and set the starting month on mount.
  useEffect(() => {
    const t = new Date();
    setNow(t);
    setYear(t.getFullYear());
    setMonth(t.getMonth() + 1);
    const last = recallPlace();
    if (last) setPlace(last.place);
  }, []);

  // Build the month grid and label after mount (keeps SSR output stable).
  useEffect(() => {
    if (year === null || month === null) return;
    setGrid(buildGrid(year, month));
    setLabel(monthLabel(locale, year, month));
  }, [locale, year, month]);

  // Friendly label for the selected day (e.g. "Wednesday, 10 December").
  useEffect(() => {
    if (!selectedDay) {
      setDayLabel('');
      return;
    }
    const [y, m, d] = selectedDay.split('-').map(Number);
    setDayLabel(
      new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      }).format(new Date(Date.UTC(y, m - 1, d)))
    );
  }, [locale, selectedDay]);

  // Fetch month counts whenever month or place changes.
  useEffect(() => {
    if (year === null || month === null) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ month: `${year}-${String(month).padStart(2, '0')}` });
        if (place) {
          params.set('lat', String(place.latitude));
          params.set('lon', String(place.longitude));
        }
        const res = await fetch(`/api/calendar?${params.toString()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          const map: Record<string, number> = {};
          for (const d of data.days || []) map[d.day.slice(0, 10)] = d.count;
          setCounts(map);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) setCounts({});
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [year, month, place]);

  // Fetch the selected day's events (paged).
  useEffect(() => {
    if (!selectedDay) return;
    let cancelled = false;
    async function load() {
      setDayLoading(true);
      try {
        const params = new URLSearchParams({
          on: selectedDay,
          page: String(dayPage),
        });
        if (place) {
          params.set('lat', String(place.latitude));
          params.set('lon', String(place.longitude));
          params.set('distance', '25');
        }
        const res = await fetch(`/api/events?${params.toString()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setDayEvents(data.events || []);
          setDayTotal(data.total || 0);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setDayEvents([]);
          setDayTotal(0);
        }
      } finally {
        if (!cancelled) setDayLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedDay, dayPage, place]);

  function prevMonth() {
    setSelectedDay(null);
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  }
  function nextMonth() {
    setSelectedDay(null);
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  }
  function goToday() {
    setSelectedDay(null);
    if (now) {
      setYear(now.getFullYear());
      setMonth(now.getMonth() + 1);
    }
  }

  const dayPages = Math.max(1, Math.ceil(dayTotal / PAGE_SIZE));
  const dayPageNumbers: number[] = [];
  for (let p = 1; p <= dayPages; p++) {
    if (p <= 3 || p > dayPages - 2 || Math.abs(p - dayPage) <= 1) dayPageNumbers.push(p);
    else if (dayPageNumbers[dayPageNumbers.length - 1] !== -1) dayPageNumbers.push(-1);
  }

  // Subscribe link mirrors the current place filter.
  const subscribeParams = new URLSearchParams();
  if (place) {
    subscribeParams.set('lat', String(place.latitude));
    subscribeParams.set('lon', String(place.longitude));
    subscribeParams.set('distance', '25');
  }
  const subscribeUrl = `/api/feed/ics?${subscribeParams.toString()}`;

  const monthGrid = (
    <div className="bg-white border border-stone-200 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={prevMonth}
          aria-label={dict.previousMonth}
          className="p-2 rounded-lg border border-stone-300 hover:bg-stone-50"
        >
          <ChevronLeft size={16} />
        </button>
        <div className="flex items-center gap-2">
          <p className="font-semibold">{label}</p>
          <button
            type="button"
            onClick={goToday}
            className="text-xs px-2.5 py-1 rounded-full border border-stone-300 hover:bg-stone-50"
          >
            {dict.today}
          </button>
        </div>
        <button
          type="button"
          onClick={nextMonth}
          aria-label={dict.nextMonth}
          className="p-2 rounded-lg border border-stone-300 hover:bg-stone-50"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-stone-500 mb-1">
        {weekdays.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {grid.map((d, i) => {
          if (d === null) return <span key={`empty-${i}`} />;
          const iso = isoDay(year!, month!, d);
          const count = counts[iso] || 0;
          const isToday = iso === todayIso;
          const isSelected = iso === selectedDay;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => {
                setSelectedDay(iso);
                setDayPage(1);
              }}
              className={`relative aspect-square min-h-9 rounded-lg text-sm flex flex-col items-center justify-center ${
                isSelected
                  ? 'bg-[#C2571B] text-white'
                  : isToday
                    ? 'border border-[#C2571B] text-[#C2571B] font-semibold'
                    : count > 0
                      ? 'hover:bg-stone-100'
                      : 'text-stone-400'
              }`}
            >
              {d}
              {count > 0 && (
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${isSelected ? 'bg-white' : 'bg-[#C2571B]'}`}
                  aria-label={`${count} ${dict.eventPlural}`}
                />
              )}
            </button>
          );
        })}
      </div>
      {loading && <p className="text-xs text-stone-400 mt-2">{dict.loadingCounts}</p>}
    </div>
  );

  const dayList = (
    <div>
      {selectedDay ? (
        <>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">{dayLabel}</h2>
            <p className="text-sm text-stone-500">
              {dayTotal} {dayTotal === 1 ? dict.eventSingular : dict.eventPlural}
            </p>
          </div>
          {dayLoading ? (
            <p className="text-sm text-stone-400">{dict.loadingGeneric}</p>
          ) : dayEvents.length === 0 ? (
            <p className="text-sm text-stone-500 bg-white border border-stone-200 rounded-2xl p-6 text-center">
              {place ? `${dict.noEventsOnDayNear} ${place.suburb}.` : dict.noEventsOnDay}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {dayEvents.map((ev) => (
                <EventCard key={ev.id} ev={ev} locale={locale} />
              ))}
            </div>
          )}
          {dayPages > 1 && (
            <nav
              className="flex flex-wrap justify-center items-center gap-1 mt-6"
              aria-label={dict.pagesLabel}
            >
              {dayPageNumbers.map((p, i) =>
                p === -1 ? (
                  <span key={`gap-${i}`} className="px-2 text-stone-400">
                    …
                  </span>
                ) : p === dayPage ? (
                  <span key={p} className="px-3 py-1.5 rounded-lg bg-[#C2571B] text-white text-sm">
                    {p}
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setDayPage(p)}
                    className="px-3 py-1.5 rounded-lg border border-stone-300 text-sm hover:bg-stone-50"
                  >
                    {p}
                  </button>
                )
              )}
            </nav>
          )}
        </>
      ) : (
        <p className="text-sm text-stone-500 bg-white border border-stone-200 rounded-2xl p-6 text-center">
          {dict.tapADay}
        </p>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <LocationPicker
        locale={locale}
        value={place ? `${place.suburb} ${place.postcode || ''}`.trim() : ''}
        onChange={(p) => {
          setPlace(p);
          setSelectedDay(null);
        }}
      />

      {/* Subscribe to this search */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-stone-800">
          <CalendarPlus size={15} className="text-[#C2571B]" /> {dict.subscribeSearch}
        </p>
        <p className="text-sm text-stone-600 mt-1">
          {dict.subscribeIntroLead} {place ? place.suburb : dict.youLabel}{' '}
          {dict.subscribeIntroTail}
        </p>
        <a
          href={subscribeUrl}
          className="inline-block mt-2 text-sm text-[#C2571B] underline"
          download="eventbeacon.ics"
        >
          {dict.downloadCalendarFile}
        </a>
      </div>

      {/* Phones: compact grid with dots, day list underneath */}
      <div className="md:hidden">
        {monthGrid}
        {selectedDay && <div className="mt-4">{dayList}</div>}
      </div>

      {/* Desktop: grid and list side by side */}
      <div className="hidden md:grid md:grid-cols-2 gap-6 items-start">
        {monthGrid}
        {dayList}
      </div>
    </div>
  );
}

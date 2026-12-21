'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import LocationPicker from '@/components/LocationPicker';
import { CATEGORIES, type Place } from '@/lib/events';
import { getDict, isLocale, localePath, type Locale } from '@/lib/i18n';

function useLocale(): Locale {
  const [locale, setLocale] = useState<Locale>('en');
  useEffect(() => {
    const m = document.cookie.match(/(?:^|; )eb_locale=([^;]+)/);
    if (m && isLocale(m[1])) setLocale(m[1] as Locale);
  }, []);
  return locale;
}

// Major worldwide timezones. The visitor's own timezone is prepended at runtime.
const TIMEZONES = [
  'UTC',
  'Pacific/Auckland',
  'Pacific/Honolulu',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Australia/Brisbane',
  'Australia/Adelaide',
  'Australia/Perth',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Hong_Kong',
  'Asia/Singapore',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Europe/Istanbul',
  'Europe/Moscow',
  'Europe/Berlin',
  'Europe/Paris',
  'Europe/Madrid',
  'Europe/Rome',
  'Europe/Amsterdam',
  'Europe/Stockholm',
  'Europe/Warsaw',
  'Europe/London',
  'Africa/Lagos',
  'Africa/Cairo',
  'Africa/Johannesburg',
  'America/Sao_Paulo',
  'America/Argentina/Buenos_Aires',
  'America/Bogota',
  'America/Lima',
  'America/Mexico_City',
  'America/Toronto',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Vancouver',
];

const STEPS = ['Basics', 'Place', 'Details', 'Review'];

type FormState = {
  title: string;
  description: string;
  start_at: string;
  end_at: string;
  timezone: string;
  venue_name: string;
  address_text: string;
  category: string;
  is_free: boolean;
  price_note: string;
  organiser_name: string;
  source_url: string;
  image_url: string;
  website: string; // honeypot
};

export default function SubmitEventPage() {
  const locale = useLocale();
  const dict = getDict(locale);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>({
    title: '',
    description: '',
    start_at: '',
    end_at: '',
    timezone: '',
    venue_name: '',
    address_text: '',
    category: '',
    is_free: true,
    price_note: '',
    organiser_name: '',
    source_url: '',
    image_url: '',
    website: '',
  });
  const [place, setPlace] = useState<Place | null>(null);
  const [pinChecked, setPinChecked] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [tzOptions, setTzOptions] = useState<string[]>(TIMEZONES);

  // Use the visitor's own timezone instead of assuming an Australian city.
  useEffect(() => {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    setTzOptions(Array.from(new Set([detected, ...TIMEZONES])));
    setForm((f) => (f.timezone ? f : { ...f, timezone: detected }));
  }, []);

  const set = (key: keyof FormState, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  function validateStep(s: number): string[] {
    const errs: string[] = [];
    if (s === 0) {
      if (form.title.trim().length < 3)
        errs.push('Please give the event a title (at least 3 characters).');
      if (!form.category) errs.push('Please pick a category.');
      if (!form.start_at) errs.push('Please pick the date and time it starts.');
      if (form.end_at && form.end_at <= form.start_at)
        errs.push('The end time should be after the start time.');
      if (form.description.length > 2000)
        errs.push('The description is a bit long — please keep it to 2,000 characters or fewer.');
    }
    if (s === 1) {
      if (!place) errs.push('Please pick a suburb or postcode from the list.');
      if (!form.venue_name.trim())
        errs.push('Please give the venue a name (e.g. "Riverside Hall").');
    }
    if (s === 2) {
      if (form.description.trim().length < 20)
        errs.push(
          'Please write a short description (at least 20 characters) so people know what to expect.'
        );
      if (form.description.length > 2000)
        errs.push('The description is a bit long — please keep it to 2,000 characters or fewer.');
      if (!form.source_url.trim()) errs.push('Please add a link to the organiser page.');
      else if (!/^https?:\/\//i.test(form.source_url.trim()))
        errs.push('The organiser link should start with https:// or http://');
      if (form.image_url.trim() && !/^https?:\/\//i.test(form.image_url.trim()))
        errs.push('The image link should start with https:// or http://');
    }
    return errs;
  }

  function next() {
    const errs = validateStep(step);
    setErrors(errs);
    if (errs.length === 0) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function back() {
    setErrors([]);
    setStep((s) => Math.max(s - 1, 0));
  }

  async function submit() {
    // Re-validate everything before sending.
    const all = [0, 1, 2].flatMap((s) => validateStep(s));
    if (all.length > 0) {
      setErrors(all);
      return;
    }
    setState('sending');
    setErrorMsg('');
    try {
      const res = await fetch('/api/submit-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          suburb: place?.suburb || '',
          state_region: place?.state_region || '',
          postcode: place?.postcode || '',
          country: place?.country || '',
          latitude: place?.latitude,
          longitude: place?.longitude,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sending failed');
      setState('sent');
    } catch (err) {
      setState('error');
      setErrorMsg(err instanceof Error ? err.message : 'Sending failed. Please try again.');
    }
  }

  if (state === 'sent') {
    return (
      <main className="max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 mb-4">
          <Check size={28} className="text-green-700" />
        </div>
        <h1 className="text-2xl font-bold">{dict.submitThanksTitle}</h1>
        <p className="text-stone-600 mt-3">{dict.submitThanksBody}</p>
        <Link
          href={localePath(locale, '/events')}
          className="inline-block mt-6 px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
        >
          {dict.submitBrowse}
        </Link>
      </main>
    );
  }

  const inputCls = 'border border-stone-300 rounded-lg px-3 py-2 w-full';
  const descLen = form.description.length;
  const isLastStep = step === STEPS.length - 1;
  const submitLabel = !isLastStep ? 'Next' : state === 'sending' ? 'Sending...' : 'Submit event';

  const stepContent = [
    // Step 0: Basics
    <div key="basics" className="flex flex-col gap-4">
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Event title *</span>
        <input
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          className={`mt-1 ${inputCls}`}
          placeholder="e.g. Central Farmers Market"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Category *</span>
        <select
          value={form.category}
          onChange={(e) => set('category', e.target.value)}
          className={`mt-1 ${inputCls}`}
        >
          <option value="">Pick a category…</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="text-sm font-medium text-stone-700">Starts *</span>
          <input
            type="datetime-local"
            value={form.start_at}
            onChange={(e) => set('start_at', e.target.value)}
            className={`mt-1 ${inputCls}`}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-stone-700">Ends (optional)</span>
          <input
            type="datetime-local"
            value={form.end_at}
            onChange={(e) => set('end_at', e.target.value)}
            className={`mt-1 ${inputCls}`}
          />
        </label>
      </div>
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Timezone</span>
        <select
          value={form.timezone}
          onChange={(e) => set('timezone', e.target.value)}
          className={`mt-1 ${inputCls}`}
        >
          {tzOptions.map((tz) => (
            <option key={tz}>{tz}</option>
          ))}
        </select>
      </label>
      <div>
        <span className="text-sm font-medium text-stone-700">Cost *</span>
        <div className="flex gap-2 mt-1">
          <button
            type="button"
            onClick={() => set('is_free', true)}
            className={`flex-1 px-4 py-2 rounded-lg border text-sm ${
              form.is_free ? 'bg-[#C2571B] text-white border-[#C2571B]' : 'border-stone-300'
            }`}
          >
            Free
          </button>
          <button
            type="button"
            onClick={() => set('is_free', false)}
            className={`flex-1 px-4 py-2 rounded-lg border text-sm ${
              !form.is_free ? 'bg-[#C2571B] text-white border-[#C2571B]' : 'border-stone-300'
            }`}
          >
            Paid
          </button>
        </div>
      </div>
      {!form.is_free && (
        <label className="block">
          <span className="text-sm font-medium text-stone-700">
            Price note (e.g. &quot;From $10&quot;)
          </span>
          <input
            value={form.price_note}
            onChange={(e) => set('price_note', e.target.value)}
            className={`mt-1 ${inputCls}`}
          />
        </label>
      )}
    </div>,

    // Step 1: Place
    <div key="place" className="flex flex-col gap-4">
      <LocationPicker
        value={place ? `${place.suburb} ${place.postcode || ''}`.trim() : ''}
        locale={locale}
        onChange={(p) => {
          setPlace(p);
          setPinChecked(false);
        }}
      />
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Venue name *</span>
        <input
          value={form.venue_name}
          onChange={(e) => set('venue_name', e.target.value)}
          className={`mt-1 ${inputCls}`}
          placeholder='e.g. "Riverside Hall"'
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Street address (optional)</span>
        <input
          value={form.address_text}
          onChange={(e) => set('address_text', e.target.value)}
          className={`mt-1 ${inputCls}`}
        />
      </label>
      {place && (
        <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-sm">
          <p className="flex items-center gap-1.5 font-medium text-stone-700">
            <MapPin size={14} className="text-[#C2571B]" /> Map pin check
          </p>
          <p className="text-stone-600 mt-1">
            {pinChecked
              ? `Looks right — the pin is at ${place.suburb}${place.state_region ? `, ${place.state_region}` : ''}.`
              : `We'll drop a pin at ${place.suburb}${place.state_region ? `, ${place.state_region}` : ''}. If the venue is in a different suburb, pick that suburb instead.`}
          </p>
          {!pinChecked && (
            <button
              type="button"
              onClick={() => setPinChecked(true)}
              className="mt-2 text-sm text-[#C2571B] underline"
            >
              Yes, the pin looks right
            </button>
          )}
        </div>
      )}
    </div>,

    // Step 2: Details
    <div key="details" className="flex flex-col gap-4">
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Description *</span>
        <textarea
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          className={`mt-1 ${inputCls} min-h-[120px]`}
          placeholder="What's happening, who's it for, anything to bring…"
        />
        <span
          className={`text-xs mt-1 block ${descLen > 2000 ? 'text-red-600' : 'text-stone-400'}`}
        >
          {descLen.toLocaleString()} / 2,000 characters
        </span>
      </label>
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Link to the organiser page *</span>
        <input
          type="url"
          value={form.source_url}
          onChange={(e) => set('source_url', e.target.value)}
          placeholder="https://…"
          className={`mt-1 ${inputCls}`}
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-stone-700">Image link (optional)</span>
        <input
          type="url"
          value={form.image_url}
          onChange={(e) => set('image_url', e.target.value)}
          placeholder="https://…"
          className={`mt-1 ${inputCls}`}
        />
      </label>
    </div>,

    // Step 3: Review
    <div key="review" className="flex flex-col gap-3 text-sm">
      {[
        ['Title', form.title],
        ['Category', form.category],
        ['When', `${form.start_at}${form.end_at ? ` → ${form.end_at}` : ''} (${form.timezone})`],
        ['Cost', form.is_free ? 'Free' : form.price_note || 'Paid'],
        [
          'Where',
          `${form.venue_name}, ${place ? `${place.suburb} ${place.postcode || ''}`.trim() : ''}`,
        ],
        ['Description', form.description],
        ['Organiser link', form.source_url],
        ['Image link', form.image_url || '—'],
      ].map(([label, val]) => (
        <div key={label} className="flex gap-3 border-b border-stone-100 pb-2">
          <span className="w-32 shrink-0 text-stone-500">{label}</span>
          <span className="text-stone-800 break-words">{val || '—'}</span>
        </div>
      ))}
      <p className="text-xs text-stone-500 mt-2">
        Spot something to fix? Use the Back button — everything you typed is still here.
      </p>
    </div>,
  ];

  return (
    <main className="max-w-2xl mx-auto px-4 py-8">
      <Breadcrumbs
        locale={locale}
        items={[
          { name: dict.home, href: localePath(locale, '/') },
          { name: dict.footerSubmit },
        ]}
      />
      <h1 className="text-2xl font-bold">{dict.submitTitle}</h1>
      <p className="text-stone-600 mt-2 mb-6">{dict.submitIntro}</p>

      {/* Event rules panel */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6">
        <p className="text-sm font-semibold text-stone-800">{dict.submitRules}</p>
        <ul className="text-sm text-stone-600 mt-1.5 list-disc list-inside">
          <li>{dict.submitRule1}</li>
          <li>{dict.submitRule2}</li>
          <li>{dict.submitRule3}</li>
        </ul>
      </div>

      {/* Step indicator */}
      <ol className="flex items-center gap-2 mb-6 text-sm">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                i < step
                  ? 'bg-green-600 text-white'
                  : i === step
                    ? 'bg-[#C2571B] text-white'
                    : 'bg-stone-200 text-stone-500'
              }`}
            >
              {i < step ? <Check size={12} /> : i + 1}
            </span>
            <span className={i === step ? 'font-medium' : 'text-stone-500'}>{label}</span>
            {i < STEPS.length - 1 && <ChevronRight size={14} className="text-stone-300" />}
          </li>
        ))}
      </ol>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step < STEPS.length - 1) next();
          else submit();
        }}
        className="bg-white border border-stone-200 rounded-2xl p-5"
      >
        <input
          type="text"
          value={form.website}
          onChange={(e) => set('website', e.target.value)}
          className="hidden"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />

        {stepContent[step]}

        {errors.length > 0 && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-3">
            {errors.map((e) => (
              <p key={e} className="text-sm text-red-700">
                {e}
              </p>
            ))}
          </div>
        )}

        {state === 'error' && (
          <p className="text-red-600 text-sm mt-3">
            {errorMsg || 'Sending failed. Please try again.'}
          </p>
        )}

        <div className="flex items-center justify-between mt-6">
          <button
            type="button"
            onClick={back}
            disabled={step === 0}
            className="inline-flex items-center gap-1 text-sm px-4 py-2 rounded-full border border-stone-300 disabled:opacity-40"
          >
            <ChevronLeft size={15} /> Back
          </button>
          <button
            type="submit"
            disabled={state === 'sending'}
            className="px-6 py-2.5 rounded-full bg-[#C2571B] text-white font-medium hover:bg-[#a94a16] disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </main>
  );
}

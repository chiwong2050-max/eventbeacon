'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mic, Search } from 'lucide-react';
import LocationPicker, { recallPlace } from './LocationPicker';
import { CATEGORIES, type Place } from '@/lib/events';
import { getDict, getUi, localePath, type Locale } from '@/lib/i18n';

const WHEN_CATEGORY: Record<Locale, { when: string; category: string }> = {
  en: { when: 'When?', category: 'Category' },
  es: { when: '¿Cuándo?', category: 'Categoría' },
  fr: { when: 'Quand ?', category: 'Catégorie' },
  de: { when: 'Wann?', category: 'Kategorie' },
  pt: { when: 'Quando?', category: 'Categoria' },
  it: { when: 'Quando?', category: 'Categoria' },
  zh: { when: '什么时候？', category: '类别' },
  ja: { when: 'いつ？', category: 'カテゴリー' },
  ko: { when: '언제?', category: '카테고리' },
  ar: { when: 'متى؟', category: 'الفئة' },
  hi: { when: 'कब?', category: 'श्रेणी' },
};

type Props = { initialCategory?: string; locale?: Locale };

export default function SearchForm({ initialCategory = '', locale = 'en' }: Props) {
  const router = useRouter();
  const dict = getDict(locale);
  const ui = getUi(locale);
  const wc = WHEN_CATEGORY[locale] || WHEN_CATEGORY.en;
  const [q, setQ] = useState('');
  const [place, setPlace] = useState<Place | null>(null);
  const [placeDisplay, setPlaceDisplay] = useState('');
  const [dateChip, setDateChip] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [listening, setListening] = useState(false);

  const DATE_CHIPS = [
    { key: 'today', label: ui.dateToday },
    { key: 'weekend', label: ui.dateWeekend },
    { key: 'week', label: ui.dateWeek },
    { key: 'month', label: ui.dateMonth },
  ];

  // Pre-fill the last location this visitor used (kept on their device).
  useEffect(() => {
    const last = recallPlace();
    if (last && !place) {
      setPlace(last.place);
      setPlaceDisplay(last.display);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function search() {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (place) {
      params.set('lat', String(place.latitude));
      params.set('lon', String(place.longitude));
      params.set('place', placeDisplay);
    }
    if (category) params.set('cat', category);
    if (dateChip) params.set('when', dateChip);
    router.push(`${localePath(locale, '/events')}?${params.toString()}`);
  }

  function startVoice() {
    type SpeechRecognitionLike = {
      lang: string;
      interimResults: boolean;
      start: () => void;
      onresult: ((e: { results: { 0: { 0: { transcript: string } } } }) => void) | null;
      onend: (() => void) | null;
      onerror: (() => void) | null;
    };
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      alert(dict.voiceUnsupported);
      return;
    }
    const rec = new Ctor();
    rec.lang = 'en-AU';
    rec.interimResults = false;
    setListening(true);
    // Voice search only fills the box — it never runs the search by itself.
    rec.onresult = (e) => setQ(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  }

  return (
    <div className="bg-white border border-stone-200 rounded-2xl p-4 md:p-6 shadow-sm">
      <div className="flex flex-col gap-3">
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">{ui.searchWhat}</label>
          <div className="flex gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && search()}
              placeholder={ui.searchPlaceholder}
              className="flex-1 min-w-0 border border-stone-300 rounded-lg px-3 py-2"
            />
            <button
              type="button"
              onClick={startVoice}
              aria-label={dict.voiceSearch}
              className="px-3 py-2 rounded-lg border border-stone-300 hover:bg-stone-50"
            >
              <Mic size={16} />
            </button>
            <button
              onClick={search}
              className="shrink-0 px-3 sm:px-5 py-2 rounded-lg bg-[#C2571B] text-white font-medium hover:bg-[#a94a16]"
            >
              <Search size={16} className="inline mr-1 -mt-0.5" />
              {ui.searchButton}
            </button>
          </div>
          {listening && <p className="text-xs text-[#C2571B] mt-1">{ui.searchListening}</p>}
        </div>

        <LocationPicker
          value={placeDisplay}
          locale={locale}
          onChange={(p, display) => {
            setPlace(p);
            setPlaceDisplay(display);
          }}
        />

        <div>
          <p className="text-xs font-medium text-stone-600 mb-1">{wc.when}</p>
          <div className="flex flex-wrap gap-2">
            {DATE_CHIPS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setDateChip(dateChip === c.key ? '' : c.key)}
                className={`text-sm px-3 py-1.5 rounded-full border ${
                  dateChip === c.key
                    ? 'bg-[#C2571B] text-white border-[#C2571B]'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-50'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-stone-600 mb-1">{wc.category}</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(category === c ? '' : c)}
                className={`text-sm px-3 py-1.5 rounded-full border ${
                  category === c
                    ? 'bg-[#C2571B] text-white border-[#C2571B]'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Globe } from 'lucide-react';
import { LOCALES, LOCALE_NAMES, getDict, isLocale, localePath, type Locale } from '@/lib/i18n';

export default function LanguageSwitcher({ current }: { current: Locale }) {
  const dict = getDict(current);
  const pathname = usePathname();
  const router = useRouter();

  function switchTo(locale: Locale) {
    const segs = pathname.split('/').filter(Boolean);
    // Only drop the first segment when it is actually a language prefix.
    // Otherwise (/events, /faq ...) keep the whole path and add the locale in
    // front, so /events becomes /es/events rather than /es.
    const rest = segs[0] && isLocale(segs[0]) ? `/${segs.slice(1).join('/')}` : pathname;
    document.cookie = `eb_locale=${locale}; path=/; max-age=31536000`;
    router.push(localePath(locale, rest || '/'));
  }

  return (
    <div className="flex items-center gap-2">
      <Globe size={15} className="text-stone-500" />
      <select
        value={current}
        onChange={(e) => switchTo(e.target.value as Locale)}
        aria-label={dict.languageAria}
        className="text-sm border border-stone-300 rounded-lg px-2 py-1.5 bg-white"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l}>
            {LOCALE_NAMES[l]}
          </option>
        ))}
      </select>
    </div>
  );
}

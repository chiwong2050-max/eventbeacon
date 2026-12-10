'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Globe } from 'lucide-react';
import { LOCALES, LOCALE_NAMES, type Locale } from '@/lib/i18n';

export default function LanguageSwitcher({ current }: { current: Locale }) {
  const pathname = usePathname();
  const router = useRouter();

  function switchTo(locale: Locale) {
    // Replace the first path segment with the new locale.
    const segs = pathname.split('/').filter(Boolean);
    if (segs[0]) segs[0] = locale;
    else segs.unshift(locale);
    document.cookie = `eb_locale=${locale}; path=/; max-age=31536000`;
    router.push(`/${segs.join('/')}`);
  }

  return (
    <div className="flex items-center gap-2">
      <Globe size={15} className="text-stone-500" />
      <select
        value={current}
        onChange={(e) => switchTo(e.target.value as Locale)}
        aria-label="Language"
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

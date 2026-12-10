'use client';

import { useEffect, useState } from 'react';
import { Type } from 'lucide-react';
import { getDict, type Dict, type Locale } from '@/lib/i18n';

// "Larger text" toggle — remembered on this device.
export default function LargerTextToggle({ dict, locale }: { dict?: Dict; locale?: Locale }) {
  const d = dict ?? getDict(locale ?? 'en');
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(document.documentElement.classList.contains('larger-text'));
  }, []);

  function toggle() {
    const next = !on;
    setOn(next);
    document.documentElement.classList.toggle('larger-text', next);
    try {
      localStorage.setItem('eb_larger_text', next ? '1' : '0');
    } catch {
      // storage unavailable — no problem
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-stone-300 hover:bg-stone-50"
    >
      <Type size={15} />
      {on ? d.normalText : d.largerText}
    </button>
  );
}

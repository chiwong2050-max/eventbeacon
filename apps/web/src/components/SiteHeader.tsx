'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import LargerTextToggle from './LargerTextToggle';
import LanguageSwitcher from './LanguageSwitcher';
import { getDict, localePath, type Locale } from '@/lib/i18n';

export default function SiteHeader({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const [open, setOpen] = useState(false);
  const LINKS = [
    { href: '/browse', label: dict.navBrowse },
    { href: '/calendar', label: dict.navCalendar },
    { href: '/host-a-local-event', label: dict.navHost },
    { href: '/saved', label: dict.navSaved },
    { href: '/about', label: dict.navAbout },
    { href: '/faq', label: dict.navFaq },
    { href: '/contact', label: dict.navContact },
  ];
  return (
    <header className="bg-white border-b border-stone-200">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <Link href={localePath(locale, '/')} className="text-xl font-bold text-[#C2571B]">
          EventBeacon
        </Link>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <LanguageSwitcher current={locale} />
          </div>
          <Link
            href={localePath(locale, '/browse')}
            className="hidden sm:inline-flex text-sm px-4 py-2 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 min-h-[44px] items-center"
          >
            {dict.navBrowse}
          </Link>
          <Link
            href={localePath(locale, '/submit')}
            className="hidden sm:inline-flex text-sm px-4 py-2 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 min-h-[44px] items-center"
          >
            {dict.submitEvent}
          </Link>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="main-menu"
            className="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 min-h-[44px]"
          >
            {open ? <X size={16} /> : <Menu size={16} />}
            <span>{dict.menu}</span>
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="main-menu"
          className="border-t border-stone-200 bg-white px-4 py-3"
          aria-label={dict.mainMenuAria}
        >
          <div className="pb-3 mb-2 border-b border-stone-100 flex items-center justify-between gap-3 lg:hidden">
            <LargerTextToggle dict={dict} />
            <div className="sm:hidden">
              <LanguageSwitcher current={locale} />
            </div>
          </div>
          <ul className="flex flex-col gap-1">
            <li>
              <Link
                href={localePath(locale, '/submit')}
                onClick={() => setOpen(false)}
                className="block px-3 py-2 rounded-lg hover:bg-stone-50 sm:hidden"
              >
                {dict.submitEvent}
              </Link>
            </li>
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={localePath(locale, l.href)}
                  onClick={() => setOpen(false)}
                  className="block px-3 py-2 rounded-lg hover:bg-stone-50"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import LargerTextToggle from './LargerTextToggle';

const LINKS = [
  { href: '/browse', label: 'Browse' },
  { href: '/calendar', label: 'Calendar' },
  { href: '/host-a-local-event', label: 'Host a local event' },
  { href: '/saved', label: 'Saved' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="bg-white border-b border-stone-200">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold text-[#C2571B]">
          EventBeacon
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/submit"
            className="hidden sm:inline-flex text-sm px-4 py-2 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 min-h-[44px] items-center"
          >
            Submit an event
          </Link>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="main-menu"
            className="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-full border border-stone-300 text-stone-700 hover:bg-stone-50 min-h-[44px]"
          >
            {open ? <X size={16} /> : <Menu size={16} />}
            <span>Menu</span>
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="main-menu"
          className="border-t border-stone-200 bg-white px-4 py-3"
          aria-label="Main menu"
        >
          <div className="pb-3 mb-2 border-b border-stone-100">
            <LargerTextToggle />
          </div>
          <ul className="flex flex-col gap-1">
            <li>
              <Link
                href="/submit"
                onClick={() => setOpen(false)}
                className="block px-3 py-2 rounded-lg hover:bg-stone-50 sm:hidden"
              >
                Submit an event
              </Link>
            </li>
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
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

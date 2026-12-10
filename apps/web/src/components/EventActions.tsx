'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarPlus, ChevronDown, Share2, Bookmark, Flag } from 'lucide-react';
import { googleCalendarUrl, type EventRow } from '@/lib/events';
import { getDict, type Locale } from '@/lib/i18n';

function savedKey(): string {
  return 'eventbeacon_saved';
}

function readSaved(): string[] {
  try {
    return JSON.parse(localStorage.getItem(savedKey()) || '[]');
  } catch {
    return [];
  }
}

export default function EventActions({
  ev,
  isPast,
  locale = 'en',
}: {
  ev: EventRow;
  isPast: boolean;
  locale?: Locale;
}) {
  const dict = getDict(locale);
  const [saved, setSaved] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const [calOpen, setCalOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [reportState, setReportState] = useState<'idle' | 'sent' | 'error'>('idle');
  const calRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSaved(readSaved().includes(ev.slug));
  }, [ev.slug]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (calRef.current && !calRef.current.contains(e.target as Node)) setCalOpen(false);
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  function toggleSave() {
    const list = readSaved();
    const next = list.includes(ev.slug) ? list.filter((s) => s !== ev.slug) : [...list, ev.slug];
    localStorage.setItem(savedKey(), JSON.stringify(next));
    setSaved(next.includes(ev.slug));
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: ev.title, url });
        return;
      } catch {
        // user cancelled — fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareMsg(dict.linkCopied);
      setTimeout(() => setShareMsg(''), 2500);
    } catch {
      setShareMsg(dict.copyFailed);
    }
  }

  async function report(e: React.FormEvent) {
    e.preventDefault();
    try {
      // A random id kept in the browser, so we can count distinct reporters
      // without accounts. Falls back to a rough IP hash on the server.
      let visitorId = localStorage.getItem('eventbeacon_visitor');
      if (!visitorId) {
        visitorId = crypto.randomUUID();
        localStorage.setItem('eventbeacon_visitor', visitorId);
      }
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: ev.id, reason, note, visitor_id: visitorId }),
      });
      if (!res.ok) throw new Error();
      setReportState('sent');
    } catch {
      setReportState('error');
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {!isPast && (
          <div className="relative" ref={calRef}>
            <button
              onClick={() => setCalOpen(!calOpen)}
              className="inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-full border border-stone-300 hover:bg-stone-50"
            >
              <CalendarPlus size={15} /> {dict.addToCalendar} <ChevronDown size={14} />
            </button>
            {calOpen && (
              <div className="absolute z-20 mt-1 w-52 bg-white border border-stone-200 rounded-lg shadow-lg overflow-hidden">
                <a
                  href={`/api/events/${ev.slug}/ics`}
                  className="block px-4 py-2.5 text-sm hover:bg-stone-50"
                  onClick={() => setCalOpen(false)}
                >
                  {dict.downloadIcs}
                </a>
                <a
                  href={googleCalendarUrl(ev)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-4 py-2.5 text-sm hover:bg-stone-50 border-t border-stone-100"
                  onClick={() => setCalOpen(false)}
                >
                  {dict.googleCalendar}
                </a>
              </div>
            )}
          </div>
        )}
        <button
          onClick={share}
          className="inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-full border border-stone-300 hover:bg-stone-50"
        >
          <Share2 size={15} /> {dict.share}
        </button>
        {!isPast && (
          <button
            onClick={toggleSave}
            className={`inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-full border hover:bg-stone-50 ${
              saved ? 'border-[#C2571B] text-[#C2571B]' : 'border-stone-300'
            }`}
          >
            <Bookmark size={15} /> {saved ? dict.saved : dict.save}
          </button>
        )}
        <button
          onClick={() => setReportOpen(!reportOpen)}
          className="inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-full border border-stone-300 hover:bg-stone-50"
        >
          <Flag size={15} /> {dict.reportEvent}
        </button>
      </div>
      {shareMsg && <p className="text-sm text-green-700 mt-2">{shareMsg}</p>}

      {reportOpen && (
        <div className="mt-4 bg-stone-50 border border-stone-200 rounded-2xl p-4 max-w-md">
          {reportState === 'sent' ? (
            <p className="text-green-700">{dict.reportThanks}</p>
          ) : (
            <form onSubmit={report} className="flex flex-col gap-2">
              <label className="text-sm text-stone-600">{dict.reportPrompt}</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                className="border border-stone-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="">{dict.reportPickReason}</option>
                <option>{dict.reportNotReal}</option>
                <option>{dict.reportWrongDate}</option>
                <option>{dict.reportInappropriate}</option>
                <option>{dict.reportSpam}</option>
                <option>{dict.reportOther}</option>
              </select>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={dict.reportNote}
                className="border border-stone-300 rounded-lg px-3 py-2 text-sm min-h-[60px]"
              />
              {reportState === 'error' && (
                <p className="text-red-600 text-sm">{dict.reportFailed}</p>
              )}
              <button
                type="submit"
                className="self-start text-sm px-4 py-2 rounded-full border border-stone-300 hover:bg-white"
              >
                {dict.reportSend}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

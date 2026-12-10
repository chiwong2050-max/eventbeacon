'use client';

import { useCallback, useEffect, useState } from 'react';
import EditEventModal from '@/components/EditEventModalLazy';

type EventRowT = {
  id: number;
  slug: string;
  title: string;
  start_at: string;
  end_at: string | null;
  venue_name: string | null;
  suburb: string | null;
  state_region: string | null;
  country: string | null;
  postcode: string | null;
  latitude: number | null;
  longitude: number | null;
  category: string;
  is_free: boolean;
  price_note: string | null;
  organiser_name: string | null;
  source_url: string | null;
  image_url: string | null;
  description: string;
  status: string;
};

type AuditRow = {
  id: number;
  action: string;
  detail: string | null;
  created_at: string;
};

type StatRow = {
  published: number;
  pending: number;
  hidden: number;
  expired: number;
  archived: number;
  new_this_week: number;
};

type FeedbackRow = {
  id: number;
  kind: string;
  message: string;
  email: string | null;
  created_at: string;
};
type ReportRow = {
  id: number;
  event_title: string | null;
  reason: string;
  note: string | null;
  created_at: string;
};
type FeedRow = {
  id: number;
  name: string;
  kind: string;
  url: string;
  last_run_at: string | null;
  enabled: boolean;
};

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<'events' | 'reports' | 'feeds' | 'places' | 'audit' | 'stats'>(
    'events'
  );
  const [data, setData] = useState<{
    events: EventRowT[];
    feedback: FeedbackRow[];
    reports: ReportRow[];
    feeds: FeedRow[];
    placesCount: number;
    stats?: StatRow;
    byCategory?: { category: string; n: number }[];
    byCountry?: { country: string; n: number }[];
    audit?: AuditRow[];
  } | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sort, setSort] = useState('created_desc');
  const [selected, setSelected] = useState<number[]>([]);
  const [editing, setEditing] = useState<EventRowT | null>(null);
  const [msg, setMsg] = useState('');
  const [feed, setFeed] = useState({ name: '', kind: 'csv', url: '', trusted: false });
  const [runResult, setRunResult] = useState('');

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({ status: statusFilter, sort });
      if (search) params.set('q', search);
      const res = await fetch(`/api/admin?${params.toString()}`, {
        headers: { 'x-admin-token': token },
      });
      if (!res.ok) throw new Error();
      const d = await res.json();
      setData(d);
      setAuthed(true);
      sessionStorage.setItem('eb_admin', token);
    } catch {
      setMsg('Wrong admin token.');
    }
  }, [token, statusFilter, sort, search]);

  useEffect(() => {
    const saved = sessionStorage.getItem('eb_admin');
    if (saved) {
      setToken(saved);
    }
  }, []);

  useEffect(() => {
    if (authed) load();
  }, [authed, load]);

  async function act(body: Record<string, unknown>) {
    setMsg('');
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify(body),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'failed');
      if (body.action === 'run-feed') {
        const failCount = Array.isArray(d.failed) ? d.failed.length : 0;
        setRunResult(
          `Added ${d.added}, skipped ${d.skipped} duplicates, failed ${failCount}${
            failCount ? `: ${d.failed.slice(0, 3).join('; ')}` : ''
          }`
        );
      } else if (body.action === 'export-newsletter' && d.csv) {
        const blob = new Blob([d.csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'newsletter-signups.csv';
        a.click();
        URL.revokeObjectURL(url);
        setRunResult('');
        setMsg('Newsletter list downloaded.');
      } else {
        setRunResult('');
        setMsg('Done.');
      }
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Action failed');
    }
  }

  if (!authed) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold mb-4">Admin</h1>
        <p className="text-sm text-stone-600 mb-4">
          Enter the admin token (set as the ADMIN_TOKEN environment variable).
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="flex-1 border border-stone-300 rounded-lg px-3 py-2"
            placeholder="Admin token"
          />
          <button
            onClick={load}
            className="px-5 py-2 rounded-lg bg-[#C2571B] text-white font-medium"
          >
            Sign in
          </button>
        </div>
        {msg && <p className="text-red-600 text-sm mt-2">{msg}</p>}
      </main>
    );
  }

  const inputCls = 'border border-stone-300 rounded-lg px-3 py-2 w-full text-sm';

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">Admin</h1>
      <div className="flex flex-wrap gap-2 mb-6">
        {(['events', 'reports', 'feeds', 'places', 'stats', 'audit'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`text-sm px-4 py-1.5 rounded-full border capitalize ${
              tab === t ? 'bg-[#C2571B] text-white border-[#C2571B]' : 'border-stone-300'
            }`}
          >
            {t === 'events'
              ? 'Events'
              : t === 'reports'
                ? 'Reports & feedback'
                : t === 'feeds'
                  ? 'Feed sources'
                  : t === 'stats'
                    ? 'Stats'
                    : t === 'audit'
                      ? 'Audit log'
                      : 'Places'}
          </button>
        ))}
      </div>
      {msg && <p className="text-sm text-stone-600 mb-4">{msg}</p>}

      {tab === 'events' && data && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2 items-center">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, suburb, organiser…"
              className="border border-stone-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-[200px]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-stone-300 rounded-lg px-3 py-2 text-sm"
            >
              {['all', 'pending', 'published', 'hidden', 'expired', 'archived'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="border border-stone-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="created_desc">Newest first</option>
              <option value="created_asc">Oldest first</option>
              <option value="start_asc">Start date ↑</option>
              <option value="start_desc">Start date ↓</option>
              <option value="title">Title A–Z</option>
            </select>
            <button
              onClick={() => act({ action: 'export-events' })}
              className="text-sm px-3 py-2 rounded-full border border-stone-300"
            >
              Export CSV
            </button>
          </div>

          {selected.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-wrap gap-2 items-center text-sm">
              <span>{selected.length} selected:</span>
              <button
                onClick={() =>
                  act({ action: 'bulk', bulk_action: 'approve', ids: selected }).then(() =>
                    setSelected([])
                  )
                }
                className="px-3 py-1 rounded-full bg-[#C2571B] text-white"
              >
                Approve
              </button>
              <button
                onClick={() =>
                  act({ action: 'bulk', bulk_action: 'hide', ids: selected }).then(() =>
                    setSelected([])
                  )
                }
                className="px-3 py-1 rounded-full border border-stone-300"
              >
                Hide
              </button>
              <button
                onClick={() =>
                  act({ action: 'bulk', bulk_action: 'delete', ids: selected }).then(() =>
                    setSelected([])
                  )
                }
                className="px-3 py-1 rounded-full border border-red-300 text-red-600"
              >
                Delete
              </button>
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    act({
                      action: 'bulk',
                      bulk_action: 'category',
                      ids: selected,
                      category: e.target.value,
                    });
                    setSelected([]);
                  }
                }}
                defaultValue=""
                className="border border-stone-300 rounded-lg px-2 py-1"
              >
                <option value="">Change category…</option>
                {[
                  'Markets and food',
                  'Music and arts',
                  'Sport and fitness',
                  'Outdoors and nature',
                  'Family and kids',
                  'Classes and workshops',
                  'Community and charity',
                  'Business and networking',
                  'Health and wellbeing',
                  'Technology',
                ].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-stone-500 border-b border-stone-200">
                  <th className="p-2">
                    <input
                      type="checkbox"
                      checked={data.events.length > 0 && selected.length === data.events.length}
                      onChange={(e) =>
                        setSelected(e.target.checked ? data.events.map((ev) => ev.id) : [])
                      }
                    />
                  </th>
                  <th className="p-2">Title</th>
                  <th className="p-2">When</th>
                  <th className="p-2">Suburb</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.events.map((ev) => (
                  <tr key={ev.id} className="border-b border-stone-100">
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={selected.includes(ev.id)}
                        onChange={(e) =>
                          setSelected(
                            e.target.checked
                              ? [...selected, ev.id]
                              : selected.filter((id) => id !== ev.id)
                          )
                        }
                      />
                    </td>
                    <td className="p-2">
                      <button
                        onClick={() => setEditing(ev)}
                        className="text-[#C2571B] underline text-left"
                      >
                        {ev.title}
                      </button>
                    </td>
                    <td className="p-2 text-stone-500 whitespace-nowrap">
                      {String(ev.start_at).slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="p-2 text-stone-500">{ev.suburb || '—'}</td>
                    <td className="p-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          ev.status === 'published'
                            ? 'bg-green-100 text-green-800'
                            : ev.status === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className="p-2 whitespace-nowrap">
                      <button
                        onClick={() => act({ action: 'approve', id: ev.id })}
                        className="text-xs px-2 py-1 rounded-full bg-[#C2571B] text-white mr-1"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => act({ action: 'hide', id: ev.id })}
                        className="text-xs px-2 py-1 rounded-full border border-stone-300 mr-1"
                      >
                        Hide
                      </button>
                      <button
                        onClick={() => act({ action: 'delete', id: ev.id })}
                        className="text-xs px-2 py-1 rounded-full border border-red-300 text-red-600"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.events.length === 0 && (
              <p className="text-stone-500 text-sm p-4">No events match this filter.</p>
            )}
          </div>
        </div>
      )}

      {editing && (
        <EditEventModal
          ev={editing}
          token={token}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {tab === 'reports' && data && (
        <div className="flex flex-col gap-6">
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-semibold">Feedback</h2>
              <button
                onClick={() => act({ action: 'export-feedback' })}
                className="text-xs px-3 py-1 rounded-full border border-stone-300"
              >
                Export CSV
              </button>
            </div>
            {data.feedback.length === 0 && (
              <p className="text-stone-500 text-sm">No feedback yet.</p>
            )}
            {data.feedback.map((f) => (
              <div
                key={f.id}
                className="bg-white border border-stone-200 rounded-xl p-3 mb-2 text-sm"
              >
                <p>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 mr-2">
                    {f.kind}
                  </span>
                  {f.message}
                </p>
                <p className="text-stone-400 text-xs mt-1">
                  {f.email || 'no email'} · {String(f.created_at).slice(0, 16).replace('T', ' ')} ·{' '}
                  {f.page_url || ''}
                </p>
                {!f.kind.startsWith('done') && (
                  <button
                    onClick={() => act({ action: 'feedback-done', id: f.id })}
                    className="text-xs px-3 py-1 rounded-full border border-stone-300 mt-2"
                  >
                    Mark done
                  </button>
                )}
              </div>
            ))}
          </section>
          <section>
            <h2 className="font-semibold mb-2">Reports queue</h2>
            {data.reports.length === 0 && <p className="text-stone-500 text-sm">No reports yet.</p>}
            {data.reports.map((r) => (
              <div
                key={r.id}
                className="bg-white border border-stone-200 rounded-xl p-3 mb-2 text-sm"
              >
                <p>
                  <strong>{r.reason}</strong> — {r.event_title || 'unknown event'}
                </p>
                {r.note && <p className="text-stone-600">{r.note}</p>}
                <div className="flex flex-wrap gap-2 mt-2">
                  <button
                    onClick={() => act({ action: 'report-dismiss', id: r.id })}
                    className="text-xs px-3 py-1 rounded-full border border-stone-300"
                  >
                    Dismiss
                  </button>
                  {r.event_id && (
                    <>
                      <button
                        onClick={() => act({ action: 'hide', id: r.event_id })}
                        className="text-xs px-3 py-1 rounded-full border border-stone-300"
                      >
                        Hide event
                      </button>
                      <button
                        onClick={() => act({ action: 'delete', id: r.event_id })}
                        className="text-xs px-3 py-1 rounded-full border border-red-300 text-red-600"
                      >
                        Delete event
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'stats' && data?.stats && (
        <div className="flex flex-col gap-6">
          <section>
            <h2 className="font-semibold mb-2">Events by status</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                ['Published', data.stats.published],
                ['Pending', data.stats.pending],
                ['Hidden', data.stats.hidden],
                ['Expired', data.stats.expired],
                ['Archived', data.stats.archived],
                ['New this week', data.stats.new_this_week],
              ].map(([label, n]) => (
                <div
                  key={String(label)}
                  className="bg-white border border-stone-200 rounded-xl p-4"
                >
                  <p className="text-2xl font-bold">{Number(n)}</p>
                  <p className="text-xs text-stone-500">{label}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="grid sm:grid-cols-2 gap-6">
            <div>
              <h2 className="font-semibold mb-2">By category</h2>
              <ul className="text-sm">
                {(data.byCategory || []).map((c) => (
                  <li
                    key={c.category}
                    className="flex justify-between border-b border-stone-100 py-1"
                  >
                    <span>{c.category}</span>
                    <span className="text-stone-500">{c.n}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-semibold mb-2">By country</h2>
              <ul className="text-sm">
                {(data.byCountry || []).map((c) => (
                  <li
                    key={c.country}
                    className="flex justify-between border-b border-stone-100 py-1"
                  >
                    <span>{c.country}</span>
                    <span className="text-stone-500">{c.n}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      )}

      {tab === 'audit' && data && (
        <div>
          <h2 className="font-semibold mb-2">Audit log (latest 100)</h2>
          <ul className="text-sm">
            {(data.audit || []).map((a) => (
              <li key={a.id} className="border-b border-stone-100 py-1.5 flex flex-wrap gap-2">
                <span className="font-medium">{a.action}</span>
                <span className="text-stone-500">{a.detail}</span>
                <span className="text-stone-400 text-xs ml-auto">
                  {String(a.created_at).slice(0, 16).replace('T', ' ')}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'feeds' && data && (
        <div className="flex flex-col gap-6">
          {runResult && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-stone-700">
              {runResult}
            </div>
          )}
          <section>
            <h2 className="font-semibold mb-2">Feed sources</h2>
            {data.feeds.map((f) => (
              <div
                key={f.id}
                className="bg-white border border-stone-200 rounded-xl p-3 mb-2 text-sm flex flex-wrap items-center gap-2"
              >
                <span className="font-medium">{f.name}</span>
                <span className="text-stone-400">({f.kind})</span>
                {f.trusted && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-800">
                    trusted
                  </span>
                )}
                <span className="text-stone-500 truncate max-w-xs">{f.url}</span>
                {f.last_result && (
                  <span className="text-xs text-stone-400 w-full">{f.last_result}</span>
                )}
                <button
                  onClick={() => act({ action: 'run-feed', id: f.id })}
                  className="px-3 py-1 rounded-full bg-[#C2571B] text-white"
                >
                  Run now
                </button>
                <button
                  onClick={() => act({ action: 'delete-feed', id: f.id })}
                  className="px-3 py-1 rounded-full border border-stone-300"
                >
                  Remove
                </button>
              </div>
            ))}
          </section>
          <section>
            <h2 className="font-semibold mb-2">Add a feed source</h2>
            <div className="flex flex-col gap-2 max-w-md">
              <input
                value={feed.name}
                onChange={(e) => setFeed({ ...feed, name: e.target.value })}
                placeholder="Name"
                className={inputCls}
              />
              <select
                value={feed.kind}
                onChange={(e) => setFeed({ ...feed, kind: e.target.value })}
                className={inputCls}
              >
                <option value="csv">CSV</option>
                <option value="ics">ICS</option>
              </select>
              <input
                value={feed.url}
                onChange={(e) => setFeed({ ...feed, url: e.target.value })}
                placeholder="https://…"
                className={inputCls}
              />
              <label className="flex items-center gap-2 text-sm text-stone-700">
                <input
                  type="checkbox"
                  checked={feed.trusted}
                  onChange={(e) => setFeed({ ...feed, trusted: e.target.checked })}
                />
                Trusted source (events go live immediately instead of waiting for review)
              </label>
              <button
                onClick={() => act({ action: 'add-feed', ...feed })}
                className="self-start px-4 py-2 rounded-full bg-[#C2571B] text-white text-sm"
              >
                Add feed
              </button>
            </div>
          </section>
          <section>
            <h2 className="font-semibold mb-2">CSV template</h2>
            <p className="text-xs text-stone-500 mb-2">
              Download the template to see the expected columns and an example row.
            </p>
            <a
              href="/api/admin/feed-template"
              download="eventbeacon-feed-template.csv"
              className="text-sm text-[#C2571B] underline"
            >
              Download CSV template
            </a>
          </section>
        </div>
      )}

      {tab === 'places' && data && (
        <div>
          <p className="text-sm text-stone-600 mb-3">
            {data.placesCount} places in the database (used for the suburb/postcode picker and
            geocoding).
          </p>
          <button
            onClick={() => act({ action: 'export-newsletter' })}
            className="text-sm px-4 py-2 rounded-full border border-stone-300 hover:bg-stone-50"
          >
            Export newsletter list (CSV)
          </button>
        </div>
      )}
    </main>
  );
}

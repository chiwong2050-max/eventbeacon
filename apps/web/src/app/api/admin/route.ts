import sql from '@/app/api/utils/sql';
import { auditLog, isAdminRequest, parseCsv } from '@/app/api/utils/admin';
import { slugify } from '@/lib/events';

// Fetch a feed URL with a timeout and a hard size limit (5 MB).
async function fetchFeed(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await exportFetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Fetch failed with status ${res.status}`);
    const text = await res.text();
    if (text.length > 5 * 1024 * 1024) throw new Error('Feed is larger than 5 MB');
    return text;
  } finally {
    clearTimeout(timer);
  }
}

// Geocode from the places table when lat/lon are missing. Returns null if unplaceable.
async function geocode(suburb: string | null, postcode: string | null, country: string | null) {
  if (!suburb) return null;
  const rows = await sql(
    `SELECT latitude, longitude FROM places
     WHERE LOWER(suburb) = LOWER($1)
       AND ($2::text IS NULL OR postcode = $2)
       AND ($3::text IS NULL OR LOWER(country) = LOWER($3))
     LIMIT 1`,
    [suburb, postcode || null, country || null]
  );
  return rows[0] ? { lat: rows[0].latitude, lon: rows[0].longitude } : null;
}

type ParsedEvent = {
  title: string;
  start_at: string;
  end_at: string | null;
  description: string;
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
  source_url: string;
  image_url: string | null;
};

// Parse an ICS feed body into event records.
function parseIcs(text: string): ParsedEvent[] {
  const blocks = text.split('BEGIN:VEVENT').slice(1);
  const events: ParsedEvent[] = [];
  for (const block of blocks) {
    const get = (key: string) => {
      const m = block.match(new RegExp(`${key}[^:\\r\\n]*:(.+)`, 'i'));
      return m ? m[1].trim() : '';
    };
    const title = get('SUMMARY');
    const dtstart = get('DTSTART');
    if (!title || !dtstart) continue;
    const toIso = (v: string) => {
      if (!v) return null;
      const datePart = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;
      if (!v.includes('T')) return `${datePart}T00:00:00Z`;
      return `${datePart}T${v.slice(9, 11)}:${v.slice(11, 13)}:${v.slice(13, 15)}Z`;
    };
    const location = get('LOCATION');
    events.push({
      title,
      start_at: toIso(dtstart)!,
      end_at: toIso(get('DTEND')),
      description: get('DESCRIPTION').replace(/\\n/g, '\n'),
      venue_name: location || null,
      suburb: location || null,
      state_region: null,
      country: null,
      postcode: null,
      latitude: null,
      longitude: null,
      category: 'Community and charity',
      is_free: true,
      price_note: null,
      organiser_name: get('ORGANIZER') ? get('ORGANIZER').replace(/CN=|"/gi, '') : null,
      source_url: get('URL'),
      image_url: null,
    });
  }
  return events;
}

// Parse a CSV feed body (same columns as the template) into event records.
function parseCsvFeed(text: string): ParsedEvent[] {
  return parseCsv(text)
    .filter((r) => r.title && r.start_at)
    .map((r) => ({
      title: r.title,
      start_at: r.start_at,
      end_at: r.end_at || null,
      description: r.description || '',
      venue_name: r.venue_name || null,
      suburb: r.suburb || null,
      state_region: r.state_region || null,
      country: r.country || null,
      postcode: r.postcode || null,
      latitude: r.latitude ? Number(r.latitude) : null,
      longitude: r.longitude ? Number(r.longitude) : null,
      category: r.category || 'Community and charity',
      is_free: r.is_free === 'true' || r.is_free === '1',
      price_note: r.price_note || null,
      organiser_name: r.organiser_name || null,
      source_url: r.source_url || '',
      image_url: r.image_url || null,
    }));
}

export async function GET(request: Request) {
  if (!(await isAdminRequest(request)))
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status') || 'pending';
  const q = (searchParams.get('q') || '').trim();
  const sort = searchParams.get('sort') || 'created_desc';

  const values: unknown[] = [];
  let n = 0;
  const add = (v: unknown) => {
    values.push(v);
    return `$${++n}`;
  };
  const where: string[] = [];
  if (status !== 'all') where.push(`status = ${add(status)}`);
  if (q) {
    const p = add(`%${q.toLowerCase()}%`);
    where.push(
      `(LOWER(title) LIKE ${p} OR LOWER(COALESCE(suburb,'')) LIKE ${p} OR LOWER(COALESCE(organiser_name,'')) LIKE ${p})`
    );
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderBy =
    sort === 'created_asc'
      ? 'created_at ASC'
      : sort === 'start_asc'
        ? 'start_at ASC'
        : sort === 'start_desc'
          ? 'start_at DESC'
          : sort === 'title'
            ? 'LOWER(title) ASC'
            : 'created_at DESC';

  const events = await sql(
    `SELECT * FROM events ${whereSql} ORDER BY ${orderBy} LIMIT 200`,
    values
  );
  const feedback = await sql(`SELECT * FROM feedback ORDER BY created_at DESC LIMIT 50`);
  const reports = await sql(
    `SELECT r.*, e.title AS event_title FROM reports r LEFT JOIN events e ON e.id = r.event_id ORDER BY r.created_at DESC LIMIT 50`
  );
  const feeds = await sql(`SELECT * FROM feed_sources ORDER BY id`);
  const placesCount = await sql(`SELECT COUNT(*)::int AS total FROM places`);
  const stats = await sql(
    `SELECT
       (SELECT COUNT(*)::int FROM events WHERE status='published') AS published,
       (SELECT COUNT(*)::int FROM events WHERE status='pending') AS pending,
       (SELECT COUNT(*)::int FROM events WHERE status='hidden') AS hidden,
       (SELECT COUNT(*)::int FROM events WHERE status='expired') AS expired,
       (SELECT COUNT(*)::int FROM events WHERE status='archived') AS archived,
       (SELECT COUNT(*)::int FROM events WHERE created_at >= now() - interval '7 days') AS new_this_week`
  );
  const byCategory = await sql(
    `SELECT category, COUNT(*)::int AS n FROM events GROUP BY category ORDER BY n DESC`
  );
  const byCountry = await sql(
    `SELECT COALESCE(country,'Unknown') AS country, COUNT(*)::int AS n FROM events GROUP BY country ORDER BY n DESC`
  );
  const audit = await sql(`SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 100`);
  return Response.json({
    events,
    feedback,
    reports,
    feeds,
    placesCount: placesCount[0]?.total ?? 0,
    stats: stats[0],
    byCategory,
    byCountry,
    audit,
  });
}

export async function POST(request: Request) {
  if (!(await isAdminRequest(request)))
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json();

    if (body.action === 'feedback-done') {
      await sql(`UPDATE feedback SET kind = 'done-' || kind WHERE id = $1`, [Number(body.id)]);
      await auditLog('feedback-done', `feedback ${body.id}`);
      return Response.json({ ok: true });
    }

    if (body.action === 'export-feedback') {
      const rows = await sql(
        `SELECT id, kind, message, email, page_url, created_at FROM feedback ORDER BY created_at DESC`
      );
      const header = 'id,kind,message,email,page_url,created_at';
      const lines = rows.map((r: Record<string, unknown>) =>
        [r.id, r.kind, r.message, r.email, r.page_url, r.created_at]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      );
      await auditLog('export-feedback', `${rows.length} rows`);
      return Response.json({ csv: `${header}\n${lines.join('\n')}` });
    }

    if (body.action === 'approve' || body.action === 'hide' || body.action === 'delete') {
      const id = Number(body.id);
      if (body.action === 'delete') {
        await sql(`DELETE FROM events WHERE id = $1`, [id]);
      } else {
        await sql(`UPDATE events SET status = $2, updated_at = now() WHERE id = $1`, [
          id,
          body.action === 'approve' ? 'published' : 'hidden',
        ]);
      }
      await auditLog(body.action, `event ${id}`);
      return Response.json({ ok: true });
    }

    if (body.action === 'add-event') {
      const e = body.event;
      let slug = slugify(e.title || 'event');
      const exists = await sql(`SELECT 1 FROM events WHERE slug = $1`, [slug]);
      if (exists.length) slug = `${slug}-${Date.now().toString(36)}`;
      await sql(
        `INSERT INTO events (slug, title, description, start_at, end_at, timezone, venue_name,
          address_text, suburb, state_region, country, postcode, latitude, longitude, category,
          is_free, price_note, organiser_name, source, source_name, source_url, image_url, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'community',$19,$20,$21,'published')`,
        [
          slug,
          e.title,
          e.description || '',
          e.start_at,
          e.end_at || null,
          e.timezone || 'Australia/Melbourne',
          e.venue_name || null,
          e.address_text || null,
          e.suburb || null,
          e.state_region || null,
          e.country || 'Australia',
          e.postcode || null,
          e.latitude ? Number(e.latitude) : null,
          e.longitude ? Number(e.longitude) : null,
          e.category || 'Community and charity',
          !!e.is_free,
          e.price_note || null,
          e.organiser_name || null,
          e.source_name || 'Admin',
          e.source_url || '',
          e.image_url || null,
        ]
      );
      await auditLog('add-event', e.title);
      return Response.json({ ok: true });
    }

    if (body.action === 'import-csv') {
      const rows = parseCsv(body.csv || '');
      let imported = 0;
      let skipped = 0;
      for (const r of rows) {
        if (!r.title || !r.start_at) {
          skipped++;
          continue;
        }
        const dup = await sql(
          `SELECT 1 FROM events WHERE LOWER(title) = LOWER($1) AND start_at = $2 AND COALESCE(venue_name,'') = COALESCE($3,'')`,
          [r.title, r.start_at, r.venue_name || '']
        );
        if (dup.length) {
          skipped++;
          continue;
        }
        let slug = slugify(r.title);
        const exists = await sql(`SELECT 1 FROM events WHERE slug = $1`, [slug]);
        if (exists.length) slug = `${slug}-${Date.now().toString(36)}-${imported}`;
        await sql(
          `INSERT INTO events (slug, title, description, start_at, end_at, timezone, venue_name,
            suburb, state_region, country, postcode, latitude, longitude, category, is_free,
            price_note, organiser_name, source, source_name, source_url, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'imported-feed',$18,$19,'published')`,
          [
            slug,
            r.title,
            r.description || '',
            r.start_at,
            r.end_at || null,
            r.timezone || 'Australia/Melbourne',
            r.venue_name || null,
            r.suburb || null,
            r.state_region || null,
            r.country || 'Australia',
            r.postcode || null,
            r.latitude ? Number(r.latitude) : null,
            r.longitude ? Number(r.longitude) : null,
            r.category || 'Community and charity',
            r.is_free === 'true' || r.is_free === '1',
            r.price_note || null,
            r.organiser_name || null,
            r.source_name || 'Imported feed',
            r.source_url || '',
          ]
        );
        imported++;
      }
      await auditLog('import-csv', `${imported} imported, ${skipped} skipped`);
      return Response.json({ ok: true, imported, skipped });
    }

    if (body.action === 'report-dismiss') {
      await sql(`UPDATE reports SET status = 'dismissed' WHERE id = $1`, [Number(body.id)]);
      await auditLog('report-dismiss', `report ${body.id}`);
      return Response.json({ ok: true });
    }

    if (body.action === 'bulk') {
      const ids: number[] = (body.ids || []).map(Number).filter((n: number) => !Number.isNaN(n));
      if (ids.length === 0) return Response.json({ error: 'No events selected' }, { status: 400 });
      const act = String(body.bulk_action);
      if (act === 'delete') {
        await sql(`DELETE FROM events WHERE id = ANY($1::int[])`, [ids]);
      } else if (act === 'approve' || act === 'hide') {
        await sql(`UPDATE events SET status = $2, updated_at = now() WHERE id = ANY($1::int[])`, [
          ids,
          act === 'approve' ? 'published' : 'hidden',
        ]);
      } else if (act === 'category') {
        await sql(`UPDATE events SET category = $2, updated_at = now() WHERE id = ANY($1::int[])`, [
          ids,
          String(body.category),
        ]);
      } else {
        return Response.json({ error: 'Unknown bulk action' }, { status: 400 });
      }
      await auditLog(`bulk-${act}`, `${ids.length} events`);
      return Response.json({ ok: true, count: ids.length });
    }

    if (body.action === 'edit-event') {
      const e = body.event;
      await sql(
        `UPDATE events SET title=$2, description=$3, start_at=$4, end_at=$5, venue_name=$6,
          address_text=$7, suburb=$8, state_region=$9, country=$10, postcode=$11,
          latitude=$12, longitude=$13, category=$14, is_free=$15, price_note=$16,
          organiser_name=$17, source_url=$18, image_url=$19, updated_at=now()
         WHERE id=$1`,
        [
          Number(e.id),
          e.title,
          e.description || '',
          e.start_at,
          e.end_at || null,
          e.venue_name || null,
          e.address_text || null,
          e.suburb || null,
          e.state_region || null,
          e.country || 'Australia',
          e.postcode || null,
          e.latitude ? Number(e.latitude) : null,
          e.longitude ? Number(e.longitude) : null,
          e.category || 'Community and charity',
          !!e.is_free,
          e.price_note || null,
          e.organiser_name || null,
          e.source_url || '',
          e.image_url || null,
        ]
      );
      await auditLog('edit-event', `event ${e.id}`);
      return Response.json({ ok: true });
    }

    if (body.action === 'export-events') {
      const rows = await sql(`SELECT * FROM events ORDER BY start_at DESC LIMIT 5000`);
      const header =
        'id,slug,title,start_at,end_at,timezone,venue_name,suburb,state_region,country,postcode,category,is_free,price_note,organiser_name,source_name,source_url,status';
      const lines = rows.map((r: Record<string, unknown>) =>
        [
          r.id,
          r.slug,
          r.title,
          r.start_at,
          r.end_at,
          r.timezone,
          r.venue_name,
          r.suburb,
          r.state_region,
          r.country,
          r.postcode,
          r.category,
          r.is_free,
          r.price_note,
          r.organiser_name,
          r.source_name,
          r.source_url,
          r.status,
        ]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      );
      await auditLog('export-events', `${rows.length} rows`);
      return Response.json({ csv: `${header}\n${lines.join('\n')}` });
    }

    if (body.action === 'export-newsletter') {
      const rows = await sql(
        `SELECT email, suburb, postcode, confirmed_at, unsubscribed_at, created_at
         FROM newsletter_signups
         WHERE unsubscribed_at IS NULL
         ORDER BY created_at DESC`
      );
      const header = 'email,suburb,postcode,confirmed_at,unsubscribed_at,created_at';
      const lines = rows.map((r: Record<string, unknown>) =>
        [r.email, r.suburb, r.postcode, r.confirmed_at, r.unsubscribed_at, r.created_at]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      );
      await auditLog('export-newsletter', `${rows.length} rows`);
      return Response.json({ csv: `${header}\n${lines.join('\n')}` });
    }

    if (body.action === 'add-feed') {
      await sql(`INSERT INTO feed_sources (name, kind, url, trusted) VALUES ($1,$2,$3,$4)`, [
        body.name,
        body.kind === 'ics' ? 'ics' : 'csv',
        body.url,
        body.trusted === true,
      ]);
      await auditLog('add-feed', body.name);
      return Response.json({ ok: true });
    }

    if (body.action === 'run-feed') {
      const rows = await sql(`SELECT * FROM feed_sources WHERE id = $1`, [Number(body.id)]);
      const feed = rows[0];
      if (!feed) return Response.json({ error: 'Feed not found' }, { status: 404 });

      let text: string;
      try {
        text = await fetchFeed(feed.url);
      } catch (e) {
        const reason = e instanceof Error ? e.message : 'Fetch failed';
        await sql(`UPDATE feed_sources SET last_run_at = now(), last_result = $2 WHERE id = $1`, [
          feed.id,
          `Failed: ${reason}`,
        ]);
        return Response.json({ ok: false, error: reason }, { status: 400 });
      }

      const parsed = feed.kind === 'ics' ? parseIcs(text) : parseCsvFeed(text);
      let added = 0;
      let skipped = 0;
      const failed: string[] = [];
      const status = feed.trusted ? 'published' : 'pending';

      for (const ev of parsed) {
        try {
          // Skip duplicates: same title + start time + venue, ignoring case.
          const dup = await sql(
            `SELECT 1 FROM events
             WHERE LOWER(title) = LOWER($1) AND start_at = $2::timestamptz
               AND LOWER(COALESCE(venue_name,'')) = LOWER($3)
             LIMIT 1`,
            [ev.title, ev.start_at, ev.venue_name || '']
          );
          if (dup.length) {
            skipped++;
            continue;
          }

          // Geocode from the places table when lat/lon are missing.
          let lat = ev.latitude;
          let lon = ev.longitude;
          if ((lat === null || lon === null) && ev.suburb) {
            const geo = await geocode(ev.suburb, ev.postcode, ev.country);
            if (geo) {
              lat = geo.lat;
              lon = geo.lon;
            }
          }
          // Leave pending if it cannot be placed at all.
          const finalStatus = lat === null || lon === null ? 'pending' : status;

          let slug = slugify(ev.title);
          const exists = await sql(`SELECT 1 FROM events WHERE slug = $1`, [slug]);
          if (exists.length) slug = `${slug}-${Date.now().toString(36)}-${added}`;

          await sql(
            `INSERT INTO events (slug, title, description, start_at, end_at, timezone, venue_name,
              suburb, state_region, country, postcode, latitude, longitude, category, is_free,
              price_note, organiser_name, source, source_name, source_url, image_url, status)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'imported-feed',$18,$19,$20,$21)`,
            [
              slug,
              ev.title.slice(0, 200),
              ev.description.slice(0, 2000),
              ev.start_at,
              ev.end_at,
              'Australia/Melbourne',
              ev.venue_name,
              ev.suburb,
              ev.state_region,
              ev.country || 'Australia',
              ev.postcode,
              lat,
              lon,
              ev.category,
              ev.is_free,
              ev.price_note,
              ev.organiser_name,
              feed.name,
              ev.source_url || feed.url,
              ev.image_url,
              finalStatus,
            ]
          );
          added++;
        } catch (e) {
          failed.push(`${ev.title}: ${e instanceof Error ? e.message : 'insert failed'}`);
        }
      }

      const summary = `Added ${added}, skipped ${skipped} duplicates, failed ${failed.length}${
        failed.length ? `: ${failed.slice(0, 3).join('; ')}` : ''
      }`;
      await sql(`UPDATE feed_sources SET last_run_at = now(), last_result = $2 WHERE id = $1`, [
        feed.id,
        summary,
      ]);
      await auditLog('run-feed', `${feed.name}: ${summary}`);
      return Response.json({ ok: true, added, skipped, failed });
    }

    if (body.action === 'delete-feed') {
      await sql(`DELETE FROM feed_sources WHERE id = $1`, [Number(body.id)]);
      return Response.json({ ok: true });
    }

    if (body.action === 'import-places') {
      const rows = parseCsv(body.csv || '');
      let imported = 0;
      for (const r of rows) {
        if (!r.suburb || !r.latitude || !r.longitude) continue;
        await sql(
          `INSERT INTO places (suburb, state_region, country, postcode, latitude, longitude)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            r.suburb,
            r.state_region || null,
            r.country || 'Australia',
            r.postcode || null,
            Number(r.latitude),
            Number(r.longitude),
          ]
        );
        imported++;
      }
      await auditLog('import-places', `${imported} places`);
      return Response.json({ ok: true, imported });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Action failed' }, { status: 500 });
  }
}

import { exportFetch as exportFetch } from "../../../lib/export-server-fetch";

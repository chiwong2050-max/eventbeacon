import sql from '@/app/api/utils/sql';
import { icsForEvents, type EventRow } from '@/lib/events';

// Downloadable / subscribable .ics feed built from the same filters as /events.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  const catParam = searchParams.get('cat') || '';
  const cats = catParam.split(',').filter(Boolean);
  const freeOnly = searchParams.get('free') === '1';
  const lat = parseFloat(searchParams.get('lat') || '');
  const lon = parseFloat(searchParams.get('lon') || '');
  const distance = parseInt(searchParams.get('distance') || '25', 10) || 25;
  const when = searchParams.get('when') || '';
  const on = searchParams.get('on') || '';

  const values: unknown[] = [];
  let n = 0;
  const add = (v: unknown) => {
    values.push(v);
    return `$${++n}`;
  };
  const where: string[] = ["status = 'published'", "start_at >= now() - interval '6 hours'"];
  if (q) {
    const p = add(`%${q.toLowerCase()}%`);
    where.push(
      `(LOWER(title) LIKE ${p} OR LOWER(description) LIKE ${p} OR LOWER(COALESCE(organiser_name,'')) LIKE ${p})`
    );
  }
  if (cats.length > 0) {
    const placeholders = cats.map((c) => add(c)).join(',');
    where.push(`category IN (${placeholders})`);
  }
  if (freeOnly) where.push('is_free = true');
  if (/^\d{4}-\d{2}-\d{2}$/.test(on)) {
    where.push(`start_at::date = ${add(on)}::date`);
  } else if (when === 'today') where.push(`start_at::date = (now() AT TIME ZONE 'utc')::date`);
  else if (when === 'weekend')
    where.push(
      `EXTRACT(DOW FROM start_at) IN (0,6) AND start_at >= now() AND start_at < now() + interval '7 days'`
    );
  else if (when === 'week') where.push(`start_at < now() + interval '7 days'`);
  else if (when === 'month') where.push(`start_at < now() + interval '31 days'`);

  const hasLocation = Number.isFinite(lat) && Number.isFinite(lon);
  if (hasLocation) {
    const d = `(6371 * 2 * asin(sqrt(
      power(sin(radians(latitude - ${lat}) / 2), 2) +
      cos(radians(${lat})) * cos(radians(latitude)) *
      power(sin(radians(longitude - ${lon}) / 2), 2)
    )))`;
    where.push(`${d} <= ${add(distance)}`);
  }

  const rows = (await sql(
    `SELECT * FROM events WHERE ${where.join(' AND ')} ORDER BY start_at ASC LIMIT 200`,
    values
  )) as EventRow[];

  const feedName = q ? `EventBeacon: ${q}` : 'EventBeacon: events near you';
  const ics = icsForEvents(rows).replace('X-WR-CALNAME:EventBeacon', `X-WR-CALNAME:${feedName}`);

  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="eventbeacon-feed.ics"',
      'Cache-Control': 'public, max-age=900',
    },
  });
}

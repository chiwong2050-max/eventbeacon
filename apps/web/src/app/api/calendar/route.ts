import sql from '@/app/api/utils/sql';

// Returns per-day event counts for a month, near an optional location.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const month = searchParams.get('month') || ''; // YYYY-MM
  const lat = parseFloat(searchParams.get('lat') || '');
  const lon = parseFloat(searchParams.get('lon') || '');
  const distance = parseInt(searchParams.get('distance') || '25', 10) || 25;
  const q = (searchParams.get('q') || '').trim();
  const category = searchParams.get('category') || '';

  if (!/^\d{4}-\d{2}$/.test(month)) {
    return Response.json({ error: 'month must be YYYY-MM' }, { status: 400 });
  }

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
  if (category) where.push(`category = ${add(category)}`);

  const hasLocation = Number.isFinite(lat) && Number.isFinite(lon);
  if (hasLocation) {
    const d = `(6371 * 2 * asin(sqrt(
      power(sin(radians(latitude - ${lat}) / 2), 2) +
      cos(radians(${lat})) * cos(radians(latitude)) *
      power(sin(radians(longitude - ${lon}) / 2), 2)
    )))`;
    where.push(`${d} <= ${add(distance)}`);
  }

  // Day boundaries in the month, computed in the event's local timezone is complex;
  // we bucket by the date in the event's own timezone for accuracy.
  const [y, m] = month.split('-').map(Number);
  const start = `${y}-${String(m).padStart(2, '0')}-01`;
  const endDate = new Date(Date.UTC(y, m, 1)); // first day of next month (UTC)
  const end = endDate.toISOString().slice(0, 10);

  where.push(`(start_at AT TIME ZONE timezone)::date >= ${add(start)}::date`);
  where.push(`(start_at AT TIME ZONE timezone)::date < ${add(end)}::date`);

  const rows = await sql(
    `SELECT (start_at AT TIME ZONE timezone)::date AS day, COUNT(*)::int AS count
     FROM events
     WHERE ${where.join(' AND ')}
     GROUP BY day ORDER BY day`,
    values
  );

  return Response.json({ month, days: rows });
}

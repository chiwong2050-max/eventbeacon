import sql from '@/app/api/utils/sql';
import { PAGE_SIZE } from '@/lib/events';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  const category = searchParams.get('category') || '';
  const freeOnly = searchParams.get('free') === '1';
  const sort = searchParams.get('sort') || 'soonest';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const lat = parseFloat(searchParams.get('lat') || '');
  const lon = parseFloat(searchParams.get('lon') || '');
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';

  const hasLocation = Number.isFinite(lat) && Number.isFinite(lon);
  const values: unknown[] = [];
  const where: string[] = ["status = 'published'", "start_at >= now() - interval '6 hours'"];
  let paramN = 0;
  const add = (v: unknown) => {
    values.push(v);
    return `$${++paramN}`;
  };

  if (q) {
    const p = add(`%${q.toLowerCase()}%`);
    where.push(
      `(LOWER(title) LIKE ${p} OR LOWER(description) LIKE ${p} OR LOWER(COALESCE(organiser_name,'')) LIKE ${p})`
    );
  }
  if (category) where.push(`category = ${add(category)}`);
  if (freeOnly) where.push('is_free = true');
  if (from) where.push(`start_at >= ${add(from)}`);
  if (to) where.push(`start_at <= ${add(to)}`);

  const whereSql = where.join(' AND ');

  // Distance computed in SQL (Haversine) when a location is given.
  const distanceSql = hasLocation
    ? `(6371 * 2 * asin(sqrt(
        power(sin(radians(latitude - ${lat}) / 2), 2) +
        cos(radians(${lat})) * cos(radians(latitude)) *
        power(sin(radians(longitude - ${lon}) / 2), 2)
      )))`
    : 'NULL';

  const orderBy =
    sort === 'nearest' && hasLocation
      ? `${distanceSql} ASC NULLS LAST`
      : sort === 'az'
        ? 'LOWER(title) ASC'
        : 'start_at ASC';

  const countRows = await sql(
    `SELECT COUNT(*)::int AS total FROM events WHERE ${whereSql}`,
    values
  );
  const total = countRows[0]?.total ?? 0;

  const rows = await sql(
    `SELECT id, slug, title, start_at, end_at, timezone, venue_name, suburb, state_region, country,
            category, is_free, price_note, source_name, source_url, image_url, latitude, longitude,
            ${distanceSql} AS distance_km
     FROM events
     WHERE ${whereSql}
     ORDER BY ${orderBy}
     LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    values
  );

  return Response.json({ total, page, pageSize: PAGE_SIZE, events: rows });
}

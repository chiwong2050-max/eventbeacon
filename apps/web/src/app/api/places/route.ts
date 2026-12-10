import sql from '@/app/api/utils/sql';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  const browse = searchParams.get('browse') || '';

  // Hierarchical browse: countries -> states -> towns
  if (browse === 'countries') {
    const rows = await sql(
      `SELECT country, COUNT(*)::int AS places FROM places GROUP BY country ORDER BY country`
    );
    return Response.json({ countries: rows });
  }
  if (browse === 'states') {
    const country = q;
    const rows = await sql(
      `SELECT state_region, COUNT(*)::int AS places FROM places
       WHERE LOWER(country) = LOWER($1) AND state_region IS NOT NULL
       GROUP BY state_region ORDER BY state_region`,
      [country]
    );
    return Response.json({ states: rows });
  }
  if (browse === 'towns') {
    const country = searchParams.get('country') || '';
    const state = searchParams.get('state') || '';
    const rows = await sql(
      `SELECT id, suburb, state_region, country, postcode, latitude, longitude
       FROM places
       WHERE LOWER(country) = LOWER($1) AND LOWER(COALESCE(state_region,'')) = LOWER($2)
       ORDER BY suburb
       LIMIT 60`,
      [country, state]
    );
    return Response.json({ towns: rows });
  }

  // Type-ahead search by suburb or postcode, ranked sensibly:
  // 1. suburb starts with the query  2. postcode starts with it  3. contains
  if (q.length < 2) return Response.json({ places: [] });
  const like = `%${q.toLowerCase()}%`;
  const prefix = `${q.toLowerCase()}%`;
  const rows = await sql(
    `SELECT id, suburb, state_region, country, postcode, latitude, longitude,
       CASE
         WHEN LOWER(suburb) = $2 THEN 0
         WHEN postcode = $2 THEN 1
         WHEN LOWER(suburb) LIKE $3 THEN 2
         WHEN postcode LIKE $3 THEN 3
         ELSE 4
       END AS rank
     FROM places
     WHERE LOWER(suburb) LIKE $1 OR postcode LIKE $1
     ORDER BY rank, LENGTH(suburb), suburb
     LIMIT 8`,
    [like, q, prefix]
  );
  return Response.json({ places: rows });
}

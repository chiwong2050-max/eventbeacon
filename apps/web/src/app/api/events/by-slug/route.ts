import sql from '@/app/api/utils/sql';
import type { EventRow } from '@/lib/events';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug') || '';
  if (!slug) return Response.json({ error: 'missing slug' }, { status: 400 });
  const rows = await sql(`SELECT * FROM events WHERE slug = $1 AND status = 'published'`, [slug]);
  const event = rows[0] as EventRow | undefined;
  if (!event) return Response.json({ error: 'not found' }, { status: 404 });
  return Response.json({ event });
}

import sql from '@/app/api/utils/sql';
import { icsForEvent } from '@/lib/events';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rows = await sql(`SELECT * FROM events WHERE slug = $1 AND status = 'published'`, [slug]);
  const ev = rows[0];
  if (!ev) return new Response('Not found', { status: 404 });
  return new Response(icsForEvent(ev), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${slug}.ics"`,
    },
  });
}

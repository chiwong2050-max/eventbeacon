import sql from '@/app/api/utils/sql';
import { auditLog } from '@/app/api/utils/admin';

function isAdmin(request: Request): boolean {
  return request.headers.get('x-admin-token') === process.env.ADMIN_TOKEN;
}

export async function POST(request: Request) {
  if (!isAdmin(request)) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json();
    if (body.action === 'expire-past') {
      const rows = await sql(
        `UPDATE events SET status='expired', updated_at=now()
         WHERE status='published' AND end_at IS NOT NULL AND end_at < now()
         RETURNING id`
      );
      await auditLog('expire-past', `${rows.length} events expired`);
      return Response.json({ ok: true, count: rows.length });
    }
    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Action failed' }, { status: 500 });
  }
}

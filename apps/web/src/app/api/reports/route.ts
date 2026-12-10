import sql from '@/app/api/utils/sql';
import { auditLog } from '@/app/api/utils/admin';

// Auto-hide an event once it has 3+ reports from different visitors.
async function autoHideIfReported(eventId: number) {
  const rows = await sql(
    `SELECT COUNT(DISTINCT COALESCE(visitor_id, ip_hash, id))::int AS n
     FROM reports WHERE event_id = $1 AND status = 'open'`,
    [eventId]
  );
  const distinct = rows[0]?.n ?? 0;
  if (distinct >= 3) {
    await sql(`UPDATE events SET status = 'hidden', updated_at = now() WHERE id = $1`, [eventId]);
    await auditLog('auto-hide', `event ${eventId} hidden after ${distinct} reports`);
    return true;
  }
  return false;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.event_id || !body.reason) {
      return Response.json({ error: 'Please pick a reason.' }, { status: 400 });
    }

    // Visitor id from the client (a random id kept in the browser) — used to
    // count distinct reporters. Falls back to a hash of the IP.
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const ipHash = Buffer.from(ip).toString('base64').slice(0, 24);
    const visitorId = body.visitor_id ? String(body.visitor_id).slice(0, 64) : null;

    await sql(
      `INSERT INTO reports (event_id, reason, note, visitor_id, ip_hash)
       VALUES ($1,$2,$3,$4,$5)`,
      [
        Number(body.event_id),
        String(body.reason).slice(0, 200),
        body.note ? String(body.note).slice(0, 1000) : null,
        visitorId,
        ipHash,
      ]
    );

    const hidden = await autoHideIfReported(Number(body.event_id));
    return Response.json({ ok: true, auto_hidden: hidden });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Sending failed. Please try again.' }, { status: 500 });
  }
}

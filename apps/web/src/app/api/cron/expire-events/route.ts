import sql from '@/app/api/utils/sql';
import { auditLog } from '@/app/api/utils/admin';

// Cron job: mark events expired once they're over, archive them after 90 days.
//
// HOW TO USE (documented for self-hosting):
//   Call this URL once per day with the secret token:
//     GET /api/cron/expire-events?token=YOUR_CRON_SECRET
//   Set CRON_SECRET in your environment variables. Example crontab entry:
//     0 3 * * * curl -s "https://localeventfinder.community/api/cron/expire-events?token=YOUR_CRON_SECRET"
//   On Vercel or similar, add a scheduled request to this URL daily.

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token') || request.headers.get('x-cron-token') || '';
  if (!process.env.CRON_SECRET || token !== process.env.CRON_SECRET) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // 1. Expire published events whose end (or start) has passed.
    const expired = await sql(
      `UPDATE events SET status = 'expired', updated_at = now()
       WHERE status = 'published'
         AND COALESCE(end_at, start_at) < now() - interval '6 hours'
       RETURNING id`
    );

    // 2. Archive expired events older than 90 days (pages come offline).
    const archived = await sql(
      `UPDATE events SET status = 'archived', updated_at = now()
       WHERE status = 'expired'
         AND COALESCE(end_at, start_at) < now() - interval '90 days'
       RETURNING id`
    );

    await auditLog('cron-expire', `${expired.length} expired, ${archived.length} archived`);

    return Response.json({
      ok: true,
      expired: expired.length,
      archived: archived.length,
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Job failed' }, { status: 500 });
  }
}

import sql from '@/app/api/utils/sql';

// Simple per-visitor rate limit: 5 messages per hour.
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const window = 60 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < window);
  if (list.length >= 5) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    // Hidden spam trap: real users never fill this field.
    if (body.website) return Response.json({ ok: true });

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (rateLimited(ip)) {
      return Response.json(
        { error: 'You have sent several messages already. Please try again later.' },
        { status: 429 }
      );
    }

    const message = String(body.message || '').trim();
    if (!message) {
      return Response.json({ error: 'Please write a short message.' }, { status: 400 });
    }

    await sql(`INSERT INTO feedback (kind, message, email, page_url) VALUES ($1,$2,$3,$4)`, [
      body.kind === 'idea' ? 'idea' : 'problem',
      message.slice(0, 1000),
      body.email ? String(body.email).slice(0, 200) : null,
      body.page_url ? String(body.page_url).slice(0, 500) : null,
    ]);
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Sending failed. Please try again.' }, { status: 500 });
  }
}

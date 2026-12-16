import sql from '@/app/api/utils/sql';

function token(): string {
  return (
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2) +
    Date.now().toString(36)
  );
}

// Rate limit: max 5 sign-ups per visitor per hour (in-memory, per server instance).
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const window = 60 * 60 * 1000; // one hour
  const list = (hits.get(ip) || []).filter((t) => now - t < window);
  if (list.length >= 5) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

function clean(value: unknown, max: number): string | null {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;
}

// Sign up: save email + what the person wants to hear about (an area page path or
// a category), plus confirm/unsubscribe tokens for later (no emails are sent from
// this request — a scheduled job sends the digests).
export async function POST(request: Request) {
  try {
    const body = await request.json();
    // Honeypot: real users never fill this hidden field.
    if (body.website) {
      return Response.json({ ok: true });
    }
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (rateLimited(ip)) {
      return Response.json(
        { error: 'Too many sign-ups from this connection. Please try again later.' },
        { status: 429 }
      );
    }

    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!body.consent) {
      return Response.json({ error: 'Please tick the consent box to sign up.' }, { status: 400 });
    }

    const placeSlug = clean(body.place_slug, 300);
    const category = clean(body.category, 80);

    // Already waiting on this list (same email, same area or category): leave the
    // existing row alone rather than adding duplicates.
    const existing = await sql(
      `SELECT 1 FROM newsletter_signups
       WHERE LOWER(email) = LOWER($1)
         AND COALESCE(place_slug, '') = $2
         AND COALESCE(category, '') = $3
         AND unsubscribed_at IS NULL
       LIMIT 1`,
      [email, placeSlug || '', category || '']
    );
    if (existing.length > 0) {
      return Response.json({ ok: true, already: true });
    }

    const confirmToken = token();
    const unsubToken = token();

    await sql(
      `INSERT INTO newsletter_signups
         (email, suburb, postcode, latitude, longitude, place_slug, category, confirm_token, unsubscribe_token)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        email,
        clean(body.suburb, 120),
        clean(body.postcode, 20),
        body.latitude != null ? Number(body.latitude) : null,
        body.longitude != null ? Number(body.longitude) : null,
        placeSlug,
        category,
        confirmToken,
        unsubToken,
      ]
    );

    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

// Confirm or unsubscribe via token (one click, no sign-in).
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const confirm = searchParams.get('confirm');
  const unsub = searchParams.get('unsubscribe');

  if (confirm) {
    const rows = await sql(
      `UPDATE newsletter_signups SET confirmed_at = now() WHERE confirm_token = $1 AND confirmed_at IS NULL RETURNING id`,
      [confirm]
    );
    return Response.json({ ok: rows.length > 0, action: 'confirm' });
  }
  if (unsub) {
    const rows = await sql(
      `UPDATE newsletter_signups SET unsubscribed_at = now() WHERE unsubscribe_token = $1 AND unsubscribed_at IS NULL RETURNING id`,
      [unsub]
    );
    return Response.json({ ok: rows.length > 0, action: 'unsubscribe' });
  }
  return Response.json({ error: 'Missing token' }, { status: 400 });
}

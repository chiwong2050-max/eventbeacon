import sql from '@/app/api/utils/sql';

function token(): string {
  return (
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2) +
    Date.now().toString(36)
  );
}

// Sign up: save email + place, store a confirm token for later (no emails sent yet).
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!body.consent) {
      return Response.json({ error: 'Please tick the consent box to sign up.' }, { status: 400 });
    }

    const confirmToken = token();
    const unsubToken = token();

    await sql(
      `INSERT INTO newsletter_signups (email, suburb, postcode, latitude, longitude, confirm_token, unsubscribe_token)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        email,
        body.suburb || null,
        body.postcode || null,
        body.latitude != null ? Number(body.latitude) : null,
        body.longitude != null ? Number(body.longitude) : null,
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

// Confirm or unsubscribe via token.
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

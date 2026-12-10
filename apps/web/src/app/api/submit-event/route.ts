import sql from '@/app/api/utils/sql';
import { slugify } from '@/lib/events';

// Rule-based spam and rude-word check. Returns reasons if the submission
// looks suspicious — those events go to admin review instead of publishing.
function spamCheck(title: string, description: string, url: string): string[] {
  const reasons: string[] = [];
  const text = `${title} ${description} ${url}`.toLowerCase();
  const rudeWords = ['fuck', 'shit', 'cunt', 'bitch', 'bastard', 'wanker'];
  const spamWords = ['viagra', 'casino', 'crypto', 'forex', 'loan', 'escort', 'porn', 'xxx'];
  if (rudeWords.some((w) => text.includes(w))) reasons.push('Contains rude language');
  if (spamWords.some((w) => text.includes(w))) reasons.push('Looks like spam');
  const links = (description.match(/https?:\/\//g) || []).length;
  if (links >= 3) reasons.push('Too many links in the description');
  if (title.length > 20 && title === title.toUpperCase()) reasons.push('Title is all caps');
  return reasons;
}

// Rate limit: max 5 submissions per visitor per day (in-memory, per server instance).
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const window = 24 * 60 * 60 * 1000; // one day
  const list = (hits.get(ip) || []).filter((t) => now - t < window);
  if (list.length >= 5) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    // Honeypot: real users never fill this hidden field.
    if (body.website) {
      return Response.json({ ok: true });
    }
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (rateLimited(ip) || rateLimited('global')) {
      return Response.json(
        { error: "You've reached the daily limit of 5 submissions. Please try again tomorrow." },
        { status: 429 }
      );
    }

    const required = ['title', 'start_at', 'suburb', 'category', 'organiser_name', 'source_url'];
    for (const field of required) {
      if (!body[field] || String(body[field]).trim() === '') {
        return Response.json({ error: `Please fill in: ${field}` }, { status: 400 });
      }
    }

    // Block duplicates: same title + start time + venue.
    const dup = await sql(
      `SELECT 1 FROM events
       WHERE LOWER(title) = LOWER($1) AND start_at = $2::timestamptz
         AND LOWER(COALESCE(venue_name,'')) = LOWER($3)
       LIMIT 1`,
      [body.title, body.start_at, body.venue_name || '']
    );
    if (dup.length > 0) {
      return Response.json(
        {
          error:
            'This event looks like it has already been submitted — same title, time and venue.',
        },
        { status: 409 }
      );
    }

    let slug = slugify(body.title);
    const existing = await sql(`SELECT 1 FROM events WHERE slug = $1`, [slug]);
    if (existing.length > 0) slug = `${slug}-${Date.now().toString(36)}`;

    // Rule-based check: suspicious submissions are flagged for admin review.
    const flags = spamCheck(body.title, body.description || '', body.source_url || '');
    if (flags.length > 0) {
      console.log(`Submission flagged for review: ${flags.join(', ')}`);
    }

    await sql(
      `INSERT INTO events
        (slug, title, description, start_at, end_at, timezone, venue_name, address_text,
         suburb, state_region, country, postcode, latitude, longitude, category, is_free,
         price_note, organiser_name, source, source_name, source_url, image_url, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'community',$19,$20,$21,'pending')`,
      [
        slug,
        String(body.title).slice(0, 200),
        String(body.description || '').slice(0, 2000),
        body.start_at,
        body.end_at || null,
        body.timezone || 'Australia/Melbourne',
        body.venue_name || null,
        body.address_text || null,
        body.suburb,
        body.state_region || null,
        body.country || 'Australia',
        body.postcode || null,
        body.latitude ? Number(body.latitude) : null,
        body.longitude ? Number(body.longitude) : null,
        body.category,
        body.is_free === true || body.is_free === 'true',
        body.price_note || null,
        String(body.organiser_name).slice(0, 200),
        String(body.source_name || 'Organiser page').slice(0, 200),
        String(body.source_url),
        body.image_url || null,
      ]
    );

    return Response.json({ ok: true, slug });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: 'Something went wrong. Nothing was saved. Please try again.' },
      { status: 500 }
    );
  }
}

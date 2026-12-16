# EventBeacon

A free directory of local, family-friendly events — markets, classes, meetups, sport, music and community days. Every listing links to the organiser's own page; EventBeacon never sells tickets.

## What it does

- Search events by suburb/postcode or "Near me", with filters for category, distance, date and free-only.
- Month calendar showing how many events are on each day near a chosen place.
- Area landing pages (country → state → suburb) and category pages, all generated from real database values.
- Event detail pages with schema.org Event JSON-LD, Open Graph/Twitter cards, .ics download, map, and directions.
- Free 4-step event submission with review, duplicate blocking, spam checks and rate limits.
- Report-an-event flow with auto-hide at 3+ distinct reporters.
- Newsletter signups with confirm/unsubscribe tokens (no emails sent from inside the app yet).
- Admin dashboard: events table with bulk actions, edit form with map pin picker, feed importer (ICS/CSV), reports queue, stats, audit log, CSV exports.
- 11 languages (English, Spanish, French, German, Portuguese, Italian, Chinese Simplified, Japanese, Korean, Arabic RTL, Hindi) with locale-prefixed URLs.
- SEO: server-rendered titles/descriptions/canonicals, sitemap.xml, robots.txt, llms.txt, JSON-LD (WebSite, Organization, BreadcrumbList, FAQPage, Event).

## Folder map

```
apps/
  web/                    # Next.js 16 App Router web app
    src/
      app/                # Pages (App Router) and API routes
        api/              # Backend serverless functions
        admin/            # Admin dashboard (token-protected)
        event/[slug]/     # Event detail page
        events/           # Search results + category pages
        events-in/        # Area landing pages (country/state/suburb)
        calendar/         # Month calendar
        submit/           # 4-step submission wizard
        ...               # about, faq, contact, privacy, terms, saved, browse
      components/         # React components (EventCard, EventMap, LocationPicker, ...)
      lib/                # Shared code (events.ts, i18n.ts, site.ts, profanity.ts)
      middleware.ts       # Locale prefixing + cookie
    public/               # Static files (llms.txt, favicon)
    docs/                 # This documentation
  mobile/                 # Expo/React Native app (scaffolded, not the focus)
publisher/               # Deployment tooling
```

## Database tables (PostgreSQL)

| Table | Fields |
|---|---|
| `events` | id, slug (unique), title, description, start_at, end_at, timezone, venue_name, address_text, suburb, state_region, country, postcode, latitude, longitude, category, is_free, price_note, organiser_name, source, source_name, source_url, image_url, status (`pending`/`published`/`hidden`/`expired`/`archived`), created_at, updated_at |
| `places` | id, suburb, state_region, country, postcode, latitude, longitude |
| `reports` | id, event_id (FK), reason, note, visitor_id, ip_hash, admin_note, status (`open`/`dismissed`), created_at |
| `feedback` | id, kind (`problem`/`idea`/`feedback`/`done-*`), message, email, page_url, created_at |
| `newsletter_signups` | id, email, suburb, postcode, latitude, longitude, place_slug, category, confirm_token, confirmed_at, unsubscribe_token, unsubscribed_at, consent_at, created_at |
| `feed_sources` | id, name, kind (`ics`/`csv`), url, trusted, enabled, last_run_at, last_result |
| `audit_log` | id, action, detail, created_at |

## Environment variables and secrets

Names only — set the values in your own environment. Never commit real values.

| Name | What it is for |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Neon or plain Postgres). Required. |
| `ADMIN_TOKEN` | Secret token that protects the `/admin` dashboard and admin API. Required. |
| `CRON_SECRET` | Secret token that protects the `/api/cron/expire-events` cron endpoint. Required. |
| `SITE_URL` / `NEXT_PUBLIC_SITE_URL` | Canonical base URL (e.g. `https://localeventfinder.community`). Used for sitemap, robots, canonicals, JSON-LD. Defaults to `https://localeventfinder.community`. |
| `AUTH_SECRET` | better-auth signing secret (only if auth is enabled). |
| `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL` | better-auth configuration (only if auth is enabled). |
| `NEXT_PUBLIC_CREATE_APP_URL` | Internal platform base URL (Anything-hosted only; not needed on your own server). |
| `ANYTHING_PROJECT_TOKEN` | Internal platform token (Anything-hosted only; not needed on your own server). |

## How to run it locally

1. Install Node.js 20+ and PostgreSQL 17 (or use a Neon free tier).
2. `cd apps/web && yarn install`
3. Set the environment variables above in `.env.local` (at minimum `DATABASE_URL`, `ADMIN_TOKEN`, `CRON_SECRET`).
4. `yarn dev` — the site runs at http://localhost:3000.
5. Import places data via the admin dashboard (Places tab) so the location picker and geocoding work.

## How to build it

```
cd apps/web
yarn build
yarn start        # serves the production build
```

## Moving to our own server

Step-by-step for a plain Linux VPS (Ubuntu 22.04+) with Node and PostgreSQL.

### 1. Install system packages

```
sudo apt update
sudo apt install -y nodejs npm postgresql nginx
```

(Or install Node 20 via NodeSource if the distro version is old.)

### 2. Set up PostgreSQL

```
sudo -u postgres psql
CREATE DATABASE eventbeacon;
CREATE USER eventbeacon_user WITH PASSWORD 'choose-a-strong-password';
GRANT ALL PRIVILEGES ON DATABASE eventbeacon TO eventbeacon_user;
\q
```

### 3. Import the database

Get a dump from the current host, then:

```
pg_dump -h <current-host> -U <user> -d <db> --format=plain > dump.sql
psql -h localhost -U eventbeacon_user -d eventbeacon < dump.sql
```

If you do not have a dump, create the tables from the schema in this README (the app creates no tables itself; use the schema in the database panel or ask for a fresh dump).

### 4. Deploy the app

```
git clone <your-repo> /var/www/eventbeacon
cd /var/www/eventbeacon/apps/web
yarn install
```

Create `.env.local` with the real values:

```
DATABASE_URL=postgres://eventbeacon_user:...@localhost:5432/eventbeacon
ADMIN_TOKEN=...
CRON_SECRET=...
SITE_URL=https://your-domain.example
```

Build and run:

```
yarn build
npx pm2 start "yarn start" --name eventbeacon   # or use systemd
```

### 5. Reverse proxy with nginx

```
server {
  listen 80;
  server_name your-domain.example;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Enable with `sudo ln -s /etc/nginx/sites-available/eventbeacon /etc/nginx/sites-enabled/ && sudo nginx -t && sudo systemctl reload nginx`, then add HTTPS with `sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx`.

### 6. Set up the cron job

```
crontab -e
# Add (runs daily at 3am):
0 3 * * * curl -s "https://your-domain.example/api/cron/expire-events?token=YOUR_CRON_SECRET"
```

### 7. Anything-only features and what to replace them with

| Anything-only feature | Where it is used | What to replace it with on your own server |
|---|---|---|
| `NEXT_PUBLIC_CREATE_APP_URL` | Event page canonical/JSON-LD URLs | Already replaced by `SITE_URL` in `src/lib/site.ts` — nothing to do. |
| `ANYTHING_PROJECT_TOKEN` + `/integrations/...` proxy | Not used by EventBeacon's core features | Nothing to replace; the app calls your own database and external APIs directly. |
| Platform database panel | Managing the Neon database | Use `psql` or a GUI like pgAdmin/DBeaver. |
| Platform dev server / preview | Development | `yarn dev` locally. |
| Platform upload helper (`useUpload`) | Not used by EventBeacon (image links are URLs, not uploads) | Nothing to replace. |

### SITE_URL

`SITE_URL` (or `NEXT_PUBLIC_SITE_URL`) is the single canonical base URL used for sitemap.xml, robots.txt, canonical links, Open Graph URLs and JSON-LD. Set it to your own domain when self-hosting. It is read in `apps/web/src/lib/site.ts`.

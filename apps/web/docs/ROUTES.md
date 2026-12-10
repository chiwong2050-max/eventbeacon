# EventBeacon — Routes

## Page routes

| Route | Purpose | Who | Inputs |
|---|---|---|---|
| `/` | Home: search, upcoming events, categories, newsletter signup | Public | — |
| `/browse` | Hub listing all main sections | Public | — |
| `/events` | Search results with filters, list/map views, pagination | Public | `?q`, `?cat`, `?free`, `?sort`, `?lat`, `?lon`, `?distance`, `?when`, `?on`, `?page` |
| `/events/[category]` | Category landing page (e.g. `/events/markets-and-food`) | Public | category slug, `?page` |
| `/events-in/[country]` | Country landing page with state links | Public | country slug |
| `/events-in/[country]/[state]` | State landing page with town links | Public | country, state slugs |
| `/events-in/[country]/[state]/[suburb]` | Suburb landing page with events, nearby areas, categories | Public | country, state, suburb slugs, `?page` |
| `/event/[slug]` | Event detail page with JSON-LD, map, actions | Public | event slug |
| `/calendar` | Month calendar with per-day counts and day lists | Public | place picker (client) |
| `/submit` | 4-step event submission wizard | Public | form fields |
| `/host-a-local-event` | Tips and printable checklist for organisers | Public | — |
| `/saved` | Events saved on this device | Public (device-local) | — |
| `/about` | About the site | Public | — |
| `/faq` | Frequently asked questions | Public | — |
| `/contact` | Contact form | Public | form fields |
| `/privacy` | Privacy policy | Public | — |
| `/terms` | Terms of use | Public | — |
| `/unsubscribe` | Newsletter unsubscribe via token | Public | `?token` |
| `/admin` | Admin dashboard (token-protected) | Admin | admin token |
| `/robots.txt` | Crawler rules | Public | — |
| `/sitemap.xml` | Sitemap generated from the database | Public | — |
| `/llms.txt` | Plain description for AI crawlers | Public | — |

## API routes

| Route | Purpose | Who | Inputs |
|---|---|---|---|
| `GET /api/events` | Search events with filters, pagination | Public | `?q`, `?category`, `?free`, `?sort`, `?page`, `?lat`, `?lon`, `?from`, `?to` |
| `GET /api/events/by-slug` | Single event by slug | Public | `?slug` |
| `GET /api/events/[slug]/ics` | .ics download for one event | Public | event slug |
| `GET /api/calendar` | Per-day event counts for a month | Public | `?month` (YYYY-MM), `?lat`, `?lon`, `?distance`, `?q`, `?category` |
| `GET /api/places` | Suburb/postcode type-ahead + browse hierarchy | Public | `?q`, or `?browse=countries\|states\|towns` |
| `GET /api/feed/ics` | Subscribable .ics feed for a search | Public | same filters as `/api/events` |
| `POST /api/submit-event` | Submit an event (honeypot, rate limit, spam check) | Public | JSON body |
| `POST /api/reports` | Report an event (auto-hides at 3+ distinct reporters) | Public | JSON: `event_id`, `reason`, `note`, `visitor_id` |
| `POST /api/feedback` | Footer feedback form (honeypot, rate limit) | Public | JSON: `kind`, `message`, `email`, `page_url`, `website` |
| `POST /api/newsletter` | Newsletter signup (stores confirm + unsubscribe tokens) | Public | JSON: `email`, `consent`, `suburb`, `postcode`, `latitude`, `longitude` |
| `GET /api/newsletter` | Confirm or unsubscribe via token | Public | `?confirm=…` or `?unsubscribe=…` |
| `GET /api/cron/expire-events` | Expire old events, archive after 90 days | Cron (secret) | `?token=CRON_SECRET` |
| `GET /api/admin` | Admin data: events, feedback, reports, feeds, stats, audit | Admin | header `x-admin-token`, `?status`, `?q`, `?sort` |
| `POST /api/admin` | Admin actions (approve, hide, delete, bulk, edit-event, run-feed, add-feed, delete-feed, import-csv, import-places, export-events, export-newsletter, export-feedback, feedback-done, report-dismiss) | Admin | header `x-admin-token`, JSON body |
| `GET /api/admin/feed-template` | CSV template download for feed imports | Admin | — |
| `GET /api/auth/[...all]` | better-auth handler (if auth enabled) | Public | — |
| `GET /api/session` | Session check | Public | — |

# Deploying EventBeacon

Self-hosted deployment notes for a Linux server (Node 22, PostgreSQL, nginx).
See `MIGRATION.md` for the full environment, database restore, uploads and
sign-in details.

## Requirements

- Node.js 22 (see `.nvmrc`).
- Yarn 4.14.1 (pinned in `package.json` and `.yarnrc.yml`). Run it with
  `node .yarn/releases/yarn-4.14.1.cjs`, or with a global `yarn` once it reports
  4.14.1.
- PostgreSQL (Neon, or any plain Postgres host).

## Install

From the repository root:

```
YARN_ENABLE_IMMUTABLE_INSTALLS=false yarn install
```

The first install may update `yarn.lock`; that is expected on a fresh export.
After it succeeds, `.yarnrc.yml` sets `enableImmutableInstalls: true`, so later
installs enforce the lockfile (use `yarn install` as usual on the server).

## Build

```
cd apps/web && yarn build
```

`APP_URL` must be set when building: `next.config.js` derives `NEXT_PUBLIC_APP_URL`
from it, so links to uploaded files are baked in at build time.

## Start

```
cd apps/web && yarn start -p "${PORT:-3064}"
```

On the production server the app runs behind nginx: nginx terminates TLS for
`https://localeventfinder.community` and proxies to the app on
`127.0.0.1:3064` (bound via `PORT=3064`). The app is supervised by systemd, which
restarts it on failure and starts it on boot. Pass through `Host`,
`X-Forwarded-For` and `X-Forwarded-Proto`.

## Locale routing

Language prefixes (`/es/events`, `/fr/about`, …) are stripped by the `rewrites()`
rules in `apps/web/next.config.js`. English stays on the unprefixed, canonical
URLs (`/`, `/events`, …); the other languages are served from `/<locale>/...`.
`src/proxy.ts` reads the first path segment and passes the locale to the app on
the `x-eb-locale` request header.

## Expire-events cron

A daily cron calls the expire-events endpoint to hide events that have ended:

```
0 3 * * * curl -fsS "https://localeventfinder.community/api/cron/expire-events?token=$CRON_SECRET"
```

The endpoint accepts the secret either as `?token=...` or in the `x-cron-token`
header. Set `CRON_SECRET` in the host environment (see below).

## Environment variables (names only)

Set these in the host's environment settings (never commit real values; see
`.env.example`).

Required:

- `DATABASE_URL`
- `APP_URL` — public URL, e.g. `https://localeventfinder.community`
- `BETTER_AUTH_SECRET` — keep stable after setup

Optional (only for the features you use):

- `NEXT_PUBLIC_SITE_URL` — canonical base URL (defaults to `https://localeventfinder.community`)
- `BETTER_AUTH_URL`
- `BETTER_AUTH_TRUSTED_ORIGINS`
- `ADMIN_TOKEN`
- `CRON_SECRET`
- `NEXT_PUBLIC_AUTH_PROVIDERS`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`, `APPLE_APP_BUNDLE_IDENTIFIER`
- `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_ENDPOINT`, `S3_PUBLIC_URL`

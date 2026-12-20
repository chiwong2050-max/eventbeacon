const path = require('node:path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    validateRSCRequestHeaders: false,
    prefetchInlining: false,
  },
  env: {
    NEXT_PUBLIC_APP_URL: process.env.APP_URL,
    NEXT_PUBLIC_CREATE_BASE_URL: process.env.APP_URL,
  },
  serverExternalPackages: [
    '@neondatabase/serverless',
    'ws',
    '@better-auth/kysely-adapter',
    'kysely',
  ],
  // Resolve leftover `@auth/create` imports to local shims (see src/lib/auth-create-compat).
  turbopack: {
    resolveAlias: {
      '@auth/create/react': './src/lib/auth-create-compat/react.tsx',
      '@auth/create': './src/lib/auth-create-compat/index.ts',
    },
  },
  webpack: (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      '@auth/create/react': path.join(__dirname, 'src/lib/auth-create-compat/react.tsx'),
      '@auth/create': path.join(__dirname, 'src/lib/auth-create-compat/index.ts'),
    };
    return config;
  },
  headers() {
    return [
      {
        // Crawler-facing files: cache briefly so crawlers can't overload the
        // server, but still pick up changes quickly.
        source: '/sitemap.xml',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=600, s-maxage=600' }],
      },
      {
        // Child sitemaps referenced by the sitemap index.
        source: '/sitemap/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=600, s-maxage=600' }],
      },
      {
        source: '/robots.txt',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600' }],
      },
      {
        source: '/llms.txt',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, s-maxage=86400' }],
      },
    ];
  },
  // Locale-prefixed URLs render the unprefixed (English) routes. The active
  // locale is set on the request as `x-eb-locale` by proxy.ts. We deliberately
  // do NOT rewrite in proxy.ts: behind nginx req.nextUrl is the internal host,
  // so a rewrite there tries to proxy to https://localhost and fails.
  async rewrites() {
    return [
      {
        source: '/:locale(en|es|fr|de|pt|it|zh|ja|ko|ar|hi)',
        destination: '/',
      },
      {
        source: '/:locale(en|es|fr|de|pt|it|zh|ja|ko|ar|hi)/:path*',
        destination: '/:path*',
      },
    ];
  },
};

module.exports = nextConfig;

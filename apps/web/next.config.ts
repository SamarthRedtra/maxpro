import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const frappeUrl = (process.env.FRAPPE_URL ?? 'http://127.0.0.1:8009').replace(/\/$/, '');

const nextConfig: NextConfig = {
  // A second dev server in this folder needs a build directory of its own (docs/42-sign-in-testing.md).
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  reactStrictMode: true,
  poweredByHeader: false,
  // An assistant answer can take up to 45 seconds; the default would cut it off at 30.
  experimental: {proxyTimeout: 60_000},
  // Same-origin proxy to the Frappe backend: the browser only talks to this origin, so the
  // HTTP-only `sid` session cookie and CSRF token work without cross-site cookies or CORS.
  async rewrites() {
    return [
      {source: '/frappe/api/:path*', destination: `${frappeUrl}/api/:path*`},
      {source: '/frappe/files/:path*', destination: `${frappeUrl}/files/:path*`},
      {source: '/frappe/private/files/:path*', destination: `${frappeUrl}/private/files/:path*`},
      {source: '/files/:path*', destination: `${frappeUrl}/files/:path*`},
    ];
  },
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);

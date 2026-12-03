import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const frappeUrl = (process.env.FRAPPE_URL ?? 'http://127.0.0.1:8009').replace(/\/$/, '');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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

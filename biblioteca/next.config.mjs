const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: CSP },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  serverExternalPackages: ['mysql2', 'bcryptjs', 'nodemailer', '@napi-rs/canvas', 'pdfjs-dist'],
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      // o navegador confere o service worker e o manifesto a cada visita: nada de cache velho
      { source: '/service-worker.js', headers: [{ key: 'Cache-Control', value: 'no-cache, max-age=0' }, { key: 'Content-Type', value: 'text/javascript; charset=utf-8' }] },
      { source: '/manifest.json', headers: [{ key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' }, { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
    ];
  },
};
export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
  poweredByHeader: false,
  images: {
    localPatterns: [
      { pathname: '/images/**', search: '' },
      { pathname: '/favicon/**', search: '' },
    ],
    remotePatterns: [],
  },
  async headers() {
    const headers = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), payment=(), fullscreen=(self "https://www.canva.com" "https://www.youtube-nocookie.com")',
      },
    ];
    if (process.env.NODE_ENV === 'production') {
      headers.push({ key: 'Strict-Transport-Security', value: 'max-age=63072000' });
    }
    return [{ source: '/:path*', headers }];
  },
};

export default nextConfig;

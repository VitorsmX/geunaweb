import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { strapiOrigin } from '@/config/environment';
import { archiveMediaOrigin, canvaOrigin, youtubeEmbedOrigin } from '@/domain/links';

export function proxy(request: NextRequest) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new NextResponse(null, { status: 405, headers: { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' } });
  }
  if (request.nextUrl.search.length > 2048 || request.nextUrl.pathname.length > 4096) {
    return new NextResponse(null, { status: 414, headers: { 'Cache-Control': 'no-store' } });
  }

  const nonce = randomBytes(16).toString('base64');
  const development = process.env.NODE_ENV === 'development';
  const media = [archiveMediaOrigin, strapiOrigin()].filter(Boolean).join(' ');
  const policy = [
    "default-src 'none'",
    "script-src 'nonce-" + nonce + "' 'strict-dynamic'" + (development ? " 'unsafe-eval'" : ''),
    "style-src 'self' 'nonce-" + nonce + "'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' " + media,
    "media-src 'self' " + media,
    "font-src 'self'",
    "connect-src 'self'" + (development ? ' ws://localhost:* ws://127.0.0.1:*' : ''),
    'frame-src ' + canvaOrigin + ' ' + youtubeEmbedOrigin,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = {
  matcher: ['/((?!_next/|images/|favicon[./]|robots\\.txt|sitemap\\.xml|google3822523c1e402ed8\\.html).*)'],
};

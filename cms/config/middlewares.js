'use strict';

const maxFileSize = 40 * 1024 * 1024;

module.exports = ({ env }) => [
  'global::request-logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'frame-ancestors': ["'none'"],
          'img-src': ["'self'", 'data:', 'blob:'],
          'media-src': ["'self'", 'blob:'],
        },
      },
      frameguard: { action: 'deny' },
    },
  },
  { name: 'strapi::cors', config: { origin: [], credentials: false } },
  {
    name: 'global::request-protection',
    config: {
      publicUrl: env('PUBLIC_URL', 'http://127.0.0.1:1337'),
      trustProxy: env.bool('TRUST_PROXY', false),
      trustedProxyCidrs: env.array('TRUSTED_PROXY_CIDRS', []),
      trustRailwayEdge: env.bool('TRUST_RAILWAY_EDGE', false),
      railwayPublicDomain: env('RAILWAY_PUBLIC_DOMAIN'),
      railwayTcpDomain: env('RAILWAY_TCP_PROXY_DOMAIN'),
    },
  },
  'strapi::query',
  {
    name: 'strapi::body',
    config: {
      jsonLimit: '1mb',
      formLimit: '1mb',
      textLimit: '1mb',
      formidable: { maxFileSize, maxTotalFileSize: 2 * maxFileSize, maxFiles: 10 },
    },
  },
  'global::account-protection',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];

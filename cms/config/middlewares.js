'use strict';

const maxFileSize = 40 * 1024 * 1024;

module.exports = [
  'strapi::logger',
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
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
];

'use strict';

module.exports = {
  upload: {
    config: {
      sizeLimit: 40 * 1024 * 1024,
      security: {
        allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm'],
      },
    },
  },
};

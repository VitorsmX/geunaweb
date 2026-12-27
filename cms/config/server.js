'use strict';

module.exports = ({ env }) => {
  const keys = env.array('APP_KEYS', []);
  if (keys.length < 2 || keys.some((key) => key.length < 32) || new Set(keys).size !== keys.length) {
    throw new Error('APP_KEYS precisa de pelo menos duas chaves distintas de 32 ou mais caracteres.');
  }
  return {
    host: env('HOST', '127.0.0.1'),
    port: env.int('PORT', 1337),
    url: env('PUBLIC_URL', 'http://127.0.0.1:1337'),
    proxy: { koa: env.bool('TRUST_PROXY', false) || env.bool('TRUST_RAILWAY_EDGE', false) },
    app: { keys },
    transfer: { remote: { enabled: false } },
  };
};

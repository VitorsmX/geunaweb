'use strict';

const { createHmac, hkdfSync } = require('node:crypto');
const { RateLimiterMemory, RateLimiterPostgres, RateLimiterRes } = require('rate-limiter-flexible');

const states = new WeakMap();
const unavailable = { status: 503, retryAfter: 5 };
const profiles = {
  auth: { global: [180, 60], client: [10, 60] },
  upload: { global: [180, 60], client: [18, 60] },
  api: { global: [1200, 60], client: [240, 60] },
  anonymous: { global: [240, 60], client: [20, 60] },
  read: { global: [1200, 60], client: [240, 60] },
  write: { global: [240, 60], client: [55, 60] },
};

function options(prefix, [points, duration]) {
  return { keyPrefix: 'geu_' + prefix, points, duration };
}

function exceeded(milliseconds) {
  return { status: 429, retryAfter: Math.max(1, Math.ceil(milliseconds / 1000)) };
}

async function createStore(strapi) {
  if (strapi.config.get('database.connection.client') !== 'postgres') {
    return { make: (config) => new RateLimiterMemory(config) };
  }

  const postgres = {
    storeClient: strapi.db.connection,
    storeType: 'knex',
    tableName: 'geu_rate_limits',
    clearExpiredByTimeout: false,
  };
  const cleanupLimiter = await new Promise((resolve, reject) => {
    const instance = new RateLimiterPostgres({ ...postgres, ...options('maintenance', [1, 1]) }, (error) => {
      if (error) reject(error);
      else resolve(instance);
    });
  });
  const timer = setInterval(() => { void cleanupLimiter.clearExpired(Date.now()); }, 5 * 60 * 1000);
  timer.unref();
  return {
    make: (config) => new RateLimiterPostgres({
      ...postgres,
      ...config,
      tableCreated: true,
      inMemoryBlockOnConsumed: config.points + 1,
    }),
    stop: () => clearInterval(timer),
  };
}

async function startTrafficLimits(strapi) {
  const store = await createStore(strapi);
  const appKey = strapi.config.get('server.app.keys')[0];
  const key = Buffer.from(hkdfSync('sha256', Buffer.from(appKey), Buffer.alloc(0), 'geu/cms/traffic-identity/v1', 32));
  const identity = (purpose, value) => createHmac('sha256', key).update(purpose + '\0' + value).digest('base64url');
  const limits = Object.fromEntries(Object.entries(profiles).map(([name, profile]) => [name, {
    global: store.make(options(name + '_all', profile.global)),
    client: store.make(options(name + '_ip', profile.client)),
  }]));
  const admission = new RateLimiterMemory(options('admission', [1500, 60]));
  const authSustained = store.make(options('auth_sustained', [32, 900]));
  const account = store.make(options('auth_account', [18, 900]));
  let pending = 0;

  async function consume(work) {
    if (pending >= 32) return unavailable;
    pending++;
    const attempt = Promise.resolve().then(work).then(() => undefined, (error) => {
      if (error instanceof RateLimiterRes) return exceeded(error.msBeforeNext);
      return unavailable;
    }).finally(() => { pending--; });

    // Quando a resposta expira, a operação ainda ocupa sua vaga até o banco responder.
    let timer;
    const deadline = new Promise((resolve) => {
      timer = setTimeout(() => resolve(unavailable), 2000);
      timer.unref();
    });
    try {
      return await Promise.race([attempt, deadline]);
    } finally {
      clearTimeout(timer);
    }
  }

  states.set(strapi, {
    async request(profile, ip) {
      const { client, global } = limits[profile];
      const hashed = identity('ip', ip);
      const blocked = client.getInMemoryBlockMsBeforeExpire?.(client.getKey(hashed));
      if (blocked > 0) return exceeded(blocked);

      return consume(async () => {
        await admission.consume(profile);
        await client.consume(hashed);
        if (profile === 'auth') await authSustained.consume(hashed);
        await global.consume('all');
      });
    },
    login(email) {
      return consume(() => account.consume(identity('account', email)));
    },
    stop: store.stop,
  });
}

function trafficLimits(strapi) {
  return states.get(strapi);
}

function stopTrafficLimits(strapi) {
  states.get(strapi)?.stop?.();
  states.delete(strapi);
}

function reply(ctx, status, message, retryAfter) {
  ctx.status = status;
  ctx.set('Cache-Control', 'no-store');
  if (retryAfter) ctx.set('Retry-After', String(retryAfter));
  ctx.body = { data: null, error: { status, message } };
}

function throttle(ctx, decision) {
  const { status, retryAfter } = decision;
  reply(ctx, status, status === 429 ? 'Muitas requisições. Tente novamente em instantes.' : 'Serviço temporariamente indisponível.', retryAfter);
}

module.exports = { startTrafficLimits, stopTrafficLimits, trafficLimits, reply, throttle };

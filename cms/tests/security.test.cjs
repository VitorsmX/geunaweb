'use strict';

const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const test = require('node:test');
const { clientAddressResolver } = require('../lib/security/client-address');
const { isSealed, makeEditorialVault } = require('../lib/security/editorial-vault');
const { allowsWriteOrigin, isEditorialRead, requestPolicy } = require('../lib/security/traffic-policy');
const { startTrafficLimits, stopTrafficLimits, trafficLimits } = require('../lib/security/traffic-limits');
const database = require('../config/database');

test('the editorial vault authenticates the field and supports key rotation', async () => {
  const key = () => randomBytes(32).toString('base64url');
  const keys = { old: key(), current: key() };
  const vault = (active) => makeEditorialVault({
    CONTENT_ENCRYPTION_KEYS: JSON.stringify(keys),
    CONTENT_ENCRYPTION_ACTIVE_KEY: active,
  });
  const scope = 'api::article.article#body';
  const plaintext = 'Texto de teste do GEU';
  const original = await vault('old').ensureSealed(plaintext, scope);
  assert.equal(isSealed(original), true);
  assert.ok(!original.includes(plaintext));
  assert.notEqual(await vault('old').ensureSealed(plaintext, scope), original);
  assert.equal((await vault('current').open(original, scope)).text, plaintext);
  await assert.rejects(vault('current').open(original, 'api::talk.talk#notes'));

  const rotated = await vault('current').ensureSealed(original, scope);
  assert.equal((await vault('current').open(rotated, scope)).keyId, 'current');
  assert.equal(await vault('current').ensureSealed(rotated, scope), rotated);
  assert.throws(() => makeEditorialVault({ NODE_ENV: 'production' }));
});

test('only trusted proxies supply client identity, with IPv6 accounting by subnet', () => {
  const direct = clientAddressResolver(false, []);
  const spoofed = { socket: { remoteAddress: '::ffff:192.0.2.10' }, headers: { 'x-forwarded-for': '203.0.113.4' } };
  assert.equal(direct(spoofed), '192.0.2.10');
  assert.equal(spoofed.headers['x-forwarded-for'], undefined);

  const proxied = clientAddressResolver(true, ['192.0.2.0/24']);
  const request = {
    socket: { remoteAddress: '192.0.2.20' },
    headers: { 'x-forwarded-for': '203.0.113.5, 2001:db8:1:2::10, 192.0.2.30', 'x-forwarded-proto': 'http, https' },
  };
  assert.equal(proxied(request), proxied({ socket: { remoteAddress: '2001:db8:1:2::90' }, headers: {} }));
  assert.equal(request.headers['x-forwarded-proto'], 'https');
  assert.throws(() => clientAddressResolver(true, []));
});

test('the Railway public domain uses its client IP and the private hostname discards it', () => {
  const host = 'cms.example.invalid';
  const resolver = clientAddressResolver(false, [], host);
  const edgeHeaders = {
    host,
    'x-railway-request-id': 'example-request',
    'x-forwarded-proto': 'https',
    'x-forwarded-for': '203.0.113.2',
    'x-real-ip': '203.0.113.3',
  };
  const viaEdge = { socket: { remoteAddress: '192.0.2.8' }, headers: { ...edgeHeaders } };
  assert.equal(resolver(viaEdge), '203.0.113.3');
  assert.equal(viaEdge.headers['x-forwarded-proto'], 'https');
  assert.equal(viaEdge.headers['x-forwarded-for'], '203.0.113.3');

  const privateRequest = { socket: { remoteAddress: '192.0.2.9' }, headers: { ...edgeHeaders, host: 'cms.railway.internal' } };
  assert.equal(resolver(privateRequest), '192.0.2.9');
  assert.equal(privateRequest.headers['x-forwarded-for'], undefined);
  assert.equal(privateRequest.headers['x-forwarded-proto'], undefined);
});

test('CMS traffic is classified and browser write requests require the configured origin', () => {
  const origin = 'https://cms.example.invalid';
  assert.equal(requestPolicy('POST', '/admin/login', '/admin', false, false), 'auth');
  assert.equal(requestPolicy('GET', '/api/articles', '/admin', false, false), 'anonymous');
  assert.equal(requestPolicy('GET', '/api/articles', '/admin', false, true), 'api');
  assert.equal(requestPolicy('PUT', '/api/articles/123', '/admin', false, true), 'write');
  assert.equal(requestPolicy('POST', '/upload', '/admin', true, false), 'upload');
  assert.equal(isEditorialRead('GET', '/api/articles/123'), true);
  assert.equal(isEditorialRead('GET', '/content-manager/collection-types/api::article.article/123'), false);
  assert.equal(allowsWriteOrigin({ method: 'POST', origin, fetchSite: 'same-origin', hasCookie: true }, origin), true);
  assert.equal(allowsWriteOrigin({ method: 'POST', origin: 'https://example.invalid', hasCookie: true }, origin), false);
  assert.equal(allowsWriteOrigin({ method: 'POST', hasCookie: true }, origin), false);
  assert.equal(allowsWriteOrigin({ method: 'POST', hasCookie: false }, origin), true);
});

test('auth is limited by client and account in the single process fallback', async () => {
  const strapi = { config: { get: (name) => name === 'server.app.keys' ? [randomBytes(32).toString('hex')] : 'sqlite' } };
  await startTrafficLimits(strapi);
  try {
    const guard = trafficLimits(strapi);
    const decisions = await Promise.all(Array.from({ length: 11 }, () => guard.request('auth', '192.0.2.11')));
    assert.equal(decisions.filter((decision) => !decision).length, 10);
    assert.ok(decisions.find((decision) => decision?.status === 429)?.retryAfter > 0);
    for (let repeated = 0; repeated < 180; repeated++) {
      assert.equal((await guard.request('auth', '192.0.2.11')).status, 429);
    }
    assert.equal(await guard.request('auth', '192.0.2.12'), undefined);

    const attempts = await Promise.all(Array.from({ length: 19 }, () => guard.login('person@example.invalid')));
    assert.equal(attempts.filter((decision) => !decision).length, 18);
    assert.equal(attempts.find(Boolean).status, 429);
  } finally {
    stopTrafficLimits(strapi);
  }
});

test('a PostgreSQL connection URL cannot override transport verification', () => {
  const values = { NODE_ENV: 'production', DATABASE_URL: 'postgres://cms@db.example.invalid/cms?sslmode=require&application_name=geu' };
  const env = Object.assign((name, fallback) => values[name] ?? fallback, { bool: (_, fallback) => fallback });
  const { connection } = database({ env }).connection;
  assert.equal(connection.ssl.rejectUnauthorized, true);
  assert.equal(new URL(connection.connectionString).searchParams.has('sslmode'), false);
  assert.equal(new URL(connection.connectionString).searchParams.get('application_name'), 'geu');
  assert.throws(() => database({ env: Object.assign(env, { bool: () => false }) }));
});

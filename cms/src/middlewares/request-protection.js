'use strict';

const { clientAddressResolver } = require('../../lib/security/client-address');
const { allowsWriteOrigin, isEditorialRead, isUnder, requestPolicy } = require('../../lib/security/traffic-policy');
const { reply, throttle, trafficLimits } = require('../../lib/security/traffic-limits');

module.exports = (config, { strapi }) => {
  const publicUrl = new URL(config.publicUrl);
  if (config.trustRailwayEdge && (publicUrl.protocol !== 'https:' || publicUrl.host !== config.railwayPublicDomain || config.railwayTcpDomain)) {
    throw new Error('TRUST_RAILWAY_EDGE requer acesso público pelo domínio HTTPS do serviço Railway, sem proxy TCP.');
  }
  const railwayHost = config.trustRailwayEdge ? publicUrl.host : undefined;
  const clientAddress = clientAddressResolver(config.trustProxy, config.trustedProxyCidrs, railwayHost);
  const adminPath = strapi.config.get('admin.path', '/admin').replace(/\/$/, '').toLowerCase();
  let uploads = 0;

  return async (ctx, next) => {
    const ip = clientAddress(ctx.req);
    if (ctx.url.length > 8192 || ctx.querystring.split('&', 129).length > 128) {
      return reply(ctx, 414, 'Endereço da requisição muito longo.');
    }

    let path;
    try {
      path = decodeURIComponent(ctx.path).toLowerCase().replace(/\/+$/, '') || '/';
    } catch {
      return reply(ctx, 400, 'Endereço da requisição inválido.');
    }

    const multipart = Boolean(ctx.is('multipart/form-data'));
    const profile = requestPolicy(ctx.method, path, adminPath, multipart, Boolean(ctx.get('Authorization')));
    ctx.state.geuRequestProfile = profile;
    if (!allowsWriteOrigin({
      method: ctx.method,
      origin: ctx.get('Origin'),
      fetchSite: ctx.get('Sec-Fetch-Site'),
      hasCookie: Boolean(ctx.get('Cookie')),
      referrer: ctx.get('Referer'),
    }, publicUrl.origin)) return reply(ctx, 403, 'Origem da requisição não permitida.');

    if (multipart && !isUnder(path, '/upload') && !isUnder(path, '/api/upload')) {
      return reply(ctx, 415, 'Envie arquivos pela Biblioteca de Mídia.');
    }
    if (multipart && uploads >= 4) return throttle(ctx, { status: 429, retryAfter: 5 });

    if (profile !== 'health') {
      const result = await trafficLimits(strapi).request(profile, ip);
      if (result) return throttle(ctx, result);
    }

    ctx.state.geuAuthRequest = profile === 'auth' && ctx.method === 'POST';
    if (isEditorialRead(ctx.method, path) && ctx.query.status !== 'published') {
      ctx.query = { ...ctx.query, status: 'published' };
    }
    if (!multipart) return next();

    // Recheck after the asynchronous quota lookup before reserving an upload slot.
    if (uploads >= 4) return throttle(ctx, { status: 429, retryAfter: 5 });
    uploads++;
    try {
      return await next();
    } finally {
      uploads--;
    }
  };
};

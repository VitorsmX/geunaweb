'use strict';

module.exports = (_config, { strapi }) => async (ctx, next) => {
  const start = performance.now();
  await next();
  const route = ctx._matchedRoute ?? ctx.state.geuRequestProfile ?? 'unmatched';
  const duration = Math.ceil(performance.now() - start);
  strapi.log.http(`${ctx.method} ${route} (${duration} ms) ${ctx.status}`);
};

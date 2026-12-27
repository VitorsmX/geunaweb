'use strict';

const { throttle, trafficLimits } = require('../../lib/security/traffic-limits');

module.exports = (_config, { strapi }) => async (ctx, next) => {
  if (ctx.state.geuAuthRequest) {
    const email = ctx.request.body?.email;
    if (typeof email === 'string' && email.length <= 254 && email.includes('@')) {
      const result = await trafficLimits(strapi).login(email.trim().toLowerCase());
      if (result) return throttle(ctx, result);
    }
  }
  return next();
};

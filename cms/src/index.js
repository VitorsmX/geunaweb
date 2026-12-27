'use strict';

const { registerEditorialEncryption } = require('../lib/security/editorial-fields');
const { startTrafficLimits, stopTrafficLimits } = require('../lib/security/traffic-limits');

module.exports = {
  async bootstrap({ strapi }) {
    registerEditorialEncryption(strapi);
    await startTrafficLimits(strapi);
  },
  destroy({ strapi }) {
    stopTrafficLimits(strapi);
  },
};

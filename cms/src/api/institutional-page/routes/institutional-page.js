'use strict';

const { factories } = require('@strapi/strapi');

module.exports = factories.createCoreRouter('api::institutional-page.institutional-page', { only: ['find'] });

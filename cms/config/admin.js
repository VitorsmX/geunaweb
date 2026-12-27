'use strict';

const { requireSecret } = require('../lib/secrets');

module.exports = ({ env }) => ({
  auth: { secret: requireSecret(env, 'ADMIN_JWT_SECRET') },
  apiToken: { salt: requireSecret(env, 'API_TOKEN_SALT') },
  secrets: { encryptionKey: requireSecret(env, 'ENCRYPTION_KEY') },
  transfer: { token: { salt: requireSecret(env, 'TRANSFER_TOKEN_SALT') } },
  ai: { enabled: false },
  flags: { nps: false, promoteEE: false },
});

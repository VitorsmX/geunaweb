'use strict';

function requireSecret(env, name) {
  const value = env(name);
  if (!value || value.length < 32) {
    throw new Error(name + ' precisa de um segredo de pelo menos 32 caracteres.');
  }
  return value;
}

module.exports = { requireSecret };

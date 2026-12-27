'use strict';

const { isSealed, makeEditorialVault } = require('./editorial-vault');

const protectedFields = {
  'api::article.article': 'body',
  'api::institutional-page.institutional-page': 'body',
  'api::project.project': 'body',
  'api::album.album': 'body',
  'api::book.book': 'body',
  'api::talk.talk': 'notes',
};

function fieldScope(uid, field) {
  return uid + '#' + field;
}

function registerEditorialEncryption(strapi) {
  const vault = makeEditorialVault();
  const strict = process.env.CONTENT_ENCRYPTION_STRICT === 'true';
  if (strict && !vault) throw new Error('O modo estrito requer as chaves de criptografia editorial.');

  async function transform(event, value, transformValue) {
    const { uid } = event.model;
    const field = protectedFields[uid];
    const rows = Array.isArray(value) ? value : [value];
    for (const row of rows) {
      if (typeof row?.[field] === 'string') {
        row[field] = await transformValue(row[field], fieldScope(uid, field));
      }
    }
  }

  const write = (event) => vault ? transform(event, event.params.data, vault.ensureSealed) : undefined;
  const read = (event) => transform(event, event.result, async (value, scope) => {
    if (!isSealed(value)) {
      if (strict && value !== '') throw new Error('O conteúdo editorial precisa passar pela migração de criptografia.');
      return value;
    }
    if (!vault) throw new Error('As chaves do conteúdo editorial ainda não foram configuradas no CMS.');
    return (await vault.open(value, scope)).text;
  });

  strapi.db.lifecycles.subscribe({
    models: Object.keys(protectedFields),
    beforeCreate: write,
    beforeCreateMany: write,
    beforeUpdate: write,
    beforeUpdateMany: write,
    afterFindOne: read,
    afterFindMany: read,
  });
}

module.exports = { fieldScope, protectedFields, registerEditorialEncryption };

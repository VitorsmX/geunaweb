import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { compileStrapi, createStrapi } = require('@strapi/strapi');
const { makeEditorialVault } = require('../lib/security/editorial-vault');
const { fieldScope, protectedFields } = require('../lib/security/editorial-fields');

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--check')) {
  throw new Error('Uso: npm run security:encrypt-content -- [--check]');
}

const checkOnly = args.includes('--check');
const cms = createStrapi(await compileStrapi());

try {
  await cms.load();
  const vault = makeEditorialVault();
  if (!vault) throw new Error('Configure as chaves de criptografia no CMS antes de iniciar a migração.');

  let examined = 0;
  let changed = 0;
  let concurrent = 0;
  for (const [uid, field] of Object.entries(protectedFields)) {
    const model = cms.db.metadata.get(uid);
    const column = model.attributes[field].columnName ?? field;
    let cursor = 0;

    for (;;) {
      const entries = await cms.db.connection(model.tableName)
        .select('id', column).where('id', '>', cursor).whereNotNull(column).orderBy('id').limit(50);
      if (!entries.length) break;
      for (const entry of entries) {
        const original = entry[column];
        const sealed = await vault.ensureSealed(original, fieldScope(uid, field));
        cursor = entry.id;
        examined++;
        if (sealed === original) continue;
        if (checkOnly) {
          changed++;
          continue;
        }
        const updated = await cms.db.connection(model.tableName)
          .where({ id: entry.id, [column]: original }).update({ [column]: sealed })
          .catch(() => { throw new Error('Falha ao atualizar um registro durante a migração de criptografia.'); });
        changed += updated;
        concurrent += Number(updated === 0);
      }
    }
  }

  console.log({ registrosVerificados: examined, [checkOnly ? 'pendentes' : 'cifrados']: changed, edicoesConcorrentes: concurrent });
  if (concurrent) process.exitCode = 1;
} finally {
  await cms.destroy();
}

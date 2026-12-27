import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { compileStrapi, createStrapi } = require('@strapi/strapi');

const models = {
  pages: 'api::institutional-page.institutional-page',
  postagens: 'api::article.article',
  biblioteca: 'api::book.book',
  'projetos-sociais': 'api::project.project',
  galeriaitens: 'api::album.album',
};

const readJson = async (filename) => JSON.parse(await readFile(new URL('../../content/' + filename, import.meta.url), 'utf8'));
const archive = await readJson('acervo.json');
const settings = await readJson('site-defaults.json');
delete settings.heroImagePath;
const cms = createStrapi(await compileStrapi());

try {
  await cms.load();
  let created = 0;
  let skipped = 0;
  for (const [collection, uid] of Object.entries(models)) {
    const documents = cms.documents(uid);
    for (const { status, ...data } of archive.entries[collection]) {
      const existing = await documents.findFirst({ filters: { slug: data.slug }, status: 'draft' });
      if (existing) {
        skipped++;
        continue;
      }
      if (status !== 'published' && status !== 'draft') throw new Error('Status inválido em ' + data.slug);
      try {
        await documents.create({ data, status });
        created++;
      } catch (error) {
        throw new Error('Falha ao importar ' + collection + '/' + data.slug, { cause: error });
      }
    }
  }

  const profile = cms.documents('api::site-setting.site-setting');
  if (!(await profile.findFirst({ status: 'draft' }))) {
    await profile.create({ data: settings, status: 'published' });
  }
  console.log(created + ' documentos importados, ' + skipped + ' já existentes.');
} finally {
  await cms.destroy();
}

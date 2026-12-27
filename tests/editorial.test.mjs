import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { makeEditorialQueries } from '../src/application/editorial.ts';
import { entryPath, isSlug, matchesText } from '../src/domain/editorial.ts';
import { assetUrl, canvaPresentation, safeHref, youtubeVideo } from '../src/domain/links.ts';

test('Canva only accepts a public view URL and uses the canonical embed origin', () => {
  const path = '/design/DAGexample/token-example/view';
  assert.deepEqual(canvaPresentation('https://canva.com' + path + '?utm_source=share'), {
    viewUrl: 'https://www.canva.com' + path,
    embedUrl: 'https://www.canva.com' + path + '?embed',
  });
  assert.equal(canvaPresentation('https://example.invalid' + path), undefined);
  assert.equal(canvaPresentation('https://www.canva.com' + path.replace('/view', '/edit')), undefined);
  assert.equal(canvaPresentation('http://www.canva.com' + path), undefined);
});

test('editorial links and assets stay within the supported schemes and media locations', () => {
  assert.equal(safeHref('https://www.geuuniao.com.br/biblioteca?q=kardec'), '/biblioteca?q=kardec');
  assert.equal(safeHref('https://www.geuuniao.com.br//biblioteca'), 'https://www.geuuniao.com.br//biblioteca');
  assert.equal(safeHref('//example.invalid/resource'), undefined);
  assert.equal(safeHref('http://example.invalid/resource'), undefined);
  assert.equal(assetUrl('/uploads/capa.jpg', 'image', 'https://cms.example.invalid'), 'https://cms.example.invalid/uploads/capa.jpg');
  assert.equal(assetUrl('/uploads/folheto.svg', 'image', 'https://cms.example.invalid'), undefined);
  assert.equal(assetUrl('https://example.invalid/uploads/capa.jpg', 'image', 'https://cms.example.invalid'), undefined);
  assert.equal(assetUrl('/images/fachada-A3ND.jpg', 'image'), '/images/fachada-A3ND.jpg');
  assert.equal(youtubeVideo('https://youtu.be/abcXYZ_0123')?.embedUrl, 'https://www.youtube-nocookie.com/embed/abcXYZ_0123');
});

test('invalid editorial routes do not reach the repository', async () => {
  const visited = [];
  const editorial = makeEditorialQueries({
    async listEntries(collection) { visited.push(collection); return []; },
    async findEntry(collection, slug) { visited.push([collection, slug]); return { collection, slug }; },
    async findTalk(slug) { visited.push(slug); },
  });
  assert.equal(await editorial.resolve(['desconhecido', 'artigo']), undefined);
  assert.equal(await editorial.resolve(['postagens', 'artigo', 'extra']), undefined);
  assert.equal(await editorial.talk('slug inválido'), undefined);
  assert.deepEqual(visited, []);
  assert.equal((await editorial.resolve(['biblioteca'])).collection, 'biblioteca');
  const detail = await editorial.resolve(['galeriaitens', 'natal-geu-2022']);
  assert.equal(entryPath(detail.entry), '/galeriaitens/natal-geu-2022');
});

test('the migrated archive keeps a draft and preserves valid distinct slugs and cover files', async () => {
  const archive = JSON.parse(await readFile(new URL('../content/acervo.json', import.meta.url), 'utf8'));
  const identity = new Set();
  for (const [collection, entries] of Object.entries(archive.entries)) {
    for (const entry of entries) {
      const key = entryPath({ collection, slug: entry.slug });
      assert.equal(isSlug(entry.slug), true);
      assert.equal(identity.has(key), false);
      identity.add(key);
      const localImages = (entry.body + ' ' + (entry.coverPath ?? '')).match(/\/images\/[A-Za-z0-9_-]+\.(?:avif|gif|jpe?g|png|webp)/gi) ?? [];
      for (const image of localImages) await access(new URL('../public' + image, import.meta.url));
    }
  }
  assert.equal(archive.entries.postagens.find((entry) => entry.slug === 'rpg-da-luz').status, 'draft');
  assert.equal(matchesText(['O Livro dos Médiuns', 'Allan Kardec'], 'mediuns kardec'), true);
});

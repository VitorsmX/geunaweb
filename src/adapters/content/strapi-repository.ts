import 'server-only';
import type { EditorialRepository } from '../../application/editorial';
import type { Collection } from '../../domain/editorial';
import { asRow, mapEntry, mapSettings, mapTalk } from './editorial-mapper';

const routes = {
  pages: 'institutional-pages',
  postagens: 'articles',
  biblioteca: 'books',
  'projetos-sociais': 'projects',
  galeriaitens: 'albums',
} satisfies Record<Collection, string>;

const population = {
  pages: ['cover'],
  postagens: ['cover'],
  biblioteca: ['cover', 'bookDetails'],
  'projetos-sociais': ['cover'],
  galeriaitens: ['cover', 'galleryFiles', 'archiveMedia', 'youtubeVideos'],
} satisfies Record<Collection, string[]>;

type Query = Record<string, string>;

function populate(fields: string[]): Query {
  return Object.fromEntries(fields.map((field, index) => ['populate[' + index + ']', field]));
}

export function createStrapiRepository(origin: string, token: string): EditorialRepository {
  async function request(endpoint: string, query: Query, allowMissing = false) {
    const url = new URL('/api/' + endpoint, origin);
    url.search = new URLSearchParams({ status: 'published', ...query }).toString();
    const response = await fetch(url, {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(6500),
      next: { revalidate: 120 },
    });
    if (response.status === 404 && allowMissing) return {};
    if (!response.ok) throw new Error('Falha ao ler conteúdo do Strapi (HTTP ' + response.status + ').');
    return asRow(await response.json());
  }

  async function list(endpoint: string, query: Query) {
    const records: unknown[] = [];
    let page = 1;
    let pageCount: number;

    do {
      const result = await request(endpoint, {
        ...query,
        'pagination[page]': String(page),
        'pagination[pageSize]': '50',
      });
      const pagination = asRow(asRow(result.meta).pagination);
      if (!Array.isArray(result.data) || typeof pagination.pageCount !== 'number') {
        throw new Error('Resposta de coleção inválida do Strapi.');
      }
      records.push(...result.data);
      pageCount = pagination.pageCount;
      page++;
    } while (page <= pageCount);

    return records;
  }

  async function bySlug(endpoint: string, slug: string, fields: string[]) {
    const result = await request(endpoint, {
      ...populate(fields),
      'filters[slug][$eq]': slug,
      'pagination[pageSize]': '1',
    });
    if (!Array.isArray(result.data)) throw new Error('Resposta de consulta inválida do Strapi.');
    return result.data[0] as unknown;
  }

  return {
    async getSettings() {
      const result = await request('site-setting', populate(['heroImage', 'navigation']), true);
      return mapSettings(result.data, origin);
    },
    async listEntries(collection) {
      const rows = await list(routes[collection], {
        ...populate(population[collection]),
        'sort[0]': 'editorialDate:desc',
        'sort[1]': 'slug:asc',
      });
      return rows.flatMap((row) => mapEntry(collection, row, origin) ?? []);
    },
    async findEntry(collection, slug) {
      return mapEntry(collection, await bySlug(routes[collection], slug, population[collection]), origin);
    },
    async listTalks() {
      const rows = await list('talks', {
        ...populate(['cover']),
        'sort[0]': 'featured:desc',
        'sort[1]': 'eventDate:desc',
        'sort[2]': 'slug:asc',
      });
      return rows.flatMap((row) => mapTalk(row, origin) ?? []);
    },
    async findTalk(slug) {
      return mapTalk(await bySlug('talks', slug, ['cover']), origin);
    },
  };
}

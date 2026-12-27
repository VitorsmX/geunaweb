import { isCollection, isSlug, type Collection, type Entry, type SiteSettings, type Talk } from '../domain/editorial.ts';

export interface EditorialRepository {
  getSettings(): Promise<SiteSettings>;
  listEntries(collection: Collection): Promise<Entry[]>;
  findEntry(collection: Collection, slug: string): Promise<Entry | undefined>;
  listTalks(): Promise<Talk[]>;
  findTalk(slug: string): Promise<Talk | undefined>;
}

export function makeEditorialQueries(repository: EditorialRepository) {
  return {
    settings: () => repository.getSettings(),
    talks: () => repository.listTalks(),
    talk: (slug: string) => isSlug(slug) ? repository.findTalk(slug) : Promise.resolve(undefined),

    async home() {
      const [posts, youth, talks] = await Promise.all([
        repository.listEntries('postagens'),
        repository.findEntry('projetos-sociais', 'juventude-grupo-de-estudos-do-grupo-espirita-uniao'),
        repository.listTalks(),
      ]);
      return { posts: posts.slice(0, 3), youth, featuredTalk: talks[0] };
    },

    async youth() {
      const [project, posts] = await Promise.all([
        repository.findEntry('projetos-sociais', 'juventude-grupo-de-estudos-do-grupo-espirita-uniao'),
        repository.listEntries('postagens'),
      ]);
      const studies = posts.filter(({ slug }) => /juventude|espiritismo-jovem/.test(slug));
      return { project, studies };
    },

    async resolve(parts: string[]) {
      const [head, detail] = parts;
      if (parts.length < 1 || parts.length > 2 || !parts.every(isSlug)) return;
      if (detail && !isCollection(head)) return;

      if (!detail && head !== 'pages' && isCollection(head)) {
        return { kind: 'archive' as const, collection: head, entries: await repository.listEntries(head) };
      }

      const collection = detail && isCollection(head) ? head : 'pages';
      const entry = await repository.findEntry(collection, detail ?? head);
      if (!entry) return;
      return { kind: 'detail' as const, entry };
    },

    albums: () => repository.listEntries('galeriaitens'),

    async sitemap() {
      const [pages, articles, books, projects, albums, talks] = await Promise.all([
        repository.listEntries('pages'),
        repository.listEntries('postagens'),
        repository.listEntries('biblioteca'),
        repository.listEntries('projetos-sociais'),
        repository.listEntries('galeriaitens'),
        repository.listTalks(),
      ]);
      return { entries: [...pages, ...articles, ...books, ...projects, ...albums], talks };
    },
  };
}

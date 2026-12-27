import 'server-only';
import archive from '../../../content/acervo.json';
import type { EditorialRepository } from '../../application/editorial';
import type { Collection } from '../../domain/editorial';
import { mapEntry, mapSettings, mapTalk } from './editorial-mapper';

function published(collection: Collection) {
  return archive.entries[collection].filter((row) => row.status === 'published');
}

export const localRepository: EditorialRepository = {
  async getSettings() {
    return mapSettings(null);
  },
  async listEntries(collection) {
    return published(collection)
      .flatMap((row) => mapEntry(collection, row) ?? [])
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  },
  async findEntry(collection, slug) {
    return mapEntry(collection, published(collection).find((row) => row.slug === slug));
  },
  async listTalks() {
    return archive.talks.flatMap((row) => mapTalk(row) ?? []);
  },
  async findTalk(slug) {
    const talks = await this.listTalks();
    return talks.find((talk) => talk.slug === slug);
  },
};

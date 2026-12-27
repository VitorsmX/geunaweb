import 'server-only';
import { cache } from 'react';
import { makeEditorialQueries } from '@/application/editorial';
import { localRepository } from '@/adapters/content/local-repository';
import { createStrapiRepository } from '@/adapters/content/strapi-repository';
import { strapiOrigin } from './environment';

const origin = strapiOrigin();
const token = process.env.STRAPI_API_TOKEN?.trim();

if (Boolean(origin) !== Boolean(token)) {
  throw new Error('Configure STRAPI_URL e STRAPI_API_TOKEN em conjunto.');
}

export const editorial = makeEditorialQueries(origin && token ? createStrapiRepository(origin, token) : localRepository);
export const readSettings = cache(editorial.settings);
export const readTalk = cache(editorial.talk);
export const readRoute = cache((...parts: string[]) => editorial.resolve(parts));

import type { MetadataRoute } from 'next';
import { editorial } from '@/config/editorial';
import { entryPath, sections } from '@/domain/editorial';
import { siteOrigin } from '@/domain/links';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { entries, talks } = await editorial.sitemap();
  const archives = Object.keys(sections).filter((key) => key !== 'pages' && key !== 'galeriaitens').map((key) => '/' + key);
  return [
    ...archives.concat('/palestras', '/juventude').map((path) => ({ url: siteOrigin + path })),
    ...entries.map((entry) => ({ url: siteOrigin + entryPath(entry), lastModified: entry.date })),
    ...talks.map((talk) => ({ url: siteOrigin + '/palestras/' + talk.slug })),
  ];
}

import defaults from '../../../content/site-defaults.json';
import { isSlug, type BookDetails, type Collection, type Entry, type Media, type SiteSettings, type Talk } from '../../domain/editorial';
import { assetUrl, canvaPresentation, httpsUrl, safeHref, youtubeVideo } from '../../domain/links';

type Row = Record<string, unknown>;

export function asRow(value: unknown): Row {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function optional(value: unknown) {
  return text(value) || undefined;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function date(value: unknown): string | undefined {
  const candidate = text(value);
  return candidate && Number.isFinite(Date.parse(candidate)) ? candidate : undefined;
}

function media(value: unknown, kind: Media['kind'], alt: string, origin?: string): Media | undefined {
  const file = typeof value === 'string' ? { url: value } : asRow(value);
  const src = assetUrl(text(file.url), kind, origin);
  return src ? { src, alt: text(file.alternativeText) || alt, kind } : undefined;
}

function bookDetails(value: unknown): BookDetails {
  const row = asRow(value);
  return {
    authorName: optional(row.authorName),
    spiritName: optional(row.spiritName),
    editionYear: optional(row.editionYear),
    pages: optional(row.pages),
    synopsis: optional(row.synopsis),
    requestUrl: safeHref(text(row.requestUrl)),
    purchaseUrl: safeHref(text(row.purchaseUrl)),
    pdfUrl: safeHref(text(row.pdfUrl)),
    available: row.available === true,
  };
}

export function mapEntry(collection: Collection, data: unknown, origin?: string): Entry | undefined {
  const row = asRow(data);
  const slug = text(row.slug);
  const title = text(row.title);
  if (!title || !isSlug(slug)) return;

  const cover = media(row.cover, 'image', '', origin) ?? media(row.coverPath, 'image', '', origin);
  const files = [...list(row.galleryFiles), ...list(row.archiveMedia)].flatMap((value, index) => {
    const item = asRow(value);
    const kind = item.kind === 'video' || text(item.mime).startsWith('video/') ? 'video' : 'image';
    const file = media(item, kind, title + ' — registro ' + (index + 1), origin);
    return file ? [file] : [];
  });
  const videos = list(row.youtubeVideos).flatMap((value) => {
    const item = asRow(value);
    const video = youtubeVideo(text(item.url));
    return video ? [{ ...video, title: text(item.title) || title }] : [];
  });

  return {
    collection, slug, title, cover, files, videos,
    description: text(row.description),
    body: text(row.body),
    author: optional(row.author),
    date: date(row.editorialDate) || date(row.publishedAt),
    seoTitle: optional(row.seoTitle),
    seoDescription: optional(row.seoDescription),
    tags: list(row.tags).map(text).filter(Boolean),
    book: collection === 'biblioteca' ? bookDetails(row.bookDetails) : undefined,
  };
}

export function mapSettings(data: unknown, origin?: string): SiteSettings {
  const row = asRow(data);
  const alt = text(row.heroImageAlt) || defaults.heroImageAlt;
  const heroImage = media(row.heroImage, 'image', alt, origin)
    ?? { src: defaults.heroImagePath, kind: 'image', alt };
  const navigation = list(row.navigation).slice(0, 7).flatMap((item) => {
    const link = asRow(item);
    const href = safeHref(text(link.path));
    const label = text(link.label);
    return href?.startsWith('/') && label ? [{ href, label }] : [];
  });
  return {
    heroImage,
    heroTitle: text(row.heroTitle) || defaults.heroTitle,
    heroLead: text(row.heroLead) || defaults.heroLead,
    heroIntro: text(row.heroIntro) || defaults.heroIntro,
    heroCaption: text(row.heroCaption) || defaults.heroCaption,
    palette: row.palette === 'mata' || row.palette === 'oceano' ? row.palette : 'lavanda',
    instagramUrl: httpsUrl(text(row.instagramUrl) || defaults.instagramUrl)?.href,
    contactUrl: httpsUrl(text(row.contactUrl) || defaults.contactUrl)?.href,
    navigation: navigation.length ? navigation : undefined,
  };
}

export function mapTalk(data: unknown, origin?: string): Talk | undefined {
  const row = asRow(data);
  const slug = text(row.slug);
  const title = text(row.title);
  const canva = canvaPresentation(text(row.canvaUrl));
  if (!title || !isSlug(slug) || !canva) return;

  return {
    slug, title, canva,
    description: text(row.description),
    notes: text(row.notes),
    speaker: optional(row.speaker),
    date: date(row.eventDate),
    cover: media(row.cover, 'image', '', origin),
    format: row.format === 'portrait' || row.format === 'square' ? row.format : 'landscape',
  };
}

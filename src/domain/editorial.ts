export const collections = ['pages', 'postagens', 'biblioteca', 'projetos-sociais', 'galeriaitens'] as const;
export type Collection = (typeof collections)[number];

export const sections = {
  pages: { title: 'O GEU', description: '' },
  postagens: { title: 'Leituras', description: 'Artigos, estudos e histórias do Grupo Espírita União.' },
  biblioteca: { title: 'Biblioteca', description: 'Encontre livros espíritas para estudar, emprestar ou ler on-line.' },
  'projetos-sociais': { title: 'Projetos sociais', description: 'Estudo e trabalho voluntário em Capanema, Pará.' },
  galeriaitens: { title: 'Galeria', description: 'Fotos e vídeos de encontros, celebrações e ações do GEU.' },
} satisfies Record<Collection, { title: string; description: string }>;

export type Media = { src: string; alt: string; kind: 'image' | 'video' };

export type BookDetails = {
  authorName?: string;
  spiritName?: string;
  editionYear?: string;
  pages?: string;
  synopsis?: string;
  requestUrl?: string;
  purchaseUrl?: string;
  pdfUrl?: string;
  available: boolean;
};

export type Video = { title: string; watchUrl: string; embedUrl: string };

export type Entry = {
  collection: Collection;
  slug: string;
  title: string;
  description: string;
  body: string;
  author?: string;
  date?: string;
  cover?: Media;
  seoTitle?: string;
  seoDescription?: string;
  tags: string[];
  book?: BookDetails;
  files: Media[];
  videos: Video[];
};

export type Talk = {
  slug: string;
  title: string;
  description: string;
  notes: string;
  speaker?: string;
  date?: string;
  cover?: Media;
  canva: { viewUrl: string; embedUrl: string };
  format: 'landscape' | 'portrait' | 'square';
};

export type SiteSettings = {
  heroTitle: string;
  heroLead: string;
  heroIntro: string;
  heroImage: Media;
  heroCaption: string;
  palette: 'lavanda' | 'mata' | 'oceano';
  instagramUrl?: string;
  contactUrl?: string;
  navigation?: { href: string; label: string }[];
};

export function isCollection(value: string): value is Collection {
  return collections.some((collection) => collection === value);
}

export function isSlug(value: string): boolean {
  return value.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export function entryPath(entry: Pick<Entry, 'collection' | 'slug'>): string {
  if (entry.collection === 'pages') {
    return entry.slug === 'home' ? '/' : '/' + entry.slug;
  }
  return '/' + entry.collection + '/' + entry.slug;
}

export function matchesText(values: (string | undefined)[], search: string): boolean {
  const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const terms = fold(search).trim().split(/\s+/);
  const text = fold(values.filter(Boolean).join(' '));
  return terms.every((term) => text.includes(term));
}

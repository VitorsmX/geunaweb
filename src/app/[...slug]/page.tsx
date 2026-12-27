import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { editorial, readRoute } from '@/config/editorial';
import { entryPath, matchesText, sections } from '@/domain/editorial';
import { ContentBody } from '@/components/ContentBody';
import { EntryCards } from '@/components/ContentCards';
import { EntryDetail } from '@/components/EntryDetail';
import { PageIntro } from '@/components/PageIntro';

type Props = { params: Promise<{ slug: string[] }>; searchParams: Promise<{ q?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const route = await readRoute(...slug);
  if (!route) return {};
  if (route.kind === 'archive') {
    return { ...sections[route.collection], alternates: { canonical: '/' + route.collection } };
  }

  const { entry } = route;
  const title = entry.seoTitle || (entry.slug === 'doe' ? 'Apoie o GEU' : entry.title);
  const description = entry.seoDescription || entry.description.slice(0, 210);
  const canonical = entryPath(entry);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: entry.cover ? { title, description, url: canonical, images: [entry.cover.src] } : undefined,
  };
}

export default async function EditorialPage({ params, searchParams }: Props) {
  const { slug } = await params;
  if (slug.length === 1 && slug[0] === 'home') permanentRedirect('/');
  if (slug.length === 1 && slug[0] === 'galeriaitens') permanentRedirect('/galeria-geu');

  const route = await readRoute(...slug);
  if (!route) notFound();
  if (route.kind === 'detail') {
    if (slug[0] === 'pages' && slug.length === 2) permanentRedirect(entryPath(route.entry));
    if (route.entry.collection === 'pages' && route.entry.slug === 'galeria-geu') {
      const albums = await editorial.albums();
      return (
        <div className="wrap page-content">
          <PageIntro title="Galeria do GEU" description={route.entry.description} />
          <section aria-labelledby="albuns-titulo">
            <h2 id="albuns-titulo" className="sr-only">Álbuns da galeria</h2>
            {albums.length ? <EntryCards entries={albums} /> : <p>Ainda não há álbuns publicados.</p>}
          </section>
          <ContentBody markdown={route.entry.body} />
        </div>
      );
    }
    return <EntryDetail entry={route.entry} />;
  }

  const { collection, entries } = route;
  const input = await searchParams;
  const search = collection === 'biblioteca' && typeof input.q === 'string' ? input.q.trim().slice(0, 120) : '';
  const visible = search ? entries.filter((entry) => matchesText(
    [entry.title, entry.book?.authorName, entry.book?.spiritName, ...entry.tags], search,
  )) : entries;

  return (
    <div className="wrap page-content">
      <PageIntro {...sections[collection]} />
      {collection === 'biblioteca' && (
        <form className="archive-search" action="/biblioteca" role="search">
          <label htmlFor="busca-livro">Buscar por título ou autoria</label>
          <div>
            <input id="busca-livro" name="q" type="search" defaultValue={search} maxLength={120} />
            <button type="submit" className="button"><Search size={18} aria-hidden="true" /> Buscar</button>
          </div>
          {search && <Link href="/biblioteca" className="text-link">Limpar busca</Link>}
        </form>
      )}
      <section aria-labelledby="acervo-titulo">
        <h2 id="acervo-titulo" className="sr-only">{collection === 'biblioteca' ? 'Livros' : 'Acervo'}</h2>
        {visible.length ? <EntryCards entries={visible} /> : (
          <p className="empty-state">{search ? 'Nenhum livro encontrado com essa busca.' : 'Ainda não há conteúdo publicado nesta seção.'}</p>
        )}
      </section>
    </div>
  );
}

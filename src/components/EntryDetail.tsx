import { ArrowUpRight, BookOpen } from 'lucide-react';
import type { Entry } from '@/domain/editorial';
import { sections } from '@/domain/editorial';
import { ContentBody } from './ContentBody';
import { EditorialDate } from './ContentCards';
import { PageIntro } from './PageIntro';
import { SiteImage } from './SiteImage';
import { PresentationPlayer } from './PresentationPlayer';

function BookPanel({ entry }: { entry: Entry }) {
  const book = entry.book;
  if (!book) return null;
  const requestUrl = book.available ? book.requestUrl || 'https://wa.link/4v0tbn' : undefined;

  return (
    <div className="book-panel">
      <div className="book-cover">
        {entry.cover ? <SiteImage image={entry.cover} sizes="(max-width: 640px) 60vw, 300px" /> : <BookOpen aria-hidden="true" size={60} />}
      </div>
      <div>
        <h2>Sobre o livro</h2>
        <dl>
          {book.authorName && <div><dt>Autoria</dt><dd>{book.authorName}</dd></div>}
          {book.spiritName && <div><dt>Autoria espiritual</dt><dd>{book.spiritName}</dd></div>}
          {book.editionYear && <div><dt>Publicação</dt><dd>{book.editionYear}</dd></div>}
          {book.pages && <div><dt>Páginas</dt><dd>{book.pages}</dd></div>}
        </dl>
        {!entry.body && book.synopsis && <p>{book.synopsis}</p>}
        <div className="actions">
          {requestUrl && <a className="button" href={requestUrl} target="_blank" rel="noopener noreferrer">Solicitar empréstimo <ArrowUpRight size={18} aria-hidden="true" /></a>}
          {book.pdfUrl && <a className="text-link" href={book.pdfUrl} target="_blank" rel="noopener noreferrer">Ler o PDF <ArrowUpRight size={16} aria-hidden="true" /></a>}
          {book.purchaseUrl && <a className="text-link" href={book.purchaseUrl} target="_blank" rel="noopener noreferrer">Comprar <ArrowUpRight size={16} aria-hidden="true" /></a>}
        </div>
      </div>
    </div>
  );
}

function AlbumMedia({ entry }: { entry: Entry }) {
  if (!entry.files.length && !entry.videos.length) return null;
  return (
    <section className="album-media" aria-label="Registros do álbum">
      {entry.files.length > 0 && (
        <ul className="album-grid">
          {entry.files.map((file) => (
            <li key={file.src}>
              {file.kind === 'video'
                ? <video src={file.src} aria-label={file.alt} controls preload="none" playsInline />
                : <a href={file.src} className="album-image" target="_blank" rel="noopener noreferrer" aria-label={'Ampliar ' + file.alt}>
                    <SiteImage image={file} sizes="(max-width: 620px) 94vw, (max-width: 920px) 45vw, 390px" />
                  </a>}
            </li>
          ))}
        </ul>
      )}
      {entry.videos.map((video) => <PresentationPlayer key={video.embedUrl} provider="YouTube" title={video.title} embedUrl={video.embedUrl} viewUrl={video.watchUrl} />)}
    </section>
  );
}

export function EntryDetail({ entry }: { entry: Entry }) {
  const { collection, slug } = entry;
  const parent = collection === 'pages' ? undefined
    : { href: collection === 'galeriaitens' ? '/galeria-geu' : '/' + collection, label: sections[collection].title };

  return (
    <article className="wrap page-content">
      <PageIntro title={slug === 'doe' ? 'Apoie o GEU' : entry.title} description={entry.description.length < 350 ? entry.description : undefined} parent={parent} />
      {collection === 'postagens' && (
        <div className="byline">
          {entry.author && <span>{entry.author}</span>}
          {entry.date && <EditorialDate date={entry.date} />}
        </div>
      )}
      {entry.book && <BookPanel entry={entry} />}
      {entry.cover && !entry.book && (
        <figure className="article-cover">
          <SiteImage image={entry.cover} sizes="(max-width: 780px) 94vw, 900px" />
        </figure>
      )}
      <ContentBody markdown={entry.body} />
      {collection === 'galeriaitens' && <AlbumMedia entry={entry} />}
    </article>
  );
}

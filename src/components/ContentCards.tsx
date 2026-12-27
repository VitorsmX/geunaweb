import { ArrowUpRight, BookOpen, Images, NotebookText, Projector } from 'lucide-react';
import Link from 'next/link';
import { entryPath, type Entry, type Talk } from '@/domain/editorial';
import { SiteImage } from './SiteImage';

export function EditorialDate({ date }: { date: string }) {
  const formatted = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'America/Belem' }).format(new Date(date));
  return <time dateTime={date}>{formatted}</time>;
}

export function EntryCards({ entries, showDescription = true }: { entries: Entry[]; showDescription?: boolean }) {
  return (
    <ul className="card-grid">
      {entries.map((entry) => {
        const book = entry.collection === 'biblioteca';
        const Placeholder = book ? BookOpen : entry.collection === 'galeriaitens' ? Images : NotebookText;
        const label = book ? entry.book?.authorName : entry.collection === 'galeriaitens' ? entry.tags[0] : undefined;
        return (
          <li key={entry.slug} className={book ? 'entry-card book-card' : 'entry-card'}>
            <Link href={entryPath(entry)} className="entry-link">
              <div className="entry-image">
                {entry.cover
                  ? <SiteImage image={entry.cover} sizes="(max-width: 620px) 94vw, (max-width: 920px) 45vw, 390px" />
                  : <Placeholder size={44} strokeWidth={1.3} aria-hidden="true" />}
              </div>
              <div className="entry-text">
                {label && <span className="entry-meta">{label}</span>}
                {entry.date && entry.collection === 'postagens' && <span className="entry-meta"><EditorialDate date={entry.date} /></span>}
                <h3>{entry.title}</h3>
                {showDescription && entry.description && <p>{entry.description}</p>}
                <span className="entry-arrow"><ArrowUpRight size={22} aria-hidden="true" /></span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function TalkCards({ talks }: { talks: Talk[] }) {
  return (
    <ul className="card-grid talk-grid">
      {talks.map((talk) => (
        <li key={talk.slug} className="entry-card">
          <Link className="entry-link" href={'/palestras/' + talk.slug}>
            <div className="entry-image">
              {talk.cover
                ? <SiteImage image={talk.cover} sizes="(max-width: 620px) 94vw, (max-width: 920px) 45vw, 390px" />
                : <Projector size={60} strokeWidth={1.2} aria-hidden="true" />}
            </div>
            <div className="entry-text">
              <h3>{talk.title}</h3>
              <p>{talk.description}</p>
              {talk.speaker && <span className="entry-meta">{talk.speaker}</span>}
              <span className="entry-arrow"><ArrowUpRight size={22} aria-hidden="true" /></span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

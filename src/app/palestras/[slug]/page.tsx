import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { readTalk } from '@/config/editorial';
import { ContentBody } from '@/components/ContentBody';
import { EditorialDate } from '@/components/ContentCards';
import { PageIntro } from '@/components/PageIntro';
import { PresentationPlayer } from '@/components/PresentationPlayer';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const talk = await readTalk((await params).slug);
  if (!talk) return {};
  return {
    title: talk.title,
    description: talk.description,
    alternates: { canonical: '/palestras/' + talk.slug },
    openGraph: talk.cover ? { images: [talk.cover.src] } : undefined,
  };
}

export default async function TalkPage({ params }: Props) {
  const talk = await readTalk((await params).slug);
  if (!talk) notFound();

  return (
    <article className="wrap page-content">
      <PageIntro title={talk.title} description={talk.description} parent={{ href: '/palestras', label: 'Palestras' }} />
      {(talk.speaker || talk.date) && (
        <div className="byline">
          {talk.speaker && <span>{talk.speaker}</span>}
          {talk.date && <EditorialDate date={talk.date} />}
        </div>
      )}
      <PresentationPlayer provider="Canva" title={talk.title} {...talk.canva} format={talk.format} />
      {talk.notes && <section className="detail-section">
        <h2>Material de apoio</h2>
        <ContentBody markdown={talk.notes} />
      </section>}
    </article>
  );
}

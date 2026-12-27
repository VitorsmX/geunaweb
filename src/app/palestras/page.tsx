import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Presentation } from 'lucide-react';
import { editorial } from '@/config/editorial';
import { TalkCards } from '@/components/ContentCards';
import { PageIntro } from '@/components/PageIntro';

export const metadata: Metadata = {
  title: 'Sala de palestras',
  description: 'Apresentações e materiais de estudo das palestras espíritas do GEU.',
  alternates: { canonical: '/palestras' },
};

export default async function TalksPage() {
  const talks = await editorial.talks();

  return (
    <div className="wrap page-content">
      <PageIntro title="Sala de palestras" description="Acompanhe os slides das palestras do GEU e retome o estudo depois do encontro." />
      {talks.length ? (
        <section aria-labelledby="apresentacoes-titulo">
          <h2 id="apresentacoes-titulo" className="sr-only">Apresentações disponíveis</h2>
          <TalkCards talks={talks} />
        </section>
      ) : (
        <section className="talk-empty">
          <Presentation size={64} strokeWidth={1.35} aria-hidden="true" />
          <div>
            <h2>Em breve, novas apresentações.</h2>
            <p>Enquanto isso, encontre artigos e materiais dos nossos grupos de estudo.</p>
            <Link className="button" href="/postagens">Ver leituras <ArrowRight size={19} aria-hidden="true" /></Link>
          </div>
        </section>
      )}
    </div>
  );
}

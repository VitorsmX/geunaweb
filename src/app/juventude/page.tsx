import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { editorial, readSettings } from '@/config/editorial';
import { entryPath } from '@/domain/editorial';
import { EntryCards } from '@/components/ContentCards';
import { PageIntro } from '@/components/PageIntro';
import { SiteImage } from '@/components/SiteImage';

export const metadata: Metadata = {
  title: 'Juventude Espírita',
  description: 'Grupo de estudos para jovens em Capanema, Pará.',
  alternates: { canonical: '/juventude' },
};

export default async function YouthPage() {
  const [{ project, studies }, settings] = await Promise.all([editorial.youth(), readSettings()]);

  return (
    <div className="wrap page-content">
      <PageIntro title="Juventude Espírita" description="Um grupo de estudos para quem quer fazer perguntas, trocar ideias e ler sobre Espiritismo em Capanema." />
      <section className="youth-feature youth-page-feature">
        <div className="youth-picture">
          <SiteImage image={{ src: '/images/img-20250118-wa0066-YxOD.jpg', alt: 'Estantes de livros e mesas coloridas no acervo do GEU', kind: 'image' }} sizes="(max-width: 850px) 94vw, 620px" />
        </div>
        <div className="feature-copy">
          <h2>Estude com o grupo</h2>
          <p>Leia as obras básicas, converse sobre assuntos da vida cotidiana e descubra como participar dos encontros.</p>
          <div className="actions">
            {project && <Link className="button" href={entryPath(project)}>Sobre os encontros</Link>}
            {settings.contactUrl && <a className="text-link" href={settings.contactUrl} target="_blank" rel="noopener noreferrer">Fale com o GEU <ArrowUpRight size={18} aria-hidden="true" /></a>}
          </div>
        </div>
      </section>
      {studies.length > 0 && (
        <section className="detail-section">
          <h2>Materiais de estudo</h2>
          <EntryCards entries={studies} />
        </section>
      )}
    </div>
  );
}

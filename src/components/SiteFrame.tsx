import { ArrowUpRight, Instagram } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { SiteSettings } from '@/domain/editorial';
import { SiteNav } from './SiteNav';

function Brand() {
  return (
    <Link href="/" className="brand">
      <Image src="/images/logo-geu-transp.png" alt="" width={42} height={42} />
      <span>Grupo Espírita União</span>
    </Link>
  );
}

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  return (
    <header className="site-header">
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
      <div className="wrap header-row"><Brand /><SiteNav navigation={settings.navigation} /></div>
    </header>
  );
}

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="site-footer">
      <div className="wrap footer-row">
        <div className="footer-brand"><Brand /><p>Capanema, Pará</p></div>
        <nav aria-label="Institucional">
          <Link href="/sobre">Sobre o GEU</Link>
          <Link href="/galeria-geu">Galeria</Link>
          <Link href="/doe">Como doar</Link>
        </nav>
        <nav aria-label="Contato">
          {settings.instagramUrl && <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer"><Instagram size={17} aria-hidden="true" /> Instagram <ArrowUpRight size={15} aria-hidden="true" /></a>}
          {settings.contactUrl && <a href={settings.contactUrl} target="_blank" rel="noopener noreferrer">Fale com o GEU <ArrowUpRight size={15} aria-hidden="true" /></a>}
        </nav>
      </div>
    </footer>
  );
}

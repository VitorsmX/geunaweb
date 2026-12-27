import { ChevronRight } from 'lucide-react';
import Link from 'next/link';

export function PageIntro({
  title, description, parent,
}: { title: string; description?: string; parent?: { href: string; label: string } }) {
  return (
    <header className="page-intro">
      <nav className="breadcrumbs" aria-label="Caminho da página">
        <Link href="/">Início</Link>
        {parent && <><ChevronRight size={15} aria-hidden="true" /><Link href={parent.href}>{parent.label}</Link></>}
      </nav>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </header>
  );
}

'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import type { SiteSettings } from '@/domain/editorial';

const mainLinks = [
  { href: '/sobre', label: 'O GEU' },
  { href: '/palestras', label: 'Palestras' },
  { href: '/juventude', label: 'Juventude' },
  { href: '/biblioteca', label: 'Biblioteca' },
  { href: '/postagens', label: 'Leituras' },
  { href: '/projetos-sociais', label: 'Projetos' },
  { href: '/galeria-geu', label: 'Galeria' },
];

export function SiteNav({ navigation = mainLinks }: { navigation?: SiteSettings['navigation'] }) {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);

  function navLinks() {
    return navigation.map(({ href, label }, index) => (
      <li key={href + ':' + index}>
        <Link
          href={href}
          aria-current={pathname === href ? 'page' : pathname.startsWith(href + '/') ? 'location' : undefined}
          onClick={() => { if (menu.current) menu.current.open = false; }}
        >{label}</Link>
      </li>
    ));
  }

  return (
    <>
      <nav className="desktop-nav" aria-label="Navegação principal"><ul>{navLinks()}</ul></nav>
      <Link href="/doe" className="button button-small nav-donate">Doe</Link>
      <details ref={menu} className="mobile-nav">
        <summary><Menu aria-hidden="true" size={19} /> Menu</summary>
        <nav aria-label="Navegação principal">
          <ul>{navLinks()}<li><Link href="/doe" onClick={() => { if (menu.current) menu.current.open = false; }}>Doe</Link></li></ul>
        </nav>
      </details>
    </>
  );
}

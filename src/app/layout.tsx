import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import '@fontsource/instrument-serif/latin-400.css';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { readSettings } from '@/config/editorial';
import { mapSettings } from '@/adapters/content/editorial-mapper';
import { siteOrigin } from '@/domain/links';
import { SiteFooter, SiteHeader } from '@/components/SiteFrame';
import './globals.css';

const description = 'Grupo Espírita União, em Capanema, Pará. Estudos, palestras, biblioteca e projetos sociais.';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: 'Grupo Espírita União | Espiritismo em Capanema', template: '%s | GEU' },
  description,
  icons: { icon: '/favicon/favicon-32x32.png', apple: '/favicon/apple-touch-icon.png' },
  openGraph: { type: 'website', siteName: 'Grupo Espírita União', locale: 'pt_BR', description, images: ['/images/fachada-A3ND.jpg'] },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // As páginas precisam do nonce que a proxy gera para cada documento HTML.
  await connection();
  let settings = mapSettings(null);
  try {
    settings = await readSettings();
  } catch {
    // A navegação e o contato continuam acessíveis quando o CMS está indisponível.
  }
  return (
    <html lang="pt-BR" data-palette={settings.palette}>
      <body>
        <SiteHeader settings={settings} />
        <main id="conteudo">{children}</main>
        <SiteFooter settings={settings} />
      </body>
    </html>
  );
}

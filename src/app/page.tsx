import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, HandHeart, MapPin, Play, UsersRound } from 'lucide-react';
import { editorial, readSettings } from '@/config/editorial';
import { EntryCards } from '@/components/ContentCards';
import { SiteImage } from '@/components/SiteImage';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const shortcuts = [
  { href: '/biblioteca', label: 'Biblioteca', detail: 'Encontre sua próxima leitura', Icon: BookOpen },
  { href: '/juventude', label: 'Juventude', detail: 'Estude com a gente', Icon: UsersRound },
  { href: '/projetos-sociais', label: 'Projetos sociais', detail: 'Participe em Capanema', Icon: HandHeart },
];

export default async function Home() {
  const [settings, { posts, youth, featuredTalk }] = await Promise.all([readSettings(), editorial.home()]);
  const talkPath = featuredTalk ? '/palestras/' + featuredTalk.slug : '/palestras';

  return (
    <>
      <section className="wrap home-hero">
        <div className="hero-copy">
          <h1>{settings.heroTitle} <span>{settings.heroLead}</span></h1>
          <p>{settings.heroIntro}</p>
          <div className="actions">
            <Link className="button" href={talkPath}><Play size={18} aria-hidden="true" /> {featuredTalk ? 'Ver a palestra em destaque' : 'Explorar palestras'}</Link>
            <Link className="text-link" href="/sobre">Conhecer o GEU <ArrowUpRight size={20} aria-hidden="true" /></Link>
          </div>
        </div>

        <figure className="hero-figure">
          <div className="hero-art">
            <div className="hero-orbit" aria-hidden="true" />
            <span className="hero-star" aria-hidden="true" />
            <span className="hero-star hero-star-small" aria-hidden="true" />
            <div className="hero-photo"><SiteImage image={settings.heroImage} sizes="(max-width: 850px) 75vw, 440px" priority /></div>
          </div>
          <figcaption><MapPin size={15} aria-hidden="true" /> {settings.heroCaption}</figcaption>
        </figure>
      </section>

      <nav className="quick-band" aria-label="Explore o GEU">
        <ul className="wrap shortcut-list">
          {shortcuts.map(({ href, label, detail, Icon }) => (
            <li key={href}>
              <Link href={href}>
                <Icon size={28} strokeWidth={1.8} aria-hidden="true" />
                <span><strong>{label}</strong><span>{detail}</span></span>
                <ArrowUpRight size={21} aria-hidden="true" className="shortcut-arrow" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {youth && (
        <section className="wrap home-section youth-feature">
          <div className="youth-picture">
            <SiteImage image={{ src: '/images/img-20250118-wa0066-YxOD.jpg', alt: 'Estantes de livros e mesas coloridas no acervo do GEU', kind: 'image' }} sizes="(max-width: 850px) 94vw, 620px" />
          </div>
          <div className="feature-copy">
            <h2>Juventude Espírita</h2>
            <p>Que perguntas você traz? A Juventude do GEU se reúne para estudar Espiritismo e conversar sobre como esses ensinamentos aparecem no dia a dia.</p>
            <Link className="button button-outline" href="/juventude">Conheça o grupo <ArrowRight size={19} aria-hidden="true" /></Link>
          </div>
        </section>
      )}

      {posts.length > 0 && (
        <section className="wrap home-section">
          <div className="section-heading">
            <h2>Leituras recentes</h2>
            <Link className="text-link" href="/postagens">Todas as leituras <ArrowUpRight size={19} aria-hidden="true" /></Link>
          </div>
          <EntryCards entries={posts} showDescription={false} />
        </section>
      )}

      <section className="community-band">
        <div className="wrap community-content">
          <div>
            <h2>Sopa Fraterna</h2>
            <p>Na cozinha do GEU, voluntários preparam refeições e acolhem moradores do Campinho, em Capanema.</p>
          </div>
          <Link className="button button-dark" href="/projetos-sociais/sopa-fraterna">Conheça o projeto <ArrowRight size={19} aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  );
}

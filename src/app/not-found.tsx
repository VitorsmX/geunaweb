import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap feedback-page">
      <h1>Página não encontrada.</h1>
      <p>O endereço pode ter mudado ou o conteúdo pode ter saído do ar.</p>
      <Link className="button" href="/">Voltar para o início</Link>
    </div>
  );
}

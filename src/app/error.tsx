'use client';

import Link from 'next/link';

export default function PageError({ reset }: { reset: () => void }) {
  return (
    <div className="wrap feedback-page">
      <h1>Esta página não carregou.</h1>
      <p>Tente novamente em instantes.</p>
      <div className="actions">
        <button className="button" onClick={reset}>Tentar novamente</button>
        <Link className="text-link" href="/">Ir para o início</Link>
      </div>
    </div>
  );
}

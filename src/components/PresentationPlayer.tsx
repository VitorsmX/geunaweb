'use client';

import { ArrowUpRight, Maximize, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Talk } from '@/domain/editorial';

type Props = {
  title: string;
  embedUrl: string;
  viewUrl: string;
  provider: 'Canva' | 'YouTube';
  format?: Talk['format'];
};

export function PresentationPlayer({ title, embedUrl, viewUrl, provider, format = 'landscape' }: Props) {
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState('');
  const frame = useRef<HTMLIFrameElement>(null);
  const isCanva = provider === 'Canva';
  useEffect(() => {
    if (loaded) frame.current?.focus();
  }, [loaded]);

  function openMedia() {
    setLoaded(true);
    setNotice('');
  }

  async function fullScreen() {
    try {
      if (!frame.current?.requestFullscreen) throw new Error();
      await frame.current.requestFullscreen();
    } catch {
      setNotice('Tela cheia indisponível. Você pode abrir o conteúdo no ' + provider + '.');
    }
  }

  return (
    <figure className="media-player" aria-label={title}>
      <div className={'player-stage player-' + format}>
        {loaded ? (
          <iframe
            ref={frame}
            src={embedUrl}
            title={title}
            sandbox="allow-scripts allow-same-origin"
            allow="fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin"
          />
        ) : (
          <div className="player-placeholder">
            <button type="button" className="button button-lime" onClick={openMedia}>
              <Play size={18} aria-hidden="true" /> {isCanva ? 'Carregar slides' : 'Carregar vídeo'}
            </button>
            <p>Ao carregar, seu navegador se conecta ao {provider}.</p>
          </div>
        )}
      </div>
      <figcaption className="player-tools">
        <a className="text-link" href={viewUrl} target="_blank" rel="noopener noreferrer">
          Abrir no {provider} <ArrowUpRight size={18} aria-hidden="true" />
        </a>
        {loaded && (
          <button type="button" className="button button-outline button-small" onClick={fullScreen}>
            <Maximize size={16} aria-hidden="true" /> Tela cheia
          </button>
        )}
      </figcaption>
      {notice && <p role="status" className="player-notice">{notice}</p>}
    </figure>
  );
}

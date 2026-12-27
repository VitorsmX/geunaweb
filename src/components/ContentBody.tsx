import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { strapiOrigin } from '@/config/environment';
import { assetUrl, safeHref } from '@/domain/links';

export function ContentBody({ markdown }: { markdown: string }) {
  const origin = strapiOrigin();
  if (!markdown) return null;

  return (
    <div className="prose">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        urlTransform={(value, key) => (key === 'src' ? assetUrl(value, 'image', origin) : safeHref(value)) ?? ''}
        components={{
          a({ href, children }) {
            if (!href) return <>{children}</>;
            return href.startsWith('https:') ? (
              <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
            ) : <a href={href}>{children}</a>;
          },
          img({ src, alt }) {
            if (!src) return null;
            // A origem é validada acima e imagens do acervo podem não ter dimensões conhecidas.
            // eslint-disable-next-line @next/next/no-img-element
            return <img src={src} alt={alt ?? ''} loading="lazy" decoding="async" />;
          },
          table({ children }) {
            return <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabela de conteúdo"><table>{children}</table></div>;
          },
        }}
      >{markdown}</ReactMarkdown>
    </div>
  );
}

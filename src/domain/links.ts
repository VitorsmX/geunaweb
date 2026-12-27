export const siteOrigin = 'https://www.geuuniao.com.br';
export const canvaOrigin = 'https://www.canva.com';
export const youtubeEmbedOrigin = 'https://www.youtube-nocookie.com';
export const archiveMediaOrigin = 'https://res.cloudinary.com';
const siteHosts = new Set(['www.geuuniao.com.br', 'geuuniao.com.br', 'geunaweb.vercel.app']);

function cleanUrl(value: string): boolean {
  return value.length <= 2048 && !value.includes('\\') &&
    !Array.from(value).some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127);
}

export function httpsUrl(value: string): URL | undefined {
  if (!cleanUrl(value) || !/^https:\/\//i.test(value)) return;
  try {
    const url = new URL(value);
    if (!url.username && !url.password && !url.port) return url;
  } catch {
    return;
  }
}

export function safeHref(value: string): string | undefined {
  if (!cleanUrl(value)) return;
  if (/^\/(?![/%])|^\/$|^#/.test(value)) return value;

  const url = httpsUrl(value);
  if (!url) return;
  if (siteHosts.has(url.hostname) && !url.pathname.startsWith('//')) {
    return url.pathname + url.search + url.hash;
  }
  return url.href;
}

export function canvaPresentation(value: string) {
  const url = httpsUrl(value.trim());
  if (!url || !['www.canva.com', 'canva.com'].includes(url.hostname)) return;
  if (!/^\/design\/[A-Za-z0-9_-]{6,}\/[A-Za-z0-9_-]{4,}\/view\/?$/.test(url.pathname)) return;
  const viewUrl = canvaOrigin + url.pathname.replace(/\/$/, '');
  return { viewUrl, embedUrl: viewUrl + '?embed' };
}

export function youtubeVideo(value: string) {
  const url = httpsUrl(value.trim());
  if (!url) return;

  let id: string | undefined;
  if (url.hostname === 'youtu.be') {
    id = url.pathname.split('/')[1];
  } else if (['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
    id = url.pathname === '/watch'
      ? url.searchParams.get('v') ?? undefined
      : /^\/(?:embed|shorts)\/([^/]+)$/.exec(url.pathname)?.[1];
  }
  if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return;

  return {
    watchUrl: 'https://www.youtube.com/watch?v=' + id,
    embedUrl: youtubeEmbedOrigin + '/embed/' + id,
  };
}

const imageFile = /\.(?:avif|gif|jpe?g|png|webp)$/i;
const videoFile = /\.(?:mp4|webm)$/i;
const localAsset = /^\/(?:images|favicon)\/[A-Za-z0-9_.-]+$/;
const cmsAsset = /^\/uploads\/[A-Za-z0-9_.-]+$/;

export function assetUrl(
  value: string,
  kind: 'image' | 'video',
  cmsOrigin?: string,
): string | undefined {
  if (!cleanUrl(value)) return;
  const file = kind === 'image' ? imageFile : videoFile;
  if (localAsset.test(value) && file.test(value)) return value;
  if (cmsOrigin && cmsAsset.test(value) && file.test(value)) return cmsOrigin + value;

  if (cmsOrigin && value.startsWith(cmsOrigin + '/')) {
    const path = value.slice(cmsOrigin.length);
    if (cmsAsset.test(path) && file.test(path)) return value;
  }

  const url = httpsUrl(value);
  if (url?.origin === archiveMediaOrigin &&
      url.pathname.startsWith('/dla6w0tbp/' + kind + '/upload/') &&
      file.test(url.pathname)) {
    return url.origin + url.pathname;
  }
}

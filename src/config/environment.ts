export function strapiOrigin(): string | undefined {
  const value = process.env.STRAPI_URL?.trim();
  if (!value) return;

  const url = new URL(value);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))) {
    throw new Error('STRAPI_URL deve ser uma origem HTTPS. HTTP é aceito apenas localmente.');
  }
  return url.origin;
}

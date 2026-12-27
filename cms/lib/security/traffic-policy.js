'use strict';

const reads = new Set(['GET', 'HEAD', 'OPTIONS']);
const authActions = new Set(['login', 'registration-info', 'register-admin', 'register', 'forgot-password', 'reset-password']);
const editorialResources = new Set(['articles', 'institutional-pages', 'projects', 'albums', 'books', 'talks', 'site-setting']);

const isUnder = (path, prefix) => path === prefix || path.startsWith(prefix + '/');

function requestPolicy(method, path, adminPath, multipart, hasAuthorization) {
  if ((method === 'GET' || method === 'HEAD') && path === '/_health') return 'health';
  if (isUnder(path, adminPath) && authActions.has(path.slice(adminPath.length + 1))) return 'auth';
  if (multipart || (!reads.has(method) && (isUnder(path, '/upload') || isUnder(path, '/api/upload')))) return 'upload';
  if (isUnder(path, '/api')) {
    if (!hasAuthorization) return 'anonymous';
    return reads.has(method) ? 'api' : 'write';
  }
  if (reads.has(method)) return 'read';
  return 'write';
}

function isEditorialRead(method, path) {
  if (method !== 'GET' && method !== 'HEAD') return false;
  const [, namespace, resource] = path.split('/', 3);
  return namespace === 'api' && editorialResources.has(resource);
}

function allowsWriteOrigin({ method, origin, fetchSite, hasCookie, referrer }, publicOrigin) {
  if (reads.has(method)) return true;
  if (fetchSite === 'cross-site' || fetchSite === 'same-site') return false;
  if (origin) return origin === publicOrigin;
  if (!hasCookie || fetchSite === 'same-origin') return true;

  try {
    return new URL(referrer).origin === publicOrigin;
  } catch {
    return false;
  }
}

module.exports = { allowsWriteOrigin, isEditorialRead, isUnder, requestPolicy };

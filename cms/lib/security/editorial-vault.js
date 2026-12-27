'use strict';

const { CompactEncrypt, compactDecrypt } = require('jose');

const marker = 'geu:jwe:1:';
const identifier = /^[A-Za-z0-9_-]{1,40}$/;
const algorithms = { keyManagementAlgorithms: ['dir'], contentEncryptionAlgorithms: ['A256GCM'] };
const type = 'geu-editorial+jwe';

function makeEditorialVault(environment = process.env) {
  const source = environment.CONTENT_ENCRYPTION_KEYS;
  const activeKey = environment.CONTENT_ENCRYPTION_ACTIVE_KEY;
  if (!source && !activeKey && environment.NODE_ENV !== 'production') return undefined;
  if (!source || !activeKey) {
    throw new Error('Configure CONTENT_ENCRYPTION_KEYS e CONTENT_ENCRYPTION_ACTIVE_KEY no CMS.');
  }

  let keys;
  try {
    const parsed = JSON.parse(source);
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error();
    keys = new Map(Object.entries(parsed).map(([id, value]) => {
      if (!identifier.test(id) || typeof value !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(value)) throw new Error();
      const key = Buffer.from(value, 'base64url');
      if (key.length !== 32 || key.toString('base64url') !== value) throw new Error();
      return [id, key];
    }));
    if (!keys.has(activeKey)) throw new Error();
  } catch {
    throw new Error('Use identificadores válidos e chaves de 32 bytes em base64url. A chave ativa deve existir no conjunto.');
  }

  async function open(value, scope) {
    if (!isSealed(value)) return { text: value };
    try {
      const result = await compactDecrypt(value.slice(marker.length), (header) => {
        const key = keys.get(header.kid);
        if (!key || header.typ !== type || header.scope !== scope) throw new Error();
        return key;
      }, algorithms);
      return { text: new TextDecoder('utf-8', { fatal: true }).decode(result.plaintext), keyId: result.protectedHeader.kid };
    } catch {
      throw new Error('Falha ao abrir o conteúdo editorial cifrado. Confira a integridade do registro e as chaves do CMS.');
    }
  }

  async function ensureSealed(value, scope) {
    if (typeof value !== 'string' || value === '') return value;
    const { text, keyId } = await open(value, scope);
    if (keyId === activeKey) return value;
    const token = await new CompactEncrypt(Buffer.from(text, 'utf8'))
      .setProtectedHeader({ alg: 'dir', enc: 'A256GCM', typ: type, kid: activeKey, scope })
      .encrypt(keys.get(activeKey));
    return marker + token;
  }

  return { ensureSealed, open };
}

function isSealed(value) {
  return typeof value === 'string' && value.startsWith(marker);
}

module.exports = { makeEditorialVault, isSealed };

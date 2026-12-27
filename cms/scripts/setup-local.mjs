import { randomBytes } from 'node:crypto';
import { appendFile, open, readFile, unlink, writeFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';

const secret = () => randomBytes(32).toString('hex');
const keyId = 'local-1';
const editorialSettings = {
  CONTENT_ENCRYPTION_KEYS: JSON.stringify({ [keyId]: randomBytes(32).toString('base64url') }),
  CONTENT_ENCRYPTION_ACTIVE_KEY: keyId,
};
const settings = {
  HOST: '127.0.0.1',
  PORT: '1337',
  PUBLIC_URL: 'http://127.0.0.1:1337',
  STRAPI_TELEMETRY_DISABLED: 'true',
  DATABASE_CLIENT: 'sqlite',
  APP_KEYS: [secret(), secret(), secret(), secret()].join(','),
  ADMIN_JWT_SECRET: secret(),
  API_TOKEN_SALT: secret(),
  TRANSFER_TOKEN_SALT: secret(),
  ENCRYPTION_KEY: secret(),
  ...editorialSettings,
};

const envFile = new URL('../.env', import.meta.url);
const lockFile = new URL('../.env.setup-lock', import.meta.url);
const serialize = (entries) => Object.entries(entries).map(([name, value]) => name + '=' + value).join('\n') + '\n';
const lock = await open(lockFile, 'wx', 0o600);

try {
  try {
    await writeFile(envFile, serialize(settings), { flag: 'wx', mode: 0o600 });
    console.log('Configuração local criada em cms/.env.');
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const current = parseEnv(await readFile(envFile, 'utf8'));
    const hasKeys = Boolean(current.CONTENT_ENCRYPTION_KEYS);
    const hasActiveKey = Boolean(current.CONTENT_ENCRYPTION_ACTIVE_KEY);
    if (hasKeys !== hasActiveKey) {
      throw new Error('Complete CONTENT_ENCRYPTION_KEYS e CONTENT_ENCRYPTION_ACTIVE_KEY no arquivo cms/.env.');
    }
    if (hasKeys) {
      console.log('As configurações e chaves existentes de cms/.env foram mantidas.');
    } else {
      await appendFile(envFile, '\n' + serialize(editorialSettings));
      console.log('Chave editorial acrescentada a cms/.env. As demais chaves foram mantidas.');
    }
  }
} finally {
  await lock.close();
  await unlink(lockFile);
}

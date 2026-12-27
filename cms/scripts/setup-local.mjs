import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const secret = () => randomBytes(32).toString('hex');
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
};

try {
  await writeFile(
    new URL('../.env', import.meta.url),
    Object.entries(settings).map(([name, value]) => name + '=' + value).join('\n') + '\n',
    { flag: 'wx', mode: 0o600 },
  );
  console.log('Configuração local criada em cms/.env.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('A configuração existente em cms/.env foi mantida.');
}

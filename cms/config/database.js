'use strict';

const path = require('node:path');

module.exports = ({ env }) => {
  const production = env('NODE_ENV') === 'production';
  const client = env('DATABASE_CLIENT', production ? 'postgres' : 'sqlite');
  if (client === 'sqlite') {
    return {
      connection: {
        client,
        connection: { filename: path.resolve(env('DATABASE_FILENAME', '.tmp/data.db')) },
        useNullAsDefault: true,
      },
    };
  }

  const connectionString = env('DATABASE_URL');
  if (client !== 'postgres' || !connectionString) {
    throw new Error('Configure DATABASE_CLIENT=postgres e DATABASE_URL para o banco do CMS.');
  }

  let url;
  try {
    url = new URL(connectionString);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) throw new Error();
  } catch {
    throw new Error('DATABASE_URL deve ser uma URL válida de PostgreSQL.');
  }
  const useTls = env.bool('DATABASE_SSL', true);
  if (production && !useTls) throw new Error('O PostgreSQL de produção requer TLS com certificado verificado.');

  // node-postgres prioriza parâmetros SSL da URL sobre o objeto ssl.
  const sslParameters = new Set(['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat']);
  for (const name of [...url.searchParams.keys()]) {
    if (sslParameters.has(name.toLowerCase())) url.searchParams.delete(name);
  }

  return {
    connection: {
      client,
      connection: {
        connectionString: url.toString(),
        ssl: useTls
          ? { rejectUnauthorized: true, ca: env('DATABASE_CA')?.replace(/\\n/g, '\n') }
          : false,
      },
      pool: { min: 0, max: 10 },
    },
  };
};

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

  return {
    connection: {
      client,
      connection: {
        connectionString,
        ssl: env.bool('DATABASE_SSL', true)
          ? { rejectUnauthorized: true, ca: env('DATABASE_CA')?.replace(/\\n/g, '\n') }
          : false,
      },
      pool: { min: 0, max: 10 },
    },
  };
};

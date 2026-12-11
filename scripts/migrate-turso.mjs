import { createClient } from '@libsql/client/web';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { drizzle } from 'drizzle-orm/libsql';

const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: authToken } = process.env;
if (!url || !authToken) throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN');

const client = createClient({ url, authToken });
try {
  await migrate(drizzle(client), { migrationsFolder: 'drizzle' });
  console.log('Turso migrations applied');
} finally {
  client.close();
}

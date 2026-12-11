import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createClient } from '@libsql/client/web';
import worker from './worker.mjs';

function database({ DMI_D1_ACCOUNT_ID: account, DMI_D1_DATABASE_ID: databaseId, DMI_D1_API_TOKEN: token }) {
  function prepare(sql, params = []) {
    const query = { sql, params };
    return {
      query,
      bind: (...values) => prepare(sql, values.map(String)),
      async first() { return (await this.all()).results[0] ?? null; },
      async all() { return (await batch([this]))[0]; },
    };
  }

  async function batch(statements) {
    if (!account || !databaseId || !token) throw new Error('D1 is not configured');
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/d1/database/${encodeURIComponent(databaseId)}/query`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ batch: statements.map(statement => statement.query) }),
      },
    );
    const body = await response.json();
    if (!response.ok || !body.success || body.result?.length !== statements.length ||
        body.result.some(result => !result.success)) throw new Error('D1 query failed');
    return body.result.map(result => ({ results: result.results ?? [] }));
  }
  return { prepare, batch };
}

export function tursoDatabase(client) {
  function prepare(sql, args = []) {
    const query = { sql, args };
    return {
      query,
      bind: (...values) => prepare(sql, values),
      async first() { return (await this.all()).results[0] ?? null; },
      async all() { return { results: (await client.execute(query)).rows }; },
    };
  }
  return {
    prepare,
    async batch(statements) {
      const results = await client.batch(statements.map(statement => statement.query), 'write');
      return results.map(result => ({ results: result.rows }));
    },
  };
}

const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: authToken } = process.env;
const db = url && authToken ? tursoDatabase(createClient({ url, authToken })) : database(process.env);
const env = { ...process.env, disableChatGptSignIn: true, DB: db };

export default async function handler(incoming, outgoing) {
  const headers = new Headers(incoming.headers);
  for (const name of [...headers.keys()]) {
    if (name.startsWith('oai-authenticated-') || name === 'cf-connecting-ip') headers.delete(name);
  }
  if (process.env.VERCEL === '1' && headers.has('x-vercel-forwarded-for')) {
    headers.set('cf-connecting-ip', headers.get('x-vercel-forwarded-for'));
  }
  const url = new URL(incoming.url, `https://${headers.get('host')}`);
  const request = new Request(url, {
    method: incoming.method,
    headers,
    ...(['GET', 'HEAD'].includes(incoming.method) ? {} : { body: Readable.toWeb(incoming), duplex: 'half' }),
  });
  const response = await worker.fetch(request, env);
  outgoing.statusCode = response.status;
  response.headers.forEach((value, name) => {
    if (name !== 'set-cookie') outgoing.setHeader(name, value);
  });
  const cookies = response.headers.getSetCookie();
  if (cookies.length) outgoing.setHeader('Set-Cookie', cookies);
  if (response.body) await pipeline(Readable.fromWeb(response.body), outgoing);
  else outgoing.end();
}

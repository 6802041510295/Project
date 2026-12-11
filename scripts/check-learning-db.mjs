import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { tursoDatabase } from '../.vercel/output/functions/site.func/index.mjs';
import worker from '../.vercel/output/functions/site.func/worker.mjs';

const client = createClient({ url: ':memory:' });
try {
  const migrations = { migrationsFolder: 'drizzle' };
  await migrate(drizzle(client), migrations);
  await migrate(drizzle(client), migrations);
  const env = { DB: tursoDatabase(client), disableChatGptSignIn: true };
  const base = 'https://test.example';
  function request(path, body, cookie) {
    return worker.fetch(new Request(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { Origin: base, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    }), env);
  }

  const credentials = { name: 'Test Student', email: 'student@example.test', password: randomUUID() };
  const register = await request('/api/auth/password/register', credentials);
  assert.equal(register.status, 200, await register.text());
  const login = await request('/api/auth/password/login', credentials);
  assert.equal(login.status, 200, await login.text());
  const cookie = login.headers.getSetCookie()[0].split(';')[0];
  const { viewer } = await (await request('/api/learning/session', null, cookie)).json();
  assert.equal(viewer.name, credentials.name);
  const event = await request('/api/learning/events', {
    learnerId: viewer.id,
    events: [{ type: 'answer', question: 0, choice: 0 }, { type: 'video', seconds: [1, 2], ended: false }],
  }, cookie);
  assert.equal(event.status, 200, await event.text());
  const { progress } = await (await request('/api/learning/me', null, cookie)).json();
  assert.equal(progress.answered, 1);
  assert.equal(progress.watched, 2);
  console.log('Passed migrations, registration, login, session and learning records.');
} finally {
  client.close();
}

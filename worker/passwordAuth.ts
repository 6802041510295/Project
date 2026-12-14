import { argon2id } from '@noble/hashes/argon2';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { digest, newToken, normalizedEmail, nowSeconds, readBody, startPasswordSession } from './emailAuth';
import { error, json } from './http';
import { isInstructorEmail, readIdentity } from './learning';
import type { LearningEnv } from './learning';
import { MIN_PASSWORD_LENGTH } from '../src/account/learningTypes';

const dummySalt = '0'.repeat(32);

function passwordHash(password: string, salt: string) {
  const hash = argon2id(password, hexToBytes(salt), { m: 19 * 1024, t: 2, p: 1, dkLen: 32 });
  return 'argon2id-v1:' + bytesToHex(hash);
}

function equalHash(actual: string, expected: string) {
  if (actual.length !== expected.length) return false;
  let differences = 0;
  for (let i = 0; i < actual.length; i++) differences |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return differences === 0;
}

const commonPasswords = new Set([
  '12345678', '123456789', '1234567890', '123456789012345', '1234567890123456',
  'password', 'password1', 'password123', 'passwordpassword', 'password123456789',
  'qwerty123', 'qwertyuiop', 'qwertyuiopasdfgh', 'iloveyou', 'letmein123',
]);

async function reserveAttempt(request: Request, env: LearningEnv, email: string) {
  const [address, network] = await Promise.all([
    digest(email), digest(request.headers.get('CF-Connecting-IP') ?? 'unknown'),
  ]);
  const now = nowSeconds();
  const cutoff = now - 600;
  const [attempt] = await env.DB.batch([
    env.DB.prepare(`INSERT INTO password_attempts (address_hash, network_hash, attempted_at)
      SELECT ?, ?, ?
      WHERE (SELECT COUNT(*) FROM password_attempts WHERE address_hash = ? AND attempted_at > ?) < 8
        AND (SELECT COUNT(*) FROM password_attempts WHERE network_hash = ? AND attempted_at > ?) < 160
        AND (SELECT COUNT(*) FROM password_attempts WHERE attempted_at > ?) < 1000
      RETURNING id`).bind(address, network, now, address, cutoff, network, cutoff, cutoff),
    env.DB.prepare('DELETE FROM password_attempts WHERE attempted_at <= ?').bind(cutoff),
  ]);
  return attempt.results.length > 0;
}

export async function passwordAuthApi(request: Request, env: LearningEnv, path: string) {
  const action = path.slice('/api/auth/password/'.length);
  if (action !== 'login' && action !== 'register' && action !== 'instructor' && action !== 'reset') return error(404, 'not_found');
  if (request.method !== 'POST') return error(405, 'method_not_allowed');
  if (request.headers.get('Origin') !== new URL(request.url).origin) return error(403, 'origin_mismatch');
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return error(415, 'json_required');

  const identity = action === 'instructor' || action === 'reset' ? await readIdentity(request, env) : null;
  if (action === 'instructor' && (identity?.viewer.role !== 'instructor' || identity.viewer.method !== 'chatgpt')) {
    return error(403, 'verified_instructor_required');
  }

  if (action === 'reset' && (identity?.viewer.method !== 'email' || !identity.verified || identity.viewer.role !== 'student')) {
    return error(403, 'verified_email_required');
  }
  const body = await readBody(request, 2048);
  const email = normalizedEmail(identity?.email ?? body?.email);
  const rawPassword = typeof body?.password === 'string' ? body.password : '';
  const password = rawPassword.normalize('NFC');
  const length = Array.from(password).length;
  if (!email) return error(400, 'invalid_email');
  if (!length || length > 128) return error(400, action === 'login' ? 'invalid_credentials' : 'password_length');
  if (action !== 'login') {
    if (length < MIN_PASSWORD_LENGTH) return error(400, 'password_length');
    if (commonPasswords.has(password.toLowerCase()) || /^(.)\1+$/su.test(password)) return error(400, 'password_common');
  }
  const name = typeof body?.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  if (action === 'register' && (name.length < 2 || name.length > 100)) return error(400, 'invalid_name');
  if (action === 'register' && isInstructorEmail(email, env)) return error(403, 'registration_unavailable');
  if (!await reserveAttempt(request, env, email)) return error(429, 'password_try_later');

  if (action === 'login') {
    const account = await env.DB.prepare('SELECT user_id AS id, salt, password_hash AS hash FROM password_accounts WHERE email = ?')
      .bind(email).first<{ id: string; hash: string; salt: string }>();
    const calculated = passwordHash(password, account?.salt ?? dummySalt);
    if (!account || !equalHash(calculated, account.hash)) return error(401, 'invalid_credentials');
    return startPasswordSession(request, env, email, account.id, account.hash);
  }

  const salt = newToken().slice(0, 32);
  const hash = passwordHash(password, salt);
  if (action === 'reset') {
    const [updated] = await env.DB.batch([
      env.DB.prepare(`UPDATE password_accounts SET password_hash = ?, salt = ?, email_verified = 1
        WHERE email = ? AND user_id LIKE 'password:%' RETURNING user_id`).bind(hash, salt, email),
      env.DB.prepare(`DELETE FROM email_sessions WHERE password_account IN
        (SELECT user_id FROM password_accounts WHERE email = ? AND password_hash = ?)`).bind(email, hash),
    ]);
    return updated.results.length ? json({ saved: true }) : error(404, 'no_password_account');
  }
  if (action === 'instructor' && identity) {
    const { id, name } = identity.viewer;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM email_sessions WHERE password_account IS NOT NULL AND (password_account = ? OR email = ?)')
        .bind(id, email),
      env.DB.prepare('DELETE FROM password_accounts WHERE user_id = ? AND email <> ?').bind(id, email),
      env.DB.prepare(`INSERT INTO password_accounts (email, user_id, display_name, password_hash, salt, email_verified)
        VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT (email) DO UPDATE SET user_id = excluded.user_id,
          display_name = excluded.display_name, password_hash = excluded.password_hash, salt = excluded.salt, email_verified = 1`)
        .bind(email, id, name, hash, salt),
    ]);
    return json({ saved: true });
  }

  const id = `password:${crypto.randomUUID()}`;
  const account = await env.DB.prepare(`INSERT INTO password_accounts (email, user_id, display_name, password_hash, salt)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING RETURNING user_id`).bind(email, id, name, hash, salt).first();
  if (!account) return error(409, 'registration_unavailable');
  return startPasswordSession(request, env, email, id, hash);
}

import { error, json } from './http';
import type { Database } from './learning';
import { signInReturnPath } from '../src/account/lessonAccess';

export type EmailAuthEnv = {
  DB: Database;
  DMI_RESEND_API_KEY?: string;
  DMI_EMAIL_FROM?: string;
};

const linkLifetime = 15 * 60;
export const sessionLifetime = 7 * 24 * 60 * 60;
const sessionCookie = '__Host-dmi-email';
const tokenPattern = /^[0-9a-f]{64}$/;
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;

export const nowSeconds = () => Math.floor(Date.now() / 1000);
const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
export const newToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const digest = async (value: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));

export function sessionCookieHeader(token: string, maxAge: number) {
  return `${sessionCookie}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

export function readCookie(request: Request, name: string) {
  return request.headers.get('Cookie')?.split(';').map(item => item.trim())
    .find(item => item.startsWith(`${name}=`))?.slice(name.length + 1);
}

export function sessionToken(request: Request) {
  const value = readCookie(request, sessionCookie);
  return value && tokenPattern.test(value) ? value : null;
}

export const emailSignInEnabled = (env: EmailAuthEnv) => Boolean(env.DMI_RESEND_API_KEY?.trim() && env.DMI_EMAIL_FROM?.trim());

export function normalizedEmail(value: unknown) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 254 && emailPattern.test(email) ? email : null;
}

export async function readEmailIdentity(request: Request, env: EmailAuthEnv) {
  const token = sessionToken(request);
  if (!token) return null;
  const session = await env.DB.prepare(`SELECT s.email, s.password_account AS passwordAccount,
      a.display_name AS name, a.email_verified AS verified,
      s.google_subject AS googleSubject, s.google_name AS googleName, s.google_email_verified AS googleVerified
    FROM email_sessions s LEFT JOIN password_accounts a ON a.user_id = s.password_account
    WHERE s.token_hash = ? AND s.expires_at > ? AND (s.password_account IS NULL OR a.user_id IS NOT NULL)`)
    .bind(await digest(token), nowSeconds())
    .first<{
      email: string; passwordAccount: string | null; name: string | null; verified: number | null;
      googleSubject: string | null; googleName: string | null; googleVerified: number | null;
    }>();
  if (!session) return null;
  if (session.googleSubject) return {
    email: session.email,
    id: `google:${session.googleSubject}`,
    name: session.googleName ?? session.email,
    verified: session.googleVerified === 1,
    method: 'google' as const,
  };
  return {
    email: session.email,
    id: session.passwordAccount ?? `email:${await digest(session.email)}`,
    name: session.name ?? session.email,
    verified: session.passwordAccount === null || session.verified === 1,
    method: session.passwordAccount === null ? 'email' as const : 'password' as const,
  };
}

export async function readBody(request: Request, maxBytes = 1024): Promise<Record<string, unknown> | null> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    const body: unknown = JSON.parse(text + decoder.decode());
    return body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

export async function startPasswordSession(request: Request, env: EmailAuthEnv, email: string, accountId: string, passwordHash: string) {
  const token = newToken();
  const previous = sessionToken(request);
  const [hash, previousHash] = await Promise.all([digest(token), previous ? digest(previous) : '']);
  const now = nowSeconds();
  const [created] = await env.DB.batch([
    env.DB.prepare(`INSERT INTO email_sessions (token_hash, email, expires_at, password_account)
      SELECT ?, email, ?, user_id FROM password_accounts WHERE email = ? AND user_id = ? AND password_hash = ?
      RETURNING token_hash`).bind(hash, now + sessionLifetime, email, accountId, passwordHash),
    env.DB.prepare(`DELETE FROM email_sessions WHERE expires_at <= ? OR
      (token_hash = ? AND EXISTS (SELECT 1 FROM email_sessions WHERE token_hash = ?))`).bind(now, previousHash, hash),
  ]);
  if (!created.results.length) return error(401, 'invalid_credentials');
  return json({ signedIn: true }, 200, sessionCookieHeader(token, sessionLifetime));
}

async function sendLink(request: Request, env: EmailAuthEnv, email: string, returnTo: string | null) {
  const token = newToken();
  const [hash, network] = await Promise.all([
    digest(token),
    // Cloudflare supplies the connecting address. An unavailable address shares a limit.
    digest(request.headers.get('CF-Connecting-IP') ?? 'unknown'),
  ]);
  const now = nowSeconds();
  const hourAgo = now - 3600;
  const dayAgo = now - 86400;
  const [reservation] = await env.DB.batch([
    env.DB.prepare(`INSERT INTO email_sign_in_links (token_hash, email, network_hash, created_at, expires_at)
      SELECT ?, ?, ?, ?, ?
      WHERE NOT EXISTS (SELECT 1 FROM email_sign_in_links WHERE email = ? AND created_at > ?)
        AND (SELECT COUNT(*) FROM email_sign_in_links WHERE email = ? AND created_at > ?) < 5
        AND (SELECT COUNT(*) FROM email_sign_in_links WHERE network_hash = ? AND created_at > ?) < 120
        AND (SELECT COUNT(*) FROM email_sign_in_links WHERE created_at > ?) < 300
      RETURNING token_hash`)
      .bind(hash, email, network, now, now + linkLifetime, email, now - 60, email, hourAgo, network, hourAgo, dayAgo),
    env.DB.prepare('DELETE FROM email_sign_in_links WHERE created_at <= ?').bind(dayAgo),
    env.DB.prepare('DELETE FROM email_sessions WHERE expires_at <= ?').bind(now),
  ]);
  if (reservation.results.length === 0) return error(429, 'try_later');

  // Keep the token in the fragment so opening a link never sends it in an HTTP URL.
  const query = new URLSearchParams({ 'email-token': token, 'email-address': email });
  if (returnTo) query.set('returnTo', returnTo);
  const link = new URL(`/#/account?${query}`, request.url);
  try {
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.DMI_RESEND_API_KEY?.trim()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.DMI_EMAIL_FROM?.trim(),
        to: [email],
        subject: 'ลิงก์เข้าสู่ระบบ Data Mining Interactive Learning',
        text: `เปิดลิงก์แล้วกดยืนยันเพื่อเข้าสู่ระบบ\n\n${link.href}\n\nลิงก์นี้ใช้ได้หนึ่งครั้งภายใน 15 นาที หากคุณไม่ได้ขอลิงก์นี้ สามารถละเว้นอีเมลได้`,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (sent.ok) return json({ sent: true });
  } catch {
    // Delivery failures leave the reservation in place to limit repeated requests.
  }
  return error(503, 'delivery_unavailable');
}

async function redeemLink(request: Request, env: EmailAuthEnv, token: string, email: string) {
  const now = nowSeconds();
  const nextToken = newToken();
  const previousToken = sessionToken(request);
  const [hash, sessionHash, previousHash] = await Promise.all([
    digest(token), digest(nextToken), previousToken ? digest(previousToken) : '',
  ]);
  const [created] = await env.DB.batch([
    env.DB.prepare(`INSERT INTO email_sessions (token_hash, email, expires_at)
      SELECT ?, email, ? FROM email_sign_in_links
      WHERE token_hash = ? AND email = ? AND used_at IS NULL AND expires_at > ? RETURNING token_hash`)
      .bind(sessionHash, now + sessionLifetime, hash, email, now),
    env.DB.prepare(`UPDATE email_sign_in_links SET used_at = ?
      WHERE token_hash = ? AND email = ? AND used_at IS NULL AND expires_at > ?`).bind(now, hash, email, now),
    env.DB.prepare(`DELETE FROM email_sessions WHERE token_hash = ?
      AND EXISTS (SELECT 1 FROM email_sessions WHERE token_hash = ?)`).bind(previousHash, sessionHash),
  ]);
  if (created.results.length === 0) return error(400, 'invalid_or_expired_link');
  return json({ signedIn: true }, 200, sessionCookieHeader(nextToken, sessionLifetime));
}

export async function emailAuthApi(request: Request, env: EmailAuthEnv, path: string) {
  if (request.method !== 'POST') return error(405, 'method_not_allowed');
  if (request.headers.get('Origin') !== new URL(request.url).origin) return error(403, 'origin_mismatch');
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return error(415, 'json_required');

  if (path === '/api/auth/email/sign-out') {
    const token = sessionToken(request);
    if (token) await env.DB.prepare('DELETE FROM email_sessions WHERE token_hash = ?').bind(await digest(token)).all();
    return json({ signedOut: true }, 200, sessionCookieHeader('', 0));
  }

  if (!emailSignInEnabled(env)) return error(503, 'email_sign_in_unavailable');
  if (request.headers.get('oai-authenticated-user-id') && request.headers.get('oai-authenticated-user-email')) {
    return error(409, 'chatgpt_session_active');
  }

  const body = await readBody(request);
  if (!body) return error(400, 'invalid_json');
  const email = normalizedEmail(body.email);
  if (path === '/api/auth/email/request') {
    if (!email) return error(400, 'invalid_email');
    return sendLink(request, env, email, signInReturnPath(body.returnTo));
  }
  if (path === '/api/auth/email/redeem') {
    if (!email || typeof body.token !== 'string' || !tokenPattern.test(body.token)) return error(400, 'invalid_or_expired_link');
    return redeemLink(request, env, body.token, email);
  }
  return error(404, 'not_found');
}

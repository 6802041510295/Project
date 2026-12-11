import { base64url, createRemoteJWKSet, jwtVerify } from 'jose';
import { accountPath, signInReturnPath } from '../src/account/lessonAccess';
import { digest, newToken, normalizedEmail, nowSeconds, readCookie, sessionCookieHeader, sessionLifetime, sessionToken } from './emailAuth';
import { error } from './http';
import type { Database } from './learning';

export type GoogleAuthEnv = { DB: Database; DMI_GOOGLE_CLIENT_ID?: string; DMI_GOOGLE_CLIENT_SECRET?: string };
const callbackPath = '/api/auth/google/callback';
const flowCookie = '__Host-dmi-google-flow';
const flowDuration = 600;
const tokenFormat = /^[a-f0-9]{64}$/;
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'), { timeoutDuration: 6000 });

export const googleSignInEnabled = (env: GoogleAuthEnv) =>
  Boolean(env.DMI_GOOGLE_CLIENT_ID?.trim() && env.DMI_GOOGLE_CLIENT_SECRET?.trim());

function flowHeader(value: string, maxAge: number) {
  return `${flowCookie}=${value}; Max-Age=${maxAge}; Path=/; Secure; HttpOnly; SameSite=Lax`;
}

function redirect(location: URL, ...cookies: string[]) {
  const headers = new Headers({
    Location: location.href,
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
  });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 303, headers });
}

type Flow = { state: string; nonce: string; verifier: string; expires: number; returnTo: string | null };

function readFlow(request: Request): Flow | null {
  try {
    const cookie = readCookie(request, flowCookie);
    if (!cookie) return null;
    const parsed: unknown = JSON.parse(decodeURIComponent(cookie));
    if (!parsed || typeof parsed !== 'object') return null;
    const { state, nonce, verifier, expires, returnTo } = parsed as Partial<Flow>;
    if (typeof state !== 'string' || !tokenFormat.test(state) ||
        typeof nonce !== 'string' || !tokenFormat.test(nonce) ||
        typeof verifier !== 'string' || !tokenFormat.test(verifier) ||
        typeof expires !== 'number' || expires <= nowSeconds()) return null;
    return { state, nonce, verifier, expires, returnTo: signInReturnPath(returnTo) };
  } catch {
    return null;
  }
}

export async function googleAuthApi(request: Request, env: GoogleAuthEnv, path: string) {
  if (request.method !== 'GET') return error(405, 'method_not_allowed');
  if (path !== '/api/auth/google/start' && path !== callbackPath) return error(404, 'not_found');
  const url = new URL(request.url);
  const redirectUri = new URL(callbackPath, url).href;
  const clientId = env.DMI_GOOGLE_CLIENT_ID?.trim();
  const secret = env.DMI_GOOGLE_CLIENT_SECRET?.trim();
  const flow = path === callbackPath ? readFlow(request) : null;
  const returnTo = flow?.returnTo ?? signInReturnPath(url.searchParams.get('returnTo'));
  const failed = (reason: string) => {
    const query = new URLSearchParams({ googleError: reason });
    if (returnTo) query.set('returnTo', returnTo);
    return redirect(new URL(`/#/account?${query}`, url), flowHeader('', 0));
  };
  if (!clientId || !secret) return failed('unavailable');
  if (request.headers.get('oai-authenticated-user-id') && request.headers.get('oai-authenticated-user-email')) return failed('signed_in');
  if (path !== callbackPath) {
    const newFlow: Flow = {
      state: newToken(), nonce: newToken(), verifier: newToken(), expires: nowSeconds() + flowDuration, returnTo,
    };
    const google = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(newFlow.verifier));
    google.search = new URLSearchParams({
      client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope: 'openid email profile',
      state: newFlow.state, nonce: newFlow.nonce, code_challenge: base64url.encode(new Uint8Array(challenge)),
      code_challenge_method: 'S256', prompt: 'select_account',
    }).toString();
    return redirect(google, flowHeader(encodeURIComponent(JSON.stringify(newFlow)), flowDuration));
  }
  if (!flow || url.searchParams.get('state') !== flow.state) return failed('failed');
  if (url.searchParams.get('error') === 'access_denied') return failed('cancelled');
  const code = url.searchParams.get('code');
  if (!code || code.length > 4096) return failed('failed');
  try {
    const exchange = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code', code, client_id: clientId, client_secret: secret,
        redirect_uri: redirectUri, code_verifier: flow.verifier,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!exchange.ok) return failed('failed');
    const tokens = await exchange.json() as { id_token?: unknown } | null;
    if (typeof tokens?.id_token !== 'string') return failed('failed');
    const { payload } = await jwtVerify(tokens.id_token, googleKeys, {
      audience: clientId, issuer: ['https://accounts.google.com', 'accounts.google.com'], algorithms: ['RS256'],
      requiredClaims: ['sub', 'iat', 'exp', 'nonce', 'email', 'email_verified'],
    });
    const email = normalizedEmail(payload.email);
    const subject = payload.sub;
    if (!email || !subject || subject.length > 255 || payload.email_verified !== true ||
        payload.nonce !== flow.nonce || (payload.azp !== undefined && payload.azp !== clientId)) return failed('failed');
    // Google is authoritative for Gmail and hosted Workspace addresses.
    const verified = email.endsWith('@gmail.com') || (typeof payload.hd === 'string' && Boolean(payload.hd));
    const name = (typeof payload.name === 'string' ? payload.name.trim().slice(0, 100) : '') || email;
    const token = newToken();
    const previous = sessionToken(request);
    const [hash, previousHash] = await Promise.all([digest(token), previous ? digest(previous) : '']);
    const now = nowSeconds();
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO email_sessions
        (token_hash, email, expires_at, google_subject, google_name, google_email_verified) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(hash, email, now + sessionLifetime, subject, name, Number(verified)),
      env.DB.prepare('DELETE FROM email_sessions WHERE token_hash = ? OR expires_at <= ?').bind(previousHash, now),
    ]);
    return redirect(new URL(`/#${accountPath(flow.returnTo ?? '/home')}`, url), sessionCookieHeader(token, sessionLifetime), flowHeader('', 0));
  } catch {
    return failed('failed');
  }
}

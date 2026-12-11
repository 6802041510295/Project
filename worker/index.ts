import { learningApi, readIdentity } from './learning';
import type { LearningEnv } from './learning';
import { emailAuthApi } from './emailAuth';
import { passwordAuthApi } from './passwordAuth';
import { googleAuthApi } from './googleAuth';
import { error as apiError } from './http';
import { assessmentApi } from './assessment';

declare const siteFiles: Record<string, { type: string; base64: string; requiresSignIn: boolean }>;

function decode(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function videoResponse(request: Request, base64: string, headers: Headers) {
  const size = base64.length / 4 * 3 - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Length', String(size));
  if (request.method === 'HEAD') return new Response(null, { headers });
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '');
  if (!match || (!match[1] && !match[2])) return new Response(decode(base64), { headers });

  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start >= size || end < start) {
    headers.set('Content-Range', `bytes */${size}`);
    headers.set('Content-Length', '0');
    return new Response(null, { status: 416, headers });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(decode(base64).subarray(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request: Request, env: LearningEnv) {
    const { pathname } = new URL(request.url);
    const emailAuth = pathname.startsWith('/api/auth/email/');
    const passwordAuth = pathname.startsWith('/api/auth/password/');
    const googleAuth = pathname.startsWith('/api/auth/google/');
    const assessment = pathname === '/api/assessment/kmeans/pre' || pathname === '/api/assessment/kmeans/post';
    if (emailAuth || passwordAuth || googleAuth || assessment || pathname.startsWith('/api/learning/')) {
      try {
        if (emailAuth) return await emailAuthApi(request, env, pathname);
        if (passwordAuth) return await passwordAuthApi(request, env, pathname);
        if (googleAuth) return await googleAuthApi(request, env, pathname);
        if (assessment) return await assessmentApi(request, env, pathname);
        return await learningApi(request, env, pathname);
      }
      catch (error) {
        console.error('Site API failed:', error instanceof Error ? error.name : 'UnknownError');
        return apiError(503, 'temporarily_unavailable');
      }
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405 });
    }
    const assetPath = pathname === '/index.html' ? '/' : pathname;
    const file = Object.hasOwn(siteFiles, assetPath) ? siteFiles[assetPath] : undefined;
    if (!file) return new Response('Not found', { status: 404 });
    if (file.requiresSignIn) {
      try {
        if (!await readIdentity(request, env)) return apiError(401, 'sign_in_required');
      } catch {
        return apiError(503, 'temporarily_unavailable');
      }
    }
    const headers = new Headers({
      'Content-Type': file.type,
      'Cache-Control': file.requiresSignIn ? 'private, no-store'
        : pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    if (file.type.startsWith('video/')) return videoResponse(request, file.base64, headers);
    return new Response(request.method === 'HEAD' ? null : decode(file.base64), { headers });
  },
};

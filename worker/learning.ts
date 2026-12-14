import { kmeansSections } from '../src/model';
import { videoQuestions } from '../src/kmeans/videoQuestions';
import { KMEANS_VIDEO_SECONDS } from '../src/account/learningTypes';
import type { LearnerSummary, LearningEvent, Viewer } from '../src/account/learningTypes';
import { emailSignInEnabled, readEmailIdentity } from './emailAuth';
import type { EmailAuthEnv } from './emailAuth';
import { googleSignInEnabled } from './googleAuth';
import type { GoogleAuthEnv } from './googleAuth';
import { error, json } from './http';

type Statement = {
  bind(...values: (string | number)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
};
export type Database = {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<{ results: unknown[] }[]>;
};
export type LearningEnv = EmailAuthEnv & GoogleAuthEnv & {
  DMI_INSTRUCTOR_EMAILS?: string;
  disableChatGptSignIn?: boolean;
};

const sections = new Set<string>(kmeansSections.map(section => section.id));

function chatIdentity(request: Request) {
  const id = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email')?.trim();
  if (!id || !email) return null;
  const encodedName = request.headers.get('oai-authenticated-user-full-name');
  let name = email;
  if (encodedName && request.headers.get('oai-authenticated-user-full-name-encoding') === 'percent-encoded-utf-8') {
    try { name = decodeURIComponent(encodedName).trim() || email; } catch { /* Use the verified email. */ }
  }
  return { id, email, name, verified: true, method: 'chatgpt' as const };
}

export function isInstructorEmail(email: string, env: LearningEnv) {
  return (env.DMI_INSTRUCTOR_EMAILS ?? '').split(',').some(item => item.trim().toLowerCase() === email.toLowerCase());
}

export async function readIdentity(request: Request, env: LearningEnv) {
  const chat = chatIdentity(request);
  const local = await readEmailIdentity(request, env);
  const identity = local?.method === 'password' ? local : chat ?? local;
  if (!identity) return null;
  const { id, email, name, method, verified } = identity;
  const role = verified && isInstructorEmail(email, env) ? 'instructor' : 'student';
  return { email, verified, viewer: { id, name, role, method } satisfies Viewer };
}

function wholeNumber(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && min <= value && value <= max;
}

function validEvent(value: unknown): value is LearningEvent {
  if (!value || typeof value !== 'object') return false;
  const event = value as Record<string, unknown>;
  switch (event.type) {
    case 'visit':
      return typeof event.section === 'string' && sections.has(event.section);
    case 'answer':
      return wholeNumber(event.question, 0, videoQuestions.length - 1) &&
        wholeNumber(event.choice, 0, videoQuestions[event.question].options.length - 1);
    case 'video':
      return typeof event.ended === 'boolean' &&
        Array.isArray(event.seconds) && event.seconds.length <= KMEANS_VIDEO_SECONDS &&
        event.seconds.every(second => wholeNumber(second, 1, KMEANS_VIDEO_SECONDS));
    default:
      return false;
  }
}

const summaries = `
  SELECT id, display_name AS name, email, email_verified AS emailVerified,
    first_seen_at AS firstSeenAt, last_seen_at AS lastSeenAt,
    (SELECT COUNT(*) FROM lesson_visits WHERE learner_id = learners.id) AS sections,
    (SELECT COUNT(*) FROM video_seconds WHERE learner_id = learners.id) AS watched,
    video_ended AS ended,
    (SELECT COUNT(*) FROM video_answers WHERE learner_id = learners.id) AS answered,
    (SELECT COALESCE(SUM(correct), 0) FROM video_answers WHERE learner_id = learners.id) AS score
  FROM learners`;

type StoredSummary = Omit<LearnerSummary, 'ended' | 'emailVerified'> & { ended: number; emailVerified: number };
const summary = (row: StoredSummary) => ({ ...row, ended: Boolean(row.ended), emailVerified: Boolean(row.emailVerified) });

function statementsFor(db: Database, id: string, event: LearningEvent): Statement[] {
  switch (event.type) {
    case 'visit':
      return [db.prepare('INSERT OR IGNORE INTO lesson_visits (learner_id, section) VALUES (?, ?)').bind(id, event.section)];
    case 'answer':
      return [db.prepare('INSERT OR IGNORE INTO video_answers (learner_id, question, choice, correct) VALUES (?, ?, ?, ?)')
        .bind(id, event.question, event.choice, Number(videoQuestions[event.question].answer === event.choice))];
    case 'video': {
      const statements = [];
      if (event.ended) statements.push(db.prepare('UPDATE learners SET video_ended = 1 WHERE id = ?').bind(id));
      if (event.seconds.length) statements.push(db.prepare(
        'INSERT OR IGNORE INTO video_seconds (learner_id, second) SELECT ?, value FROM json_each(?)',
      ).bind(id, JSON.stringify(event.seconds)));
      return statements;
    }
  }
}

export async function learningApi(request: Request, env: LearningEnv, path: string) {
  const identity = await readIdentity(request, env);
  if (path === '/api/learning/session' && request.method === 'GET') {
    return json({
      viewer: identity?.viewer ?? null,
      emailSignIn: emailSignInEnabled(env),
      googleSignIn: googleSignInEnabled(env),
      chatGptSignIn: !env.disableChatGptSignIn,
    });
  }
  if (!identity) return error(401, 'sign_in_required');
  const { viewer, email, verified } = identity;

  if (path === '/api/learning/report' && request.method === 'GET') {
    if (viewer.role !== 'instructor') return error(403, 'instructor_required');
    const { results } = await env.DB.prepare(`${summaries} ORDER BY last_seen_at DESC, learners.id`).all<StoredSummary>();
    return json({ learners: results.map(summary) });
  }
  if (path === '/api/learning/me' && request.method === 'GET') {
    if (viewer.role !== 'student') return error(403, 'student_required');
    const row = await env.DB.prepare(`${summaries} WHERE learners.id = ?`).bind(viewer.id).first<StoredSummary>();
    return json({ progress: row ? summary(row) : null });
  }
  if (path !== '/api/learning/events' || request.method !== 'POST') return error(404, 'not_found');
  if (viewer.role !== 'student') return error(403, 'student_required');
  if (request.headers.get('Origin') !== new URL(request.url).origin) return error(403, 'origin_mismatch');
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return error(415, 'json_required');
  const content = await request.text();
  if (content.length > 20_000) return error(413, 'payload_too_large');
  let body: { learnerId?: unknown; events?: unknown[] };
  try { body = JSON.parse(content); } catch { return error(400, 'invalid_json'); }
  if (!body || body.learnerId !== viewer.id) return error(403, 'account_mismatch');
  const { events } = body;
  if (!Array.isArray(events) || !events.length || events.length > 20 || !events.every(validEvent)) {
    return error(400, 'invalid_events');
  }

  const timestamp = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO learners (id, display_name, email, email_verified, first_seen_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET display_name = excluded.display_name, email = excluded.email,
        email_verified = excluded.email_verified,
        last_seen_at = MAX(learners.last_seen_at, excluded.last_seen_at)`)
      .bind(viewer.id, viewer.name, email, Number(verified), timestamp, timestamp),
    ...events.flatMap(event => statementsFor(env.DB, viewer.id, event)),
  ]);
  return json({ saved: true });
}

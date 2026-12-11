import { questions } from '../src/assessment/questions';
import { readBody } from './emailAuth';
import { error, json } from './http';
import { readIdentity } from './learning';
import type { LearningEnv } from './learning';

const key = [1, 2, 2, 0, 1, 3, 0, 2, 1, 2, 0, 1, 3, 0, 2, 3];
type Result = { score: number; submittedAt: string };

export async function assessmentApi(request: Request, env: LearningEnv, path: string) {
  const mode = path.split('/').at(-1);
  if (mode !== 'pre' && mode !== 'post') return error(404, 'not_found');
  const identity = await readIdentity(request, env);
  if (!identity) return error(401, 'sign_in_required');
  const id = identity.viewer.id;
  const result = () => env.DB.prepare(
    'SELECT score, submitted_at AS submittedAt FROM kmeans_assessments WHERE learner_id = ? AND mode = ?',
  ).bind(id, mode).first<Result>();
  if (request.method === 'GET') return json({ result: await result() });
  if (request.method !== 'POST') return error(405, 'method_not_allowed');
  if (request.headers.get('Origin') !== new URL(request.url).origin) return error(403, 'origin_mismatch');
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return error(415, 'json_required');
  const body = await readBody(request);
  const answers = body?.answers;
  if (!Array.isArray(answers) || answers.length !== questions.length ||
      answers.some(answer => !Number.isInteger(answer) || answer < 0 || answer > 3)) {
    return error(400, 'invalid_answers');
  }
  const score = key.reduce((sum, answer, index) => sum + Number(answers[index] === answer), 0);
  await env.DB.prepare(
    'INSERT INTO kmeans_assessments (learner_id, mode, score, submitted_at) VALUES (?, ?, ?, ?) ON CONFLICT (learner_id, mode) DO NOTHING',
  ).bind(id, mode, score, new Date().toISOString()).all();
  return json({ result: await result() });
}

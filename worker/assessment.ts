import { readBody } from './emailAuth';
import { error, json } from './http';
import { readIdentity } from './learning';
import type { LearningEnv } from './learning';

const assessments = {
  clustering: { table: 'clustering_assessments', key: [1, 3, 1, 2, 0, 3, 2, 1, 3, 2] },
  kmeans: { table: 'kmeans_assessments', key: [1, 2, 2, 0, 1, 3, 0, 2, 1, 2, 0, 1, 3, 0, 2, 3] },
  agglomerative: { table: 'agglomerative_assessments', key: [1, 3, 0, 2, 1, 3, 0, 2, 1, 0, 3, 2, 1, 0, 2] },
};
type Result = { score: number; submittedAt: string };

export async function assessmentApi(request: Request, env: LearningEnv, path: string) {
  const [, , , topic, mode] = path.split('/');
  if (topic !== 'clustering' && topic !== 'kmeans' && topic !== 'agglomerative') return error(404, 'not_found');
  const { key, table } = assessments[topic];
  if (mode !== 'pre' && mode !== 'post') return error(404, 'not_found');
  const identity = await readIdentity(request, env);
  if (!identity) return error(401, 'sign_in_required');
  const id = identity.viewer.id;
  const result = async () => {
    const row = await env.DB.prepare(
    `SELECT score, choices, submitted_at AS submittedAt FROM ${table} WHERE learner_id = ? AND mode = ?`,
      ).bind(id, mode).first<Result & { choices: string | null }>();
    if (!row) return null;
    const {choices, ...summary} = row;
    if (mode === 'pre') return summary;
    return { ...summary, correct: key, selected: choices ? JSON.parse(choices) : null };
  };
  if (request.method === 'GET') return json({ result: await result() });
  if (request.method !== 'POST') return error(405, 'method_not_allowed');
  if (request.headers.get('Origin') !== new URL(request.url).origin) return error(403, 'origin_mismatch');
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return error(415, 'json_required');
  const body = await readBody(request);
  const answers = body?.answers;
  if (!Array.isArray(answers) || answers.length !== key.length ||
      answers.some(answer => !Number.isInteger(answer) || answer < 0 || answer > 3)) {
    return error(400, 'invalid_answers');
  }
  const score = key.reduce((sum, answer, index) => sum + Number(answers[index] === answer), 0);
  await env.DB.prepare(
    `INSERT INTO ${table} (learner_id, mode, score, submitted_at, choices) VALUES (?, ?, ?, ?, ?) ON CONFLICT (learner_id, mode) DO NOTHING`,
  ).bind(id, mode, score, new Date().toISOString(), mode === 'post' ? JSON.stringify(answers) : '').all();
  return json({ result: await result() });
}

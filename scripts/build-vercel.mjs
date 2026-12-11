import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const output = '.vercel/output';
const fn = `${output}/functions/site.func`;
await mkdir(fn, { recursive: true });
await copyFile('dist/server/index.js', `${fn}/worker.mjs`);
await build({
  entryPoints: ['scripts/vercel-server.mjs'],
  outfile: `${fn}/index.mjs`,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  external: ['./worker.mjs'],
});
await writeFile(`${fn}/.vc-config.json`, JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs' }));
await writeFile(`${output}/config.json`, JSON.stringify({ version: 3, routes: [{ src: '/.*', dest: '/site' }] }));

import { copyFile, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { extname } from 'node:path';
import { build } from 'esbuild';

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function contentType(file) {
  const type = contentTypes[extname(file)];
  if (!type) throw new Error(`Add the content type for the asset ${file}`);
  return type;
}

async function entry(path, requiresSignIn = false) {
  const bytes = await readFile(`.client.local/${path}`);
  return { type: contentType(path), base64: bytes.toString('base64'), requiresSignIn };
}

// Only the initial public entry and its static dependencies are public.
const manifest = JSON.parse(await readFile('.client.local/.vite/manifest.json', 'utf8'));
const publicFiles = new Set();
function addPublicChunk(key) {
  const chunk = manifest[key];
  if (publicFiles.has(chunk.file)) return;
  for (const file of [chunk.file, ...(chunk.css ?? []), ...(chunk.assets ?? [])]) publicFiles.add(file);
  for (const dependency of chunk.imports ?? []) addPublicChunk(dependency);
}
addPublicChunk('index.html');

const files = { '/': await entry('index.html') };
for (const asset of await readdir('.client.local/assets')) {
  const path = `assets/${asset}`;
  files[`/${path}`] = await entry(path, !publicFiles.has(path));
}
await rm('dist', { recursive: true, force: true });
await build({
  entryPoints: ['worker/index.ts'],
  outfile: 'dist/server/index.js',
  format: 'esm',
  platform: 'browser',
  bundle: true,
  minify: true,
  target: 'es2022',
  banner: { js: `const siteFiles = ${JSON.stringify(files)};` },
});
await mkdir('dist/.openai', { recursive: true });
await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');

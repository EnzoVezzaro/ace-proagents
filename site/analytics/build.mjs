import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { build } from 'esbuild';
import { publicPages } from './config.mjs';

const out = 'dist';
await rm(out, { recursive: true, force: true });
await mkdir(out);
// The output stays static. Exclude tooling and configuration from the site.
const excluded = new Set([out, 'analytics', 'node_modules', 'package.json', 'package-lock.json', 'vercel.json']);
for (const name of await readdir('.')) {
  if (name.startsWith('.') || name.endsWith('.md') || excluded.has(name)) continue;
  await cp(name, resolve(out, name), { recursive: true });
}
const token = process.env.POSTHOG_PROJECT_TOKEN || '';
if (process.env.VERCEL_ENV === 'production' && /^phc_[A-Za-z0-9]+$/.test(token)) {
  await build({
    entryPoints: ['analytics/client.mjs'],
    define: { __POSTHOG_PROJECT_TOKEN__: JSON.stringify(token) },
    bundle: true,
    minify: true,
    format: 'esm',
    outfile: resolve(out, 'site-analytics.js'),
  });
  await cp('analytics/choice.css', resolve(out, 'site-analytics.css'));
  for (const page of publicPages) {
    const target = resolve(out, page);
    const from = (asset) => relative(dirname(target), resolve(out, asset));
    const html = await readFile(target, 'utf8');
    if (!html.includes('</head>') || !html.includes('data-site-analytics')) {
      throw new Error(`Missing analytics choice markup: ${page}`);
    }
    await writeFile(target, html.replace('</head>', `  <link rel="stylesheet" href="${from('site-analytics.css')}">\n  <script type="module" src="${from('site-analytics.js')}"></script>\n</head>`));
  }
} else if (process.env.VERCEL_ENV === 'production') {
  console.warn('POSTHOG_PROJECT_TOKEN is missing or invalid; the website was built without analytics.');
}

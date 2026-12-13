// Node entry: loads .env, serves the API and (when built) the web app on PORT or 8080.
import { existsSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { app } from './app.js';
import { DEFAULT_MODEL, hasKey } from './agent.js';

try {
  process.loadEnvFile();
} catch {
  /* no .env file: demo mode unless the key is in the environment */
}

// A key left as its .env.example placeholder counts as not set, so a copied example file still starts in demo mode.
for (const name of ['ANTHROPIC_API_KEY', 'ELEVENLABS_API_KEY', 'OPENROUTER_API_KEY', 'GEMINI_API_KEY']) {
  if (/^(your[-_ ]|<|changeme|placeholder)/i.test(process.env[name]?.trim() ?? '')) delete process.env[name];
}

const root = new Hono();
root.route('/', app);

// `npm run stage` builds the stage web app into its own folder, so a live build in web/dist is never replaced by it.
const stage = process.argv.includes('--stage');
// Stage runs keep the last real poster picture per item on disk (server/image.ts).
if (stage) process.env.SAATHI_STAGE = '1';
const dist = process.env.SAATHI_DIST || (stage ? './web/dist-stage' : './web/dist');
if (existsSync(`${dist}/index.html`)) {
  root.use('/*', serveStatic({ root: dist }));
  root.get('*', serveStatic({ path: `${dist}/index.html` }));
}

const port = Number(process.env.PORT) || 8080;
serve({ fetch: root.fetch, port }, (info) => {
  const brain = hasKey() ? `claude (${process.env.SAATHI_MODEL?.trim() || DEFAULT_MODEL})` : 'demo (no key)';
  console.log(`Boni is listening on http://localhost:${info.port}  brain: ${brain}`);
});

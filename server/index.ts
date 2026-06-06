import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT ?? 8787);

const app = createApp();

if (existsSync(DIST)) {
  app.use('/*', serveStatic({ root: DIST }));
  app.get('*', (c) => {
    const indexPath = join(DIST, 'index.html');
    if (existsSync(indexPath)) {
      return c.html(readFileSync(indexPath, 'utf-8'));
    }
    return c.notFound();
  });
}

console.log(`Server listening on http://localhost:${PORT}`);
serve({ fetch: app.fetch, port: PORT });

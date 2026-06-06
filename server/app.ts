import { Hono } from 'hono';
import { cors } from 'hono/cors';
import {
  ArchiveChallengeError,
  fetchSnapshotHtml,
  fetchTimemap,
  resolveArchiveInput,
} from './archive.js';
import { extractContent } from './extract.js';
import { log, logError, logWarn } from './log.js';
import { getSessionStatus } from './session.js';

export function createApp(contentCache = new Map<string, ReturnType<typeof extractContent>>()) {
  const app = new Hono();

  app.use('/api/*', cors());

  function getCookies(c: { req: { header: (name: string) => string | undefined } }): string | undefined {
    return c.req.header('X-Archive-Cookies');
  }

  app.get('/api/health', (c) => c.json({ ok: true }));

  app.get('/api/session', (c) => c.json(getSessionStatus()));

  app.get('/api/resolve', async (c) => {
    const input = c.req.query('url');
    if (!input) return c.json({ error: 'url is required' }, 400);

    try {
      const originalUrl = await resolveArchiveInput(input, getCookies(c));
      return c.json({ originalUrl });
    } catch (err) {
      if (err instanceof ArchiveChallengeError) {
        return c.json(
          { error: 'challenge_required', kind: err.kind, message: err.message },
          403,
        );
      }
      return c.json(
        { error: err instanceof Error ? err.message : 'Failed to resolve URL' },
        500,
      );
    }
  });

  app.get('/api/timemap', async (c) => {
    const input = c.req.query('url');
    if (!input) return c.json({ error: 'url is required' }, 400);

    const cookies = getCookies(c);
    log('GET /api/timemap', { input, hasCookies: Boolean(cookies) });

    try {
      let originalUrl = input;
      try {
        const parsed = new URL(input);
        const path = decodeURIComponent(parsed.pathname.slice(1));
        const isArchive = /archive\.(is|today|ph|li|vn|md|fo)/.test(parsed.hostname);
        if (isArchive && !path.startsWith('http')) {
          originalUrl = await resolveArchiveInput(input, cookies);
        } else if (isArchive && path.startsWith('http')) {
          originalUrl = path;
        }
      } catch {
        originalUrl = input.startsWith('http') ? input : `https://${input}`;
      }

      const result = await fetchTimemap(originalUrl, cookies);
      log('GET /api/timemap ok', { snapshotCount: result.mementos.length });
      return c.json(result);
    } catch (err) {
      if (err instanceof ArchiveChallengeError) {
        logWarn('GET /api/timemap challenge', err.kind, err.message);
        return c.json(
          { error: 'challenge_required', kind: err.kind, message: err.message },
          403,
        );
      }
      logError('GET /api/timemap error', err);
      return c.json(
        { error: err instanceof Error ? err.message : 'Failed to fetch timemap' },
        500,
      );
    }
  });

  app.get('/api/content', async (c) => {
    const snapshotUrl = c.req.query('url');
    if (!snapshotUrl) return c.json({ error: 'url is required' }, 400);

    const cookies = getCookies(c);
    log('GET /api/content', { snapshotUrl, hasCookies: Boolean(cookies) });

    try {
      const cached = contentCache.get(snapshotUrl);
      if (cached) return c.json(cached);

      const html = await fetchSnapshotHtml(snapshotUrl, cookies);
      let content: ReturnType<typeof extractContent>;
      try {
        content = extractContent(html, snapshotUrl);
      } catch (err) {
        if (err instanceof Error && err.message === 'CAPTCHA_PAGE') {
          throw new ArchiveChallengeError(
            'archive.is requires verification to view this snapshot',
            'captcha',
          );
        }
        throw err;
      }
      contentCache.set(snapshotUrl, content);
      log('GET /api/content ok', {
        title: content.title,
        paragraphs: content.paragraphs.length,
      });
      return c.json(content);
    } catch (err) {
      if (err instanceof ArchiveChallengeError) {
        logWarn('GET /api/content challenge', err.kind, err.message);
        return c.json(
          { error: 'challenge_required', kind: err.kind, message: err.message },
          403,
        );
      }
      logError('GET /api/content error', err);
      return c.json(
        { error: err instanceof Error ? err.message : 'Failed to fetch content' },
        500,
      );
    }
  });

  return app;
}

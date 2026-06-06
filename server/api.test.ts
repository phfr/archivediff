import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { createApp } from './app.js';
import {
  EXAMPLE_ARCHIVE_URL,
  EXAMPLE_ORIGINAL_URL,
} from './test-constants.js';

const mockMementos = [
  {
    url: 'http://archive.md/20260604182902/https://bricksandminifigs.com/blog/blog/2026/06/04/bricks-and-minifigs-salem-joshua-johnson-brandon-best-resignation/',
    date: '2026-06-04T18:29:02.000Z',
  },
  {
    url: 'http://archive.md/20260604234322/https://bricksandminifigs.com/blog/blog/2026/06/04/bricks-and-minifigs-salem-joshua-johnson-brandon-best-resignation/',
    date: '2026-06-04T23:43:22.000Z',
  },
  {
    url: 'http://archive.md/20260605072734/https://bricksandminifigs.com/blog/blog/2026/06/04/bricks-and-minifigs-salem-joshua-johnson-brandon-best-resignation/',
    date: '2026-06-05T07:27:34.000Z',
  },
];

vi.mock('./archive.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./archive.js')>();
  return {
    ...actual,
    fetchTimemap: vi.fn(),
    fetchSnapshotHtml: vi.fn(),
    resolveArchiveInput: vi.fn(),
  };
});

import * as archive from './archive.js';

describe('API routes', () => {
  beforeEach(() => {
    vi.mocked(archive.fetchTimemap).mockResolvedValue({
      originalUrl: EXAMPLE_ORIGINAL_URL,
      mementos: mockMementos,
    });
    vi.mocked(archive.resolveArchiveInput).mockResolvedValue(EXAMPLE_ORIGINAL_URL);
    vi.mocked(archive.fetchSnapshotHtml).mockResolvedValue(`
      <html>
        <head><title>Test Article</title></head>
        <body>
          <article>
            <h1>Test Article</h1>
            <p>First paragraph from snapshot one with enough text to pass readability thresholds for article extraction in our unit tests.</p>
            <p>Second paragraph with original content that also has sufficient length to be included in the extracted output.</p>
          </article>
        </body>
      </html>
    `);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/health returns ok', async () => {
    const app = createApp();
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it('GET /api/timemap returns 3 snapshots for example archive URL', async () => {
    const app = createApp();
    const res = await app.request(
      `/api/timemap?url=${encodeURIComponent(EXAMPLE_ARCHIVE_URL)}`,
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.originalUrl).toBe(EXAMPLE_ORIGINAL_URL);
    expect(data.mementos).toHaveLength(3);
    expect(archive.fetchTimemap).toHaveBeenCalledWith(EXAMPLE_ORIGINAL_URL, undefined);
  });

  it('GET /api/timemap forwards cookies header', async () => {
    const app = createApp();
    await app.request(`/api/timemap?url=${encodeURIComponent(EXAMPLE_ORIGINAL_URL)}`, {
      headers: { 'X-Archive-Cookies': 'session=abc123' },
    });

    expect(archive.fetchTimemap).toHaveBeenCalledWith(EXAMPLE_ORIGINAL_URL, 'session=abc123');
  });

  it('GET /api/content extracts paragraphs from snapshot HTML', async () => {
    const app = createApp();
    const snapshotUrl = mockMementos[0].url;
    const res = await app.request(`/api/content?url=${encodeURIComponent(snapshotUrl)}`);

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.title).toBe('Test Article');
    expect(data.paragraphs.length).toBeGreaterThan(0);
    expect(data.paragraphs.some((p: string) => p.includes('First paragraph'))).toBe(true);
  });

  it('GET /api/content returns challenge error for captcha HTML', async () => {
    vi.mocked(archive.fetchSnapshotHtml).mockResolvedValue(
      '<html><body><h1>One more step</h1></body></html>',
    );

    const app = createApp();
    const res = await app.request(
      `/api/content?url=${encodeURIComponent(mockMementos[0].url)}`,
    );

    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toBe('challenge_required');
  });
});

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  ArchiveChallengeError,
  extractOriginalFromMementoUrl,
  fetchTimemap,
  parseTimemap,
  resolveArchiveInput,
} from './archive.js';
import { EXAMPLE_ARCHIVE_URL, EXAMPLE_ORIGINAL_URL } from './test-constants.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const TIMEMAP_FIXTURE = readFileSync(
  join(__dirname, 'fixtures/bricksandminifigs-timemap.txt'),
  'utf-8',
);

describe('parseTimemap', () => {
  it('parses 3 mementos from the bricksandminifigs example timemap', () => {
    const mementos = parseTimemap(TIMEMAP_FIXTURE);

    expect(mementos).toHaveLength(3);
    expect(mementos[0].url).toContain('20260604182902');
    expect(mementos[1].url).toContain('20260604234322');
    expect(mementos[2].url).toContain('20260605072734');
    expect(mementos[0].date).toBe('2026-06-04T18:29:02.000Z');
    expect(mementos[2].date).toBe('2026-06-05T07:27:34.000Z');
  });

  it('sorts mementos oldest to newest', () => {
    const mementos = parseTimemap(TIMEMAP_FIXTURE);
    for (let i = 1; i < mementos.length; i++) {
      expect(new Date(mementos[i].date).getTime()).toBeGreaterThan(
        new Date(mementos[i - 1].date).getTime(),
      );
    }
  });

  it('returns empty array for invalid timemap', () => {
    expect(parseTimemap('not a timemap')).toEqual([]);
  });
});

describe('extractOriginalFromMementoUrl', () => {
  it('extracts original URL from memento link', () => {
    const memento =
      'http://archive.md/20260604182902/https://bricksandminifigs.com/blog/blog/2026/06/04/bricks-and-minifigs-salem-joshua-johnson-brandon-best-resignation/';
    expect(extractOriginalFromMementoUrl(memento)).toBe(EXAMPLE_ORIGINAL_URL);
  });
});

describe('fetchTimemap (mocked fetch)', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).includes('/timemap/')) {
          return new Response(TIMEMAP_FIXTURE, { status: 200 });
        }
        return new Response('not found', { status: 404 });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches and parses timemap for the example original URL', async () => {
    const result = await fetchTimemap(EXAMPLE_ORIGINAL_URL);

    expect(result.originalUrl).toBe(EXAMPLE_ORIGINAL_URL);
    expect(result.mementos).toHaveLength(3);
    expect(result.mementos.every((m) => m.url.includes('bricksandminifigs.com'))).toBe(true);
  });

  it('throws ArchiveChallengeError on captcha response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html>One more step</html>', { status: 200 })),
    );

    await expect(fetchTimemap(EXAMPLE_ORIGINAL_URL)).rejects.toBeInstanceOf(
      ArchiveChallengeError,
    );
  });
});

describe('resolveArchiveInput (mocked fetch)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('extracts embedded original URL from archive.is wrapper URL', async () => {
    const result = await resolveArchiveInput(EXAMPLE_ARCHIVE_URL);
    expect(result).toBe(EXAMPLE_ORIGINAL_URL);
  });
});

describe('fetchTimemap (live integration)', () => {
  it('fetches 3 snapshots from archive.is for the example URL', async () => {
    const result = await fetchTimemap(EXAMPLE_ORIGINAL_URL);
    expect(result.mementos.length).toBeGreaterThanOrEqual(3);
    expect(result.originalUrl).toBe(EXAMPLE_ORIGINAL_URL);
  }, 30_000);
});

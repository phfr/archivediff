import { describe, expect, it } from 'vitest';
import { parseInputUrl } from './parseUrl';

const EXAMPLE_ARCHIVE_URL =
  'https://archive.is/https://bricksandminifigs.com/blog/blog/2026/06/04/bricks-and-minifigs-salem-joshua-johnson-brandon-best-resignation/';

const EXAMPLE_ORIGINAL_URL =
  'https://bricksandminifigs.com/blog/blog/2026/06/04/bricks-and-minifigs-salem-joshua-johnson-brandon-best-resignation/';

describe('parseInputUrl', () => {
  it('extracts original URL from archive.is wrapper', () => {
    const parsed = parseInputUrl(EXAMPLE_ARCHIVE_URL);
    expect(parsed.originalUrl).toBe(EXAMPLE_ORIGINAL_URL);
    expect(parsed.needsResolve).toBe(false);
  });

  it('accepts bare original URLs', () => {
    const parsed = parseInputUrl(EXAMPLE_ORIGINAL_URL);
    expect(parsed.originalUrl).toBe(EXAMPLE_ORIGINAL_URL);
    expect(parsed.needsResolve).toBe(false);
  });
});

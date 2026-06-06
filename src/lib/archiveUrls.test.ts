import { describe, expect, it } from 'vitest';
import { getArchiveBrowserUrl, getSnapshotBrowserUrl } from './archiveUrls';
import { EXAMPLE_ORIGINAL_URL } from '../../server/test-constants';

describe('archiveUrls', () => {
  it('builds human-facing archive.is page URL (not timemap API)', () => {
    expect(getArchiveBrowserUrl(EXAMPLE_ORIGINAL_URL)).toBe(
      `https://archive.is/${EXAMPLE_ORIGINAL_URL}`,
    );
    expect(getArchiveBrowserUrl(EXAMPLE_ORIGINAL_URL)).not.toContain('/timemap/');
  });

  it('normalizes snapshot URLs to https for browser', () => {
    const http =
      'http://archive.md/20260604182902/https://bricksandminifigs.com/blog/blog/2026/06/04/bricks-and-minifigs-salem-joshua-johnson-brandon-best-resignation/';
    expect(getSnapshotBrowserUrl(http)).toMatch(/^https:\/\//);
  });
});

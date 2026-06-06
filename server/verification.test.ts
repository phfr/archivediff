import { describe, expect, it } from 'vitest';
import { isChallengeHtml, isVerifiedArchivePage } from './verification.js';

describe('verification', () => {
  it('detects Cloudflare challenge pages', () => {
    expect(isChallengeHtml('<html>Just a moment...</html>')).toBe(true);
    expect(isChallengeHtml('<div class="cf-turnstile"></div>')).toBe(true);
    expect(isChallengeHtml('one more step before continuing')).toBe(true);
  });

  it('does not treat large challenge HTML as verified', () => {
    const fatChallenge = `<html>${'x'.repeat(12_000)} archive.is cf-turnstile</html>`;
    expect(isChallengeHtml(fatChallenge)).toBe(true);
    expect(isVerifiedArchivePage(fatChallenge)).toBe(false);
  });

  it('detects timemap and snapshot pages', () => {
    expect(
      isVerifiedArchivePage('<link rel="first memento" href="http://archive.md/123/https://example.com">'),
    ).toBe(true);
    expect(
      isVerifiedArchivePage('<div id="HEADER"></div><div id="BODY">' + 'a'.repeat(500) + '</div>'),
    ).toBe(true);
  });

  it('rejects generic archive mentions without real content', () => {
    expect(isVerifiedArchivePage(`<html>${'x'.repeat(9000)} archive.is archive.md</html>`)).toBe(
      false,
    );
  });
});

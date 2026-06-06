/** Shared archive.is / Cloudflare challenge and success detection. */

const CHALLENGE_RE =
  /captcha|submitid|checking your browser|cf-browser-verification|please wait while|one more step|just a moment|cf-turnstile|challenge-platform|cdn-cgi\/challenge|turnstile|hcaptcha|recaptcha|cloudflare-challenge|__cf_chl_opt/i;

export function isChallengeHtml(html: string): boolean {
  return CHALLENGE_RE.test(html);
}

/** True when HTML looks like a real archive page, not a challenge interstitial. */
export function isVerifiedArchivePage(html: string): boolean {
  if (isChallengeHtml(html)) return false;

  if (/rel=["'](?:first |last )?memento["']/i.test(html)) return true;
  if (/rel=["']original["']/i.test(html) && /rel=["']timegate["']/i.test(html)) return true;
  if (/id=["']HEADER["']/i.test(html) && /id=["'](?:BODY|CONTENT)["']/i.test(html)) return true;
  if (/Saved from .+ on/i.test(html) && html.length > 20_000) return true;

  return false;
}

export const ARCHIVE_COOKIE_DOMAINS = [
  'archive.is',
  'archive.today',
  'archive.md',
  'archive.ph',
  'archive.li',
  'archive.vn',
  'archive.fo',
];

export function hasArchiveSessionCookies(
  cookies: { name: string; domain: string }[],
): boolean {
  const archiveCookies = cookies.filter((c) =>
    ARCHIVE_COOKIE_DOMAINS.some((d) => c.domain.includes(d)),
  );
  return archiveCookies.some(
    (c) => c.name === 'cf_clearance' || c.name === 'qki' || c.name.startsWith('HstC'),
  );
}

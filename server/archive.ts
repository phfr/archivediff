import { log, logError, logWarn } from './log.js';
import { playwrightFetchHtml } from './playwright-fetch.js';
import { hasPlaywrightSession, loadSessionCookies } from './session.js';

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const ARCHIVE_DOMAINS = [
  'https://archive.today',
  'https://archive.is',
  'https://archive.ph',
  'https://archive.li',
  'https://archive.vn',
  'https://archive.md',
  'https://archive.fo',
];

export type ChallengeKind = 'captcha' | 'rate_limit' | 'blocked';

export class ArchiveChallengeError extends Error {
  kind: ChallengeKind;

  constructor(message: string, kind: ChallengeKind) {
    super(message);
    this.name = 'ArchiveChallengeError';
    this.kind = kind;
  }
}

export interface Memento {
  url: string;
  date: string;
}

export interface FetchOptions {
  cookies?: string;
  redirect?: RequestRedirect;
}

function getEnvCookies(): string | undefined {
  return process.env.ARCHIVE_IS_COOKIES;
}

export function resolveCookies(headerCookies?: string): string | undefined {
  return headerCookies?.trim() || loadSessionCookies() || getEnvCookies();
}

function isChallengeResponse(status: number, body: string): ChallengeKind | null {
  if (status === 429) return 'rate_limit';
  if (status === 403) return 'blocked';
  if (
    /captcha|submitid|checking your browser|cf-browser-verification|please wait while|one more step/i.test(
      body,
    )
  ) {
    return 'captcha';
  }
  return null;
}

export async function archiveFetch(
  url: string,
  cookies?: string,
  options: FetchOptions = {},
): Promise<Response> {
  const headers: Record<string, string> = {
    'User-Agent': USER_AGENT,
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
  };
  const cookieStr = resolveCookies(cookies);
  if (cookieStr) headers.Cookie = cookieStr;

  return fetch(url, {
    headers,
    redirect: options.redirect ?? 'follow',
  });
}

async function readAndCheck(response: Response, context: string): Promise<string> {
  const body = await response.text();
  const challenge = isChallengeResponse(response.status, body);
  if (challenge) {
    logWarn('Challenge detected', context, { status: response.status, kind: challenge });
    throw new ArchiveChallengeError(
      `archive.is requires verification (${challenge})`,
      challenge,
    );
  }
  if (!response.ok) {
    logError('Fetch failed', context, { status: response.status });
    throw new Error(`archive.is returned ${response.status}`);
  }
  log('Fetch ok', context, { status: response.status, bytes: body.length });
  return body;
}

export function parseTimemap(raw: string): Memento[] {
  const mementos: Memento[] = [];
  const lines = raw.split(/,\r?\n/);

  if (!raw.includes('rel="original"') && !raw.includes('memento')) {
    return mementos;
  }

  for (const line of lines) {
    const trimmed = line.trim();
    if (!/rel="[^"]*\bmemento\b/.test(trimmed)) continue;

    const urlMatch = trimmed.match(/<(https?:\/\/[^>]+)>/);
    const dateMatch = trimmed.match(/datetime="([^"]+)"/);
    if (!urlMatch || !dateMatch) continue;

    mementos.push({
      url: urlMatch[1],
      date: new Date(dateMatch[1]).toISOString(),
    });
  }

  return mementos.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
}

export async function fetchTimemap(
  originalUrl: string,
  cookies?: string,
): Promise<{ originalUrl: string; mementos: Memento[] }> {
  const encoded = originalUrl.startsWith('http')
    ? originalUrl
    : `https://${originalUrl}`;

  let lastError: Error | null = null;
  for (const domain of ARCHIVE_DOMAINS) {
    try {
      log('Fetching timemap', { domain, url: encoded });
      const response = await archiveFetch(`${domain}/timemap/${encoded}`, cookies);
      const body = await readAndCheck(response, `timemap ${domain}`);
      const mementos = parseTimemap(body);
      log('Timemap parsed', { domain, mementoCount: mementos.length });
      return { originalUrl: encoded, mementos };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (err instanceof ArchiveChallengeError) throw err;
    }
  }

  throw lastError ?? new Error('Failed to fetch timemap from archive.is');
}

const MEMENTO_RE =
  /^https?:\/\/archive\.(is|today|ph|li|vn|md|fo)\/(\d{14})\/(https?:\/\/.+)$/;

export function extractOriginalFromMementoUrl(mementoUrl: string): string | null {
  const match = mementoUrl.match(MEMENTO_RE);
  return match?.[3] ?? null;
}

export async function resolveArchiveInput(
  inputUrl: string,
  cookies?: string,
): Promise<string> {
  let url: URL;
  try {
    url = new URL(inputUrl.trim());
  } catch {
    throw new Error('Invalid URL');
  }

  const path = decodeURIComponent(url.pathname.slice(1));
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  const response = await archiveFetch(url.href, cookies, { redirect: 'manual' });
  const location = response.headers.get('location');
  if (location) {
    const original = extractOriginalFromMementoUrl(location);
    if (original) return original;
    if (location.startsWith('http')) {
      return resolveArchiveInput(location, cookies);
    }
  }

  if (response.status >= 300 && response.status < 400) {
    throw new ArchiveChallengeError(
      'archive.is requires verification before resolving this link',
      'captcha',
    );
  }

  const body = await readAndCheck(response, `resolve ${inputUrl}`);
  const mementoMatch = body.match(
    /https?:\/\/archive\.(?:is|today|ph|li|vn|md|fo)\/\d{14}\/(https?:\/\/[^"'<>\s]+)/,
  );
  if (mementoMatch) {
    return mementoMatch[1];
  }

  throw new Error('Could not resolve original URL from archive.is link');
}

export async function fetchSnapshotHtml(
  snapshotUrl: string,
  cookies?: string,
): Promise<string> {
  const sessionCookies = loadSessionCookies();
  const cookieStr = cookies?.trim() || sessionCookies;
  const fetchUrl = snapshotUrl.replace(/^http:\/\//, 'https://');

  if (cookieStr) {
    try {
      log('Fetching snapshot with saved session cookies', { url: fetchUrl });
      const response = await archiveFetch(fetchUrl, cookieStr);
      return readAndCheck(response, `snapshot ${fetchUrl}`);
    } catch (err) {
      if (err instanceof ArchiveChallengeError) {
        logWarn('Cookie fetch hit challenge, trying Playwright', err.kind);
      } else {
        throw err;
      }
    }
  }

  if (hasPlaywrightSession()) {
    log('Trying Playwright for snapshot fetch');
    return playwrightFetchHtml(fetchUrl);
  }

  try {
    const response = await archiveFetch(fetchUrl, cookies);
    return readAndCheck(response, `snapshot ${fetchUrl}`);
  } catch (err) {
    if (err instanceof ArchiveChallengeError) {
      throw new ArchiveChallengeError(`${err.message}. Run: npm run auth`, err.kind);
    }
    throw err;
  }
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

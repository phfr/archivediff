import type { Browser, BrowserContext } from 'playwright';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { statSync } from 'node:fs';
import { ArchiveChallengeError } from './archive.js';
import { log, logWarn } from './log.js';
import {
  BROWSER_PROFILE_PATH,
  getSessionMeta,
  hasPlaywrightSession,
  STORAGE_STATE_PATH,
} from './session.js';

const CHALLENGE_RE =
  /one more step|checking your browser|cf-browser-verification|please wait while/i;

const LAUNCH_ARGS = [
  '--disable-blink-features=AutomationControlled',
  '--no-first-run',
  '--no-default-browser-check',
];

let browser: Browser | null = null;
let context: BrowserContext | null = null;
let contextLoadedAt = 0;

function isChallengeHtml(html: string): boolean {
  if (html.length < 5000 && CHALLENGE_RE.test(html)) return true;
  if (/^[\s\S]{0,15000}one more step[\s\S]{0,5000}$/i.test(html)) return true;
  return false;
}

function sessionUpdatedSinceLoad(): boolean {
  const meta = getSessionMeta();
  if (!meta?.savedAt) return false;
  return new Date(meta.savedAt).getTime() > contextLoadedAt;
}

export async function resetPlaywrightContext(): Promise<void> {
  if (context) {
    await context.close().catch(() => undefined);
  }
  if (browser) {
    await browser.close().catch(() => undefined);
  }
  context = null;
  browser = null;
  contextLoadedAt = 0;
  log('Playwright context reset');
}

async function getContext(): Promise<BrowserContext> {
  if (!hasPlaywrightSession() && !existsSync(BROWSER_PROFILE_PATH)) {
    throw new ArchiveChallengeError('No Playwright session — run: npm run auth', 'captcha');
  }

  if (context && sessionUpdatedSinceLoad()) {
    log('Session file updated since last load — reloading Playwright context');
    await resetPlaywrightContext();
  }

  if (!context) {
    if (existsSync(BROWSER_PROFILE_PATH)) {
      log('Starting Playwright with persistent browser profile');
      context = await chromium.launchPersistentContext(BROWSER_PROFILE_PATH, {
        headless: true,
        args: LAUNCH_ARGS,
        viewport: { width: 1280, height: 800 },
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      });
      browser = null;
    } else {
      log('Starting Playwright with storage state (no profile dir)');
      browser = await chromium.launch({ headless: true, args: LAUNCH_ARGS });
      context = await browser.newContext({
        storageState: STORAGE_STATE_PATH,
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      });
    }
    contextLoadedAt = existsSync(STORAGE_STATE_PATH)
      ? statSync(STORAGE_STATE_PATH).mtimeMs
      : Date.now();
  }

  return context;
}

export async function playwrightFetchHtml(url: string): Promise<string> {
  const ctx = await getContext();
  const page = await ctx.newPage();

  try {
    const fetchUrl = url.replace(/^http:\/\//, 'https://');
    log('Playwright fetch', fetchUrl);
    await page.goto(fetchUrl, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    await page.waitForTimeout(2000);
    const html = await page.content();

    if (isChallengeHtml(html)) {
      logWarn('Playwright fetch blocked by challenge page', { url: fetchUrl, bytes: html.length });
      throw new ArchiveChallengeError(
        'archive.is blocked automated fetch — restart dev server after npm run auth, or run auth again',
        'captcha',
      );
    }

    log('Playwright fetch ok', { url: fetchUrl, bytes: html.length });
    return html;
  } finally {
    await page.close();
  }
}

export async function closePlaywright(): Promise<void> {
  await resetPlaywrightContext();
}

export async function waitForVerifiedPage(
  page: import('playwright').Page,
  timeoutMs = 600_000,
): Promise<void> {
  const start = Date.now();
  log('Waiting for manual verification in browser…');

  while (Date.now() - start < timeoutMs) {
    const html = await page.content();
    const challenged = isChallengeHtml(html);
    const hasContent =
      html.length > 8000 ||
      /rel="memento"|id="HEADER"|archive\.(is|md|today)/i.test(html);

    if (!challenged && hasContent) {
      log('Verification complete — saving session');
      await page.waitForTimeout(2000);
      return;
    }

    await page.waitForTimeout(1500);
  }

  throw new Error(
    'Timed out waiting for verification (10 min). Complete captcha in the browser window.',
  );
}

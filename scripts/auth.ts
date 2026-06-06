import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { EXAMPLE_ARCHIVE_URL } from '../server/test-constants.js';
import { waitForVerifiedPage } from '../server/playwright-fetch.js';
import { BROWSER_PROFILE_PATH, saveSession } from '../server/session.js';
import {
  ARCHIVE_COOKIE_DOMAINS,
  hasArchiveSessionCookies,
  isChallengeHtml,
} from '../server/verification.js';

function waitForEnterPrompt(): Promise<void> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question('\nPress Enter here once you see the archive page (or captcha is done): ', () => {
      rl.close();
      resolve();
    });
  });
}

async function waitForUserVerification(page: import('playwright').Page): Promise<void> {
  console.log('\n>>> Complete captcha / verification in the browser window.');
  console.log('>>> The session saves when the archive page loads,');
  console.log('>>> or press Enter in this terminal when you are done.\n');

  let settled = false;

  await new Promise<void>((resolve, reject) => {
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    waitForVerifiedPage(page).then(finish).catch(reject);
    waitForEnterPrompt().then(finish);
  });
}

async function main(): Promise<void> {
  const verificationUrl = process.argv[2] ?? EXAMPLE_ARCHIVE_URL;

  console.log('\n[ArchiveDiff auth]');
  console.log('1. A Chrome window will open');
  console.log('2. Complete the captcha / verification if shown');
  console.log('3. Wait until you see the archive page (snapshot list or article)');
  console.log('4. Session saves automatically (or press Enter in this terminal)\n');
  console.log('URL:', verificationUrl, '\n');

  await mkdir(BROWSER_PROFILE_PATH, { recursive: true });

  const context = await chromium.launchPersistentContext(BROWSER_PROFILE_PATH, {
    headless: false,
    viewport: { width: 1280, height: 800 },
    args: ['--disable-blink-features=AutomationControlled'],
  });

  const page = context.pages()[0] ?? (await context.newPage());

  try {
    await page.goto(verificationUrl, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    await waitForUserVerification(page);

    const html = await page.content();
    if (isChallengeHtml(html)) {
      console.warn(
        '\nWarning: the page may still show a challenge. Saving cookies anyway — run auth again if fetches fail.\n',
      );
    }

    const storageState = await context.storageState();
    const cookies = await context.cookies();
    const archiveCookies = cookies.filter((c) =>
      ARCHIVE_COOKIE_DOMAINS.some((d) => c.domain.includes(d)),
    );
    const cookieHeader = archiveCookies.map((c) => `${c.name}=${c.value}`).join('; ');
    const cookieNames = archiveCookies.map((c) => c.name);

    if (!hasArchiveSessionCookies(cookies)) {
      console.warn(
        'Warning: no archive session cookies captured (cf_clearance, qki, etc.). Try again after completing verification.\n',
      );
    }

    await saveSession({
      storageState,
      cookieHeader,
      verificationUrl,
      cookieNames,
    });

    console.log('\n[ArchiveDiff auth] Session saved to .archivediff/');
    console.log('Cookies:', cookieNames.join(', ') || '(none captured)');
    console.log('\nRestart the dev server (Ctrl+C then npm run dev), then Load snapshots.');
    console.log('You can close the browser window now.\n');
  } finally {
    await context.close();
  }
}

main().catch((err) => {
  console.error('[ArchiveDiff auth] Failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});

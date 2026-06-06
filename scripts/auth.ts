import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { EXAMPLE_ARCHIVE_URL } from '../server/test-constants.js';
import { BROWSER_PROFILE_PATH, saveSession } from '../server/session.js';
import { waitForVerifiedPage } from '../server/playwright-fetch.js';

const ARCHIVE_COOKIE_DOMAINS = [
  'archive.is',
  'archive.today',
  'archive.md',
  'archive.ph',
  'archive.li',
  'archive.vn',
  'archive.fo',
];

async function main(): Promise<void> {
  const verificationUrl = process.argv[2] ?? EXAMPLE_ARCHIVE_URL;

  console.log('\n[ArchiveDiff auth]');
  console.log('1. A Chrome window will open');
  console.log('2. Complete the captcha / verification if shown');
  console.log('3. Wait until you see the archive page (snapshot list or article)');
  console.log('4. Session saves automatically\n');
  console.log('URL:', verificationUrl, '\n');

  await mkdir(BROWSER_PROFILE_PATH, { recursive: true });

  const context = await chromium.launchPersistentContext(BROWSER_PROFILE_PATH, {
    headless: false,
    viewport: { width: 1280, height: 800 },
    args: ['--disable-blink-features=AutomationControlled'],
  });

  const page = context.pages()[0] ?? (await context.newPage());

  await page.goto(verificationUrl, { waitUntil: 'domcontentloaded', timeout: 90_000 });

  try {
    await waitForVerifiedPage(page);

    const storageState = await context.storageState();
    const cookies = await context.cookies();
    const archiveCookies = cookies.filter((c) =>
      ARCHIVE_COOKIE_DOMAINS.some((d) => c.domain.includes(d)),
    );
    const cookieHeader = archiveCookies.map((c) => `${c.name}=${c.value}`).join('; ');
    const cookieNames = archiveCookies.map((c) => c.name);

    await saveSession({
      storageState,
      cookieHeader,
      verificationUrl,
      cookieNames,
    });

    console.log('\n[ArchiveDiff auth] Session saved to .archivediff/');
    console.log('Cookies:', cookieNames.join(', ') || '(none captured)');
    console.log('\nRestart the dev server (Ctrl+C then npm run dev), then Load snapshots.\n');
  } finally {
    await context.close();
  }
}

main().catch((err) => {
  console.error('[ArchiveDiff auth] Failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});

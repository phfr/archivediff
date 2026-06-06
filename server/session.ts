import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { log } from './log.js';

export const SESSION_DIR = join(process.cwd(), '.archivediff');
export const STORAGE_STATE_PATH = join(SESSION_DIR, 'storage-state.json');
export const COOKIES_PATH = join(SESSION_DIR, 'cookies.txt');
export const SESSION_META_PATH = join(SESSION_DIR, 'session-meta.json');
export const BROWSER_PROFILE_PATH = join(SESSION_DIR, 'browser-profile');

export interface SessionMeta {
  savedAt: string;
  verificationUrl: string;
  cookieNames: string[];
}

export function hasPlaywrightSession(): boolean {
  return existsSync(STORAGE_STATE_PATH) || existsSync(BROWSER_PROFILE_PATH);
}

export function getSessionMeta(): SessionMeta | null {
  if (!existsSync(SESSION_META_PATH)) return null;
  try {
    return JSON.parse(readFileSync(SESSION_META_PATH, 'utf-8')) as SessionMeta;
  } catch {
    return null;
  }
}

export function loadSessionCookies(): string | undefined {
  if (existsSync(COOKIES_PATH)) {
    const cookies = readFileSync(COOKIES_PATH, 'utf-8').trim();
    if (cookies) return cookies;
  }
  return undefined;
}

export function getSessionStatus(): {
  active: boolean;
  playwright: boolean;
  savedAt: string | null;
  cookieNames: string[];
} {
  const meta = getSessionMeta();
  const playwright = hasPlaywrightSession();
  const cookies = loadSessionCookies();
  return {
    active: playwright || Boolean(cookies),
    playwright,
    savedAt: meta?.savedAt ?? (playwright ? statSync(STORAGE_STATE_PATH).mtime.toISOString() : null),
    cookieNames: meta?.cookieNames ?? [],
  };
}

export async function saveSession(data: {
  storageState: object;
  cookieHeader: string;
  verificationUrl: string;
  cookieNames: string[];
}): Promise<void> {
  await mkdir(SESSION_DIR, { recursive: true });
  await writeFile(STORAGE_STATE_PATH, JSON.stringify(data.storageState, null, 2));
  await writeFile(COOKIES_PATH, data.cookieHeader);
  const meta: SessionMeta = {
    savedAt: new Date().toISOString(),
    verificationUrl: data.verificationUrl,
    cookieNames: data.cookieNames,
  };
  await writeFile(SESSION_META_PATH, JSON.stringify(meta, null, 2));
  log('Session saved', meta);
}

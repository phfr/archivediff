import type { ChallengeError, ExtractedContent, TimemapResult } from '../types';
import { log, logError, logWarn } from '../lib/log';
import { parseCookieInput } from '../lib/parseCookies';

const COOKIE_KEY = 'archivediff_cookies';
const COOKIE_TIME_KEY = 'archivediff_cookies_at';

export class ApiError extends Error {
  challenge?: ChallengeError;

  constructor(message: string, challenge?: ChallengeError) {
    super(message);
    this.name = 'ApiError';
    this.challenge = challenge;
  }
}

export function getStoredCookies(): string | null {
  return localStorage.getItem(COOKIE_KEY);
}

export function getCookieSavedAt(): number | null {
  const raw = localStorage.getItem(COOKIE_TIME_KEY);
  return raw ? Number(raw) : null;
}

export function setStoredCookies(raw: string): ParsedCookieResult {
  const parsed = parseCookieInput(raw);
  if (parsed.cookie) {
    localStorage.setItem(COOKIE_KEY, parsed.cookie);
    localStorage.setItem(COOKIE_TIME_KEY, String(Date.now()));
  }
  log('Session saved', {
    cookieLength: parsed.cookie.length,
    names: parsed.names,
    warnings: parsed.warnings,
  });
  return parsed;
}

export interface ParsedCookieResult {
  cookie: string;
  warnings: string[];
  names: string[];
}

export function clearStoredCookies(): void {
  localStorage.removeItem(COOKIE_KEY);
  localStorage.removeItem(COOKIE_TIME_KEY);
}

async function apiFetch<T>(path: string): Promise<T> {
  const headers: Record<string, string> = {};
  const cookies = getStoredCookies();
  if (cookies) headers['X-Archive-Cookies'] = cookies;

  log('API request', path, cookies ? '(with session cookies)' : '(no session cookies)');

  const res = await fetch(path, { headers });
  const data = (await res.json()) as T & Partial<ChallengeError> & { error?: string };

  if (!res.ok) {
    if (data.error === 'challenge_required') {
      logWarn('API challenge', path, data.kind, data.message);
      throw new ApiError(data.message ?? 'Verification required', data as ChallengeError);
    }
    logError('API error', path, res.status, data.error ?? data);
    throw new ApiError(data.error ?? `Request failed (${res.status})`);
  }

  log('API ok', path, res.status);
  return data;
}

export function fetchTimemap(url: string): Promise<TimemapResult> {
  return apiFetch(`/api/timemap?url=${encodeURIComponent(url)}`);
}

export function fetchContent(snapshotUrl: string): Promise<ExtractedContent> {
  return apiFetch(`/api/content?url=${encodeURIComponent(snapshotUrl)}`);
}

export function resolveUrl(url: string): Promise<{ originalUrl: string }> {
  return apiFetch(`/api/resolve?url=${encodeURIComponent(url)}`);
}

export interface SessionStatus {
  active: boolean;
  playwright: boolean;
  savedAt: string | null;
  cookieNames: string[];
}

export function fetchSessionStatus(): Promise<SessionStatus> {
  return apiFetch('/api/session');
}

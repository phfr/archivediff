const ARCHIVE_HOSTS = [
  'archive.is',
  'archive.today',
  'archive.ph',
  'archive.li',
  'archive.vn',
  'archive.md',
  'archive.fo',
];

export interface ParsedUrl {
  inputUrl: string;
  originalUrl: string | null;
  needsResolve: boolean;
}

function isArchiveHost(hostname: string): boolean {
  return ARCHIVE_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
}

export function parseInputUrl(input: string): ParsedUrl {
  const trimmed = input.trim();
  if (!trimmed) {
    return { inputUrl: trimmed, originalUrl: null, needsResolve: false };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    try {
      url = new URL(`https://${trimmed}`);
    } catch {
      return { inputUrl: trimmed, originalUrl: null, needsResolve: false };
    }
  }

  if (!isArchiveHost(url.hostname)) {
    return { inputUrl: url.href, originalUrl: url.href, needsResolve: false };
  }

  const path = decodeURIComponent(url.pathname.slice(1));
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return { inputUrl: url.href, originalUrl: path, needsResolve: false };
  }

  return { inputUrl: url.href, originalUrl: null, needsResolve: true };
}

export function formatSnapshotDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

/** Human-facing archive.is page that lists snapshots (not the timemap API). */
export function getArchiveBrowserUrl(originalUrl: string): string {
  return `https://archive.is/${originalUrl}`;
}

/** Snapshot page — also works for passing captcha and getting cookies. */
export function getSnapshotBrowserUrl(snapshotUrl: string): string {
  return snapshotUrl.replace(/^http:\/\//, 'https://');
}

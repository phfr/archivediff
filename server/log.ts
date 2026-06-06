const PREFIX = '[ArchiveDiff]';

export function log(...args: unknown[]): void {
  console.log(PREFIX, ...args);
}

export function logWarn(...args: unknown[]): void {
  console.warn(PREFIX, ...args);
}

export function logError(...args: unknown[]): void {
  console.error(PREFIX, ...args);
}

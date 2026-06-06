export interface Snapshot {
  url: string;
  date: string;
}

export interface TimemapResult {
  originalUrl: string;
  mementos: Snapshot[];
}

export interface ExtractedContent {
  title: string;
  paragraphs: string[];
  textContent: string;
  excerpt: string;
  fetchedAt: string;
}

export interface ChallengeError {
  error: 'challenge_required';
  kind: 'captcha' | 'rate_limit' | 'blocked';
  message: string;
}

export type DiffGranularity = 'paragraph' | 'word';
export type DiffView = 'split' | 'unified';
/** Smart = per-word highlights in aligned paragraphs; classic = block-level diff viewer. */
export type DiffHighlightMode = 'smart' | 'classic';

export interface ParagraphSummary {
  added: number;
  removed: number;
  modified: number;
}

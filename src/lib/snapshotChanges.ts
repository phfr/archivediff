import type { ExtractedContent, ParagraphSummary } from '../types';
import { summarizeParagraphDiff } from './diffSummary';

export function totalParagraphChanges(summary: ParagraphSummary): number {
  return summary.added + summary.removed + summary.modified;
}

export function countChangesBetween(
  older: ExtractedContent,
  newer: ExtractedContent,
): number {
  return totalParagraphChanges(
    summarizeParagraphDiff(older.paragraphs, newer.paragraphs),
  );
}

/** Change count vs previous snapshot; index 0 is always 0. */
export function computeSequentialChanges(contents: ExtractedContent[]): number[] {
  if (contents.length === 0) return [];
  const counts = [0];
  for (let i = 1; i < contents.length; i++) {
    counts.push(countChangesBetween(contents[i - 1], contents[i]));
  }
  return counts;
}

export function dotRadius(
  changeCount: number,
  maxChange: number,
  min = 5,
  max = 16,
): number {
  if (maxChange <= 0) return min;
  return min + (changeCount / maxChange) * (max - min);
}

export function timeScale(
  timestamps: number[],
  width: number,
  padding: number,
): (index: number) => number {
  const min = timestamps[0] ?? 0;
  const max = timestamps[timestamps.length - 1] ?? min;
  const span = max - min || 1;
  const inner = width - padding * 2;
  return (index) => padding + ((timestamps[index] - min) / span) * inner;
}

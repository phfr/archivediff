import { describe, expect, it } from 'vitest';
import {
  computeSequentialChanges,
  countChangesBetween,
  dotRadius,
  totalParagraphChanges,
} from './snapshotChanges';
import type { ExtractedContent } from '../types';

function content(paragraphs: string[]): ExtractedContent {
  return {
    title: '',
    paragraphs,
    textContent: paragraphs.join('\n\n'),
    excerpt: '',
    fetchedAt: '',
  };
}

describe('snapshotChanges', () => {
  it('sums paragraph change categories', () => {
    expect(totalParagraphChanges({ added: 1, removed: 2, modified: 3 })).toBe(6);
  });

  it('counts changes between consecutive snapshots', () => {
    const older = content(['a', 'b']);
    const newer = content(['a', 'b changed', 'c']);
    expect(countChangesBetween(older, newer)).toBe(2);
  });

  it('builds sequential change counts with zero at first snapshot', () => {
    const contents = [
      content(['a']),
      content(['a', 'b']),
      content(['a', 'b']),
    ];
    expect(computeSequentialChanges(contents)).toEqual([0, 1, 0]);
  });

  it('scales dot radius by change count', () => {
    expect(dotRadius(0, 10)).toBe(5);
    expect(dotRadius(10, 10)).toBe(16);
    expect(dotRadius(5, 10)).toBeCloseTo(10.5);
  });
});

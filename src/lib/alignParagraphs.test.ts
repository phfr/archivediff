import { describe, expect, it } from 'vitest';
import { alignParagraphRows } from './alignParagraphs';

describe('alignParagraphRows', () => {
  it('pairs modified paragraphs on the same row', () => {
    const rows = alignParagraphRows(
      ['Hello world paragraph one.', 'Second old paragraph here.'],
      ['Hello world paragraph one.', 'Second new paragraph here.'],
    );

    expect(rows[0]).toEqual({ type: 'same', text: 'Hello world paragraph one.' });
    expect(rows[1]).toEqual({
      type: 'modified',
      left: 'Second old paragraph here.',
      right: 'Second new paragraph here.',
    });
  });

  it('treats wholly different paragraphs as removed + added', () => {
    const rows = alignParagraphRows(['removed only'], ['added only']);
    expect(rows).toEqual([
      { type: 'removed', text: 'removed only' },
      { type: 'added', text: 'added only' },
    ]);
  });

  it('word-level changes in similar paragraphs become modified rows', () => {
    const oldText =
      "We've uncovered in our internal Point-of-Sales data shows more was sold.";
    const newText = 'Our internal Point-of-Sales data shows more, was sold.';
    const rows = alignParagraphRows([oldText], [newText]);
    expect(rows).toHaveLength(1);
    expect(rows[0].type).toBe('modified');
  });
});

import { diffArrays } from 'diff';

export type DiffRow =
  | { type: 'same'; text: string }
  | { type: 'modified'; left: string; right: string }
  | { type: 'removed'; text: string }
  | { type: 'added'; text: string };

/** Jaccard word similarity — low overlap means separate add/remove blocks. */
export function paragraphSimilarity(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().split(/\s+/).filter(Boolean));
  const wordsB = new Set(b.toLowerCase().split(/\s+/).filter(Boolean));
  if (wordsA.size === 0 && wordsB.size === 0) return 1;
  let shared = 0;
  for (const word of wordsA) {
    if (wordsB.has(word)) shared++;
  }
  const union = wordsA.size + wordsB.size - shared;
  return union === 0 ? 0 : shared / union;
}

const MODIFY_THRESHOLD = 0.35;

/** Align paragraph arrays so modified pairs sit on the same row for word-level diff. */
export function alignParagraphRows(oldParas: string[], newParas: string[]): DiffRow[] {
  const changes = diffArrays(oldParas, newParas);
  const rows: DiffRow[] = [];

  for (let i = 0; i < changes.length; i++) {
    const part = changes[i];
    if (part.removed && i + 1 < changes.length && changes[i + 1].added) {
      const removed = part.value;
      const added = changes[i + 1].value;
      const paired = Math.min(removed.length, added.length);
      for (let j = 0; j < paired; j++) {
        const left = removed[j];
        const right = added[j];
        if (left === right) {
          rows.push({ type: 'same', text: left });
        } else if (paragraphSimilarity(left, right) >= MODIFY_THRESHOLD) {
          rows.push({ type: 'modified', left, right });
        } else {
          rows.push({ type: 'removed', text: left });
          rows.push({ type: 'added', text: right });
        }
      }
      for (const text of removed.slice(paired)) rows.push({ type: 'removed', text });
      for (const text of added.slice(paired)) rows.push({ type: 'added', text });
      i++;
    } else if (part.added) {
      for (const text of part.value) rows.push({ type: 'added', text });
    } else if (part.removed) {
      for (const text of part.value) rows.push({ type: 'removed', text });
    } else {
      for (const text of part.value) rows.push({ type: 'same', text });
    }
  }

  return rows;
}

export function alignWordRows(oldText: string, newText: string): DiffRow[] {
  if (oldText === newText) {
    return oldText ? [{ type: 'same', text: oldText }] : [];
  }
  return [{ type: 'modified', left: oldText, right: newText }];
}

export function rowsToDiffText(rows: DiffRow[], side: 'left' | 'right'): string {
  return rows
    .map((row) => {
      if (row.type === 'same') return row.text;
      if (row.type === 'modified') return side === 'left' ? row.left : row.right;
      if (row.type === 'removed') return side === 'left' ? row.text : '';
      if (row.type === 'added') return side === 'right' ? row.text : '';
      return '';
    })
    .filter((line, i, arr) => line !== '' || (i > 0 && arr[i - 1] !== ''))
    .join('\n');
}

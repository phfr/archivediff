import { diffArrays } from 'diff';
import type { ParagraphSummary } from '../types';

export function summarizeParagraphDiff(
  oldParas: string[],
  newParas: string[],
): ParagraphSummary {
  const changes = diffArrays(oldParas, newParas);
  let added = 0;
  let removed = 0;
  let modified = 0;

  for (let i = 0; i < changes.length; i++) {
    const part = changes[i];
    if (part.removed && i + 1 < changes.length && changes[i + 1].added) {
      const removedItems = part.value;
      const addedItems = changes[i + 1].value;
      const pairs = Math.min(removedItems.length, addedItems.length);
      modified += pairs;
      removed += removedItems.length - pairs;
      added += addedItems.length - pairs;
      i++;
    } else if (part.added) {
      added += part.value.length;
    } else if (part.removed) {
      removed += part.value.length;
    }
  }

  return { added, removed, modified };
}

export function formatSummary(summary: ParagraphSummary): string {
  const parts: string[] = [];
  if (summary.added > 0) {
    parts.push(`${summary.added} paragraph${summary.added === 1 ? '' : 's'} added`);
  }
  if (summary.removed > 0) {
    parts.push(`${summary.removed} paragraph${summary.removed === 1 ? '' : 's'} removed`);
  }
  if (summary.modified > 0) {
    parts.push(`${summary.modified} paragraph${summary.modified === 1 ? '' : 's'} modified`);
  }
  return parts.length > 0 ? parts.join(' · ') : 'No changes';
}

export function toDiffText(paragraphs: string[], granularity: 'paragraph' | 'word'): string {
  if (granularity === 'paragraph') {
    return paragraphs.join('\n');
  }
  return paragraphs.join('\n\n');
}

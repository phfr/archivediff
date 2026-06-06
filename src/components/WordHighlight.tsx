import { diffWordsWithSpace } from 'diff';

interface WordHighlightProps {
  oldText: string;
  newText: string;
  side: 'left' | 'right';
}

export function WordHighlight({ oldText, newText, side }: WordHighlightProps) {
  const parts = diffWordsWithSpace(oldText, newText);

  return (
    <>
      {parts.map((part, index) => {
        if (part.added && side === 'left') return null;
        if (part.removed && side === 'right') return null;

        if (part.added) {
          return (
            <mark key={index} className="word-add">
              {part.value}
            </mark>
          );
        }
        if (part.removed) {
          return (
            <mark key={index} className="word-del">
              {part.value}
            </mark>
          );
        }
        return <span key={index}>{part.value}</span>;
      })}
    </>
  );
}

interface UnifiedWordHighlightProps {
  oldText: string;
  newText: string;
}

export function UnifiedWordHighlight({ oldText, newText }: UnifiedWordHighlightProps) {
  const parts = diffWordsWithSpace(oldText, newText);

  return (
    <>
      {parts.map((part, index) => {
        if (part.added) {
          return (
            <mark key={index} className="word-add">
              {part.value}
            </mark>
          );
        }
        if (part.removed) {
          return (
            <mark key={index} className="word-del">
              {part.value}
            </mark>
          );
        }
        return <span key={index}>{part.value}</span>;
      })}
    </>
  );
}

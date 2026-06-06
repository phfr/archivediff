import type { ReactNode } from 'react';
import type { DiffRow } from '../lib/alignParagraphs';
import { UnifiedWordHighlight, WordHighlight } from './WordHighlight';

interface SmartDiffViewerProps {
  rows: DiffRow[];
  view: 'split' | 'unified';
}

function RowShell({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={`smart-diff-row${className ? ` ${className}` : ''}`}>{children}</div>;
}

export function SmartDiffViewer({ rows, view }: SmartDiffViewerProps) {
  if (view === 'unified') {
    return (
      <div className="smart-diff unified">
        {rows.map((row, index) => {
          if (row.type === 'same') {
            return (
              <RowShell key={index}>
                <div className="smart-diff-cell">{row.text}</div>
              </RowShell>
            );
          }
          if (row.type === 'removed') {
            return (
              <RowShell key={index} className="row-removed">
                <div className="smart-diff-cell">
                  <UnifiedWordHighlight oldText={row.text} newText="" />
                </div>
              </RowShell>
            );
          }
          if (row.type === 'added') {
            return (
              <RowShell key={index} className="row-added">
                <div className="smart-diff-cell">
                  <UnifiedWordHighlight oldText="" newText={row.text} />
                </div>
              </RowShell>
            );
          }
          return (
            <RowShell key={index} className="row-modified">
              <div className="smart-diff-cell">
                <UnifiedWordHighlight oldText={row.left} newText={row.right} />
              </div>
            </RowShell>
          );
        })}
      </div>
    );
  }

  return (
    <div className="smart-diff split">
      {rows.map((row, index) => {
        if (row.type === 'same') {
          return (
            <RowShell key={index}>
              <div className="smart-diff-cell left">{row.text}</div>
              <div className="smart-diff-cell right">{row.text}</div>
            </RowShell>
          );
        }
        if (row.type === 'removed') {
          return (
            <RowShell key={index} className="row-removed">
              <div className="smart-diff-cell left">{row.text}</div>
              <div className="smart-diff-cell right empty" />
            </RowShell>
          );
        }
        if (row.type === 'added') {
          return (
            <RowShell key={index} className="row-added">
              <div className="smart-diff-cell left empty" />
              <div className="smart-diff-cell right">{row.text}</div>
            </RowShell>
          );
        }
        return (
          <RowShell key={index} className="row-modified">
            <div className="smart-diff-cell left">
              <WordHighlight oldText={row.left} newText={row.right} side="left" />
            </div>
            <div className="smart-diff-cell right">
              <WordHighlight oldText={row.left} newText={row.right} side="right" />
            </div>
          </RowShell>
        );
      })}
    </div>
  );
}

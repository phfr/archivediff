import type {
  DiffGranularity,
  DiffHighlightMode,
  DiffView,
  ExtractedContent,
  Snapshot,
} from '../types';
import { alignParagraphRows, alignWordRows } from '../lib/alignParagraphs';
import { formatSummary, summarizeParagraphDiff, toDiffText } from '../lib/diffSummary';
import { formatSnapshotDate } from '../lib/parseUrl';
import { ClassicDiffViewer } from './ClassicDiffViewer';
import { SmartDiffViewer } from './SmartDiffViewer';

interface DiffPanelProps {
  left: ExtractedContent | null;
  right: ExtractedContent | null;
  leftSnapshot: Snapshot;
  rightSnapshot: Snapshot;
  granularity: DiffGranularity;
  view: DiffView;
  highlightMode: DiffHighlightMode;
  loading: boolean;
  onGranularityChange: (g: DiffGranularity) => void;
  onViewChange: (v: DiffView) => void;
  onHighlightModeChange: (mode: DiffHighlightMode) => void;
}

export function DiffPanel({
  left,
  right,
  leftSnapshot,
  rightSnapshot,
  granularity,
  view,
  highlightMode,
  loading,
  onGranularityChange,
  onViewChange,
  onHighlightModeChange,
}: DiffPanelProps) {
  if (loading) {
    return <div className="diff-panel loading">Loading snapshot content…</div>;
  }

  if (!left || !right) {
    return <div className="diff-panel empty">Select two snapshots to compare.</div>;
  }

  const rows =
    granularity === 'paragraph'
      ? alignParagraphRows(left.paragraphs, right.paragraphs)
      : alignWordRows(left.textContent, right.textContent);

  const oldText = toDiffText(left.paragraphs, granularity);
  const newText = toDiffText(right.paragraphs, granularity);

  const summary = formatSummary(summarizeParagraphDiff(left.paragraphs, right.paragraphs));

  return (
    <div className="diff-panel">
      <div className="diff-toolbar">
        <span className="diff-summary">{summary}</span>
        <div className="diff-controls">
          <div className="control-group" role="group" aria-label="Compare by">
            <span className="control-group-label">Compare</span>
            <label>
              <input
                type="radio"
                name="granularity"
                checked={granularity === 'paragraph'}
                onChange={() => onGranularityChange('paragraph')}
              />
              Paragraph
            </label>
            <label>
              <input
                type="radio"
                name="granularity"
                checked={granularity === 'word'}
                onChange={() => onGranularityChange('word')}
              />
              Word
            </label>
          </div>
          <div className="control-group" role="group" aria-label="Layout">
            <span className="control-group-label">Layout</span>
            <label>
              <input
                type="radio"
                name="view"
                checked={view === 'split'}
                onChange={() => onViewChange('split')}
              />
              Split
            </label>
            <label>
              <input
                type="radio"
                name="view"
                checked={view === 'unified'}
                onChange={() => onViewChange('unified')}
              />
              Unified
            </label>
          </div>
          <div className="control-group" role="group" aria-label="Highlight">
            <span className="control-group-label">Highlight</span>
            <label>
              <input
                type="radio"
                name="highlightMode"
                checked={highlightMode === 'smart'}
                onChange={() => onHighlightModeChange('smart')}
              />
              Words
            </label>
            <label>
              <input
                type="radio"
                name="highlightMode"
                checked={highlightMode === 'classic'}
                onChange={() => onHighlightModeChange('classic')}
              />
              Blocks
            </label>
          </div>
        </div>
      </div>

      <div className="diff-headers">
        <div>
          <strong>{left.title || 'Left snapshot'}</strong>
          <div className="diff-meta">
            {formatSnapshotDate(leftSnapshot.date)} ·{' '}
            <a href={leftSnapshot.url} target="_blank" rel="noreferrer">
              Open on archive.is
            </a>
          </div>
        </div>
        <div>
          <strong>{right.title || 'Right snapshot'}</strong>
          <div className="diff-meta">
            {formatSnapshotDate(rightSnapshot.date)} ·{' '}
            <a href={rightSnapshot.url} target="_blank" rel="noreferrer">
              Open on archive.is
            </a>
          </div>
        </div>
      </div>

      <div className="diff-viewer-wrap">
        {highlightMode === 'smart' ? (
          <SmartDiffViewer rows={rows} view={view} />
        ) : (
          <ClassicDiffViewer
            oldText={oldText}
            newText={newText}
            granularity={granularity}
            view={view}
          />
        )}
      </div>
    </div>
  );
}

import type { Snapshot } from '../types';
import { formatSnapshotDate } from '../lib/parseUrl';

interface SnapshotPickerProps {
  snapshots: Snapshot[];
  leftIndex: number;
  rightIndex: number;
  onLeftChange: (index: number) => void;
  onRightChange: (index: number) => void;
  onPrevPair: () => void;
  onNextPair: () => void;
}

export function SnapshotPicker({
  snapshots,
  leftIndex,
  rightIndex,
  onLeftChange,
  onRightChange,
  onPrevPair,
  onNextPair,
}: SnapshotPickerProps) {
  return (
    <div className="snapshot-picker">
      <label>
        Left (older)
        <select value={leftIndex} onChange={(e) => onLeftChange(Number(e.target.value))}>
          {snapshots.map((s, i) => (
            <option key={s.url} value={i}>
              {formatSnapshotDate(s.date)}
            </option>
          ))}
        </select>
      </label>

      <label>
        Right (newer)
        <select value={rightIndex} onChange={(e) => onRightChange(Number(e.target.value))}>
          {snapshots.map((s, i) => (
            <option key={s.url} value={i}>
              {formatSnapshotDate(s.date)}
            </option>
          ))}
        </select>
      </label>

      <div className="picker-actions">
        <button type="button" className="btn-secondary" onClick={onPrevPair} disabled={leftIndex <= 0}>
          ◀ Prev pair
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={onNextPair}
          disabled={rightIndex >= snapshots.length - 1}
        >
          Next pair ▶
        </button>
      </div>
    </div>
  );
}

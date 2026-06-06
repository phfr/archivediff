import type { Snapshot } from '../types';
import { formatSnapshotDate } from '../lib/parseUrl';

interface SnapshotTimelineProps {
  snapshots: Snapshot[];
  leftUrl: string;
  rightUrl: string;
}

export function SnapshotTimeline({ snapshots, leftUrl, rightUrl }: SnapshotTimelineProps) {
  return (
    <div className="snapshot-timeline">
      <span className="timeline-label">{snapshots.length} snapshot{snapshots.length === 1 ? '' : 's'}:</span>
      <div className="timeline-items">
        {snapshots.map((s) => {
          const selected = s.url === leftUrl || s.url === rightUrl;
          return (
            <span
              key={s.url}
              className={`timeline-dot${selected ? ' selected' : ''}`}
              title={s.url}
            >
              {formatSnapshotDate(s.date)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

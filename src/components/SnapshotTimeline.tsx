import { useMemo, useState } from 'react';
import type { Snapshot } from '../types';
import { dotRadius, timeScale } from '../lib/snapshotChanges';
import { formatSnapshotDate } from '../lib/parseUrl';

interface SnapshotTimelineProps {
  snapshots: Snapshot[];
  changeCounts: number[] | null;
  loadingChanges: boolean;
  leftIndex: number;
  rightIndex: number;
  onSelectIndices: (left: number, right: number) => void;
}

const WIDTH = 640;
const HEIGHT = 54;
const PAD_X = 20;
const AXIS_Y = 24;
const LABEL_Y = HEIGHT - 4;
const MAX_RING_R = 20; // max dot radius (16) + selection ring (4)

function formatAxisDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso));
}

function formatAxisTime(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function SnapshotTimeline({
  snapshots,
  changeCounts,
  loadingChanges,
  leftIndex,
  rightIndex,
  onSelectIndices,
}: SnapshotTimelineProps) {
  const [hovered, setHovered] = useState<number | null>(null);

  const timestamps = useMemo(
    () => snapshots.map((s) => new Date(s.date).getTime()),
    [snapshots],
  );

  const xAt = useMemo(
    () => timeScale(timestamps, WIDTH, PAD_X),
    [timestamps],
  );

  const maxChange = useMemo(() => {
    if (!changeCounts) return 0;
    return Math.max(...changeCounts, 0);
  }, [changeCounts]);

  const positions = snapshots.map((_, i) => xAt(i));
  const rangeLeft = Math.min(leftIndex, rightIndex);
  const rangeRight = Math.max(leftIndex, rightIndex);
  const spanDays =
    timestamps.length > 1
      ? (timestamps[timestamps.length - 1] - timestamps[0]) / (1000 * 60 * 60 * 24)
      : 0;
  const showTimes = spanDays < 2;

  function handleDotClick(index: number) {
    if (index <= 0) {
      onSelectIndices(0, Math.min(1, snapshots.length - 1));
      return;
    }
    onSelectIndices(index - 1, index);
  }

  const hoveredX = hovered !== null ? positions[hovered] / WIDTH : 0;
  const tooltipFlipLeft = hoveredX > 0.68;

  return (
    <div className="snapshot-timeline-chart">
      <div className="timeline-chart-body">
        <svg
          className="timeline-chart-svg"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Snapshot timeline by date"
        >
        <line
          className="timeline-axis"
          x1={positions[0]}
          y1={AXIS_Y}
          x2={positions[positions.length - 1]}
          y2={AXIS_Y}
        />

        {positions[rangeLeft] !== undefined && positions[rangeRight] !== undefined && (
          <rect
            className="timeline-range"
            x={positions[rangeLeft] - 6}
            y={AXIS_Y - MAX_RING_R}
            width={Math.max(positions[rangeRight] - positions[rangeLeft] + 12, 12)}
            height={MAX_RING_R * 2}
            rx={4}
          />
        )}

        {snapshots.map((snapshot, index) => {
          const cx = positions[index];
          const changes = changeCounts?.[index] ?? 0;
          const r = loadingChanges
            ? 6
            : dotRadius(changes, maxChange);
          const selected = index === leftIndex || index === rightIndex;
          const active = hovered === index;

          return (
            <g
              key={snapshot.url}
              className={`timeline-dot-group${selected ? ' selected' : ''}${active ? ' active' : ''}`}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => handleDotClick(index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleDotClick(index);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`${formatSnapshotDate(snapshot.date)}${
                index === 0
                  ? ', baseline snapshot'
                  : `, ${changes} paragraph change${changes === 1 ? '' : 's'} since previous`
              }`}
            >
              <circle className="timeline-dot-hit" cx={cx} cy={AXIS_Y} r={Math.max(r, 12)} />
              <circle
                className={`timeline-dot${loadingChanges ? ' loading' : ''}`}
                cx={cx}
                cy={AXIS_Y}
                r={r}
              />
              {selected && (
                <circle className="timeline-dot-ring" cx={cx} cy={AXIS_Y} r={r + 4} />
              )}
            </g>
          );
        })}

        {snapshots.length > 0 && (
          <>
            <text className="timeline-tick" x={positions[0]} y={LABEL_Y} textAnchor="start">
              {formatAxisDate(snapshots[0].date)}
              {showTimes ? ` · ${formatAxisTime(snapshots[0].date)}` : ''}
            </text>
            {snapshots.length > 1 && (
              <text
                className="timeline-tick"
                x={positions[snapshots.length - 1]}
                y={LABEL_Y}
                textAnchor="end"
              >
                {formatAxisDate(snapshots[snapshots.length - 1].date)}
                {showTimes
                  ? ` · ${formatAxisTime(snapshots[snapshots.length - 1].date)}`
                  : ''}
              </text>
            )}
          </>
        )}
        </svg>

        {hovered !== null && (
          <div
            className={`timeline-tooltip${tooltipFlipLeft ? ' flip-left' : ''}`}
            style={{
              left: `${hoveredX * 100}%`,
              top: `${(AXIS_Y / HEIGHT) * 100}%`,
            }}
            aria-hidden
          >
            <strong>{formatSnapshotDate(snapshots[hovered].date)}</strong>
            {hovered === 0 ? (
              <span>Baseline</span>
            ) : (
              <span>
                {changeCounts?.[hovered] ?? '…'} change
                {(changeCounts?.[hovered] ?? 0) === 1 ? '' : 's'}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

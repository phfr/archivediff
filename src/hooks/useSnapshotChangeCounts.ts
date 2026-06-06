import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { fetchContent } from '../api/client';
import { computeSequentialChanges } from '../lib/snapshotChanges';
import { log, logError } from '../lib/log';
import type { ExtractedContent, Snapshot } from '../types';

const FETCH_GAP_MS = 400;

export function useSnapshotChangeCounts(
  snapshots: Snapshot[],
  sessionTick: number,
  contentCache: Record<string, ExtractedContent>,
  setContentCache: Dispatch<SetStateAction<Record<string, ExtractedContent>>>,
): {
  changeCounts: number[] | null;
  loadingChanges: boolean;
} {
  const [changeCounts, setChangeCounts] = useState<number[] | null>(null);
  const [loadingChanges, setLoadingChanges] = useState(false);
  const cacheRef = useRef(contentCache);
  cacheRef.current = contentCache;

  const snapshotKey = snapshots.map((s) => s.url).join('|');

  useEffect(() => {
    if (snapshots.length < 2) {
      setChangeCounts(null);
      setLoadingChanges(false);
      return;
    }

    let cancelled = false;

    async function loadAll() {
      setLoadingChanges(true);
      setChangeCounts(null);

      const contents: ExtractedContent[] = [];

      try {
        for (let i = 0; i < snapshots.length; i++) {
          if (cancelled) return;

          const snapshot = snapshots[i];
          let data = cacheRef.current[snapshot.url];

          if (!data) {
            log('Timeline fetch', snapshot.url);
            data = await fetchContent(snapshot.url);
            cacheRef.current[snapshot.url] = data;
            setContentCache((prev) => ({ ...prev, [snapshot.url]: data! }));
          }

          contents.push(data);

          if (i < snapshots.length - 1) {
            await new Promise((r) => setTimeout(r, FETCH_GAP_MS));
          }
        }

        if (cancelled) return;
        setChangeCounts(computeSequentialChanges(contents));
      } catch (err) {
        if (cancelled) return;
        logError('Timeline change counts failed', err);
        setChangeCounts(snapshots.map((_, i) => (i === 0 ? 0 : 0)));
      } finally {
        if (!cancelled) setLoadingChanges(false);
      }
    }

    void loadAll();

    return () => {
      cancelled = true;
    };
  }, [snapshotKey, sessionTick, snapshots, setContentCache]);

  return { changeCounts, loadingChanges };
}

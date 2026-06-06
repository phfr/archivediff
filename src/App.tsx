import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, fetchContent, fetchTimemap } from './api/client';
import { DiffPanel } from './components/DiffPanel';
import { SessionPanel } from './components/SessionPanel';
import { SnapshotPicker } from './components/SnapshotPicker';
import { SnapshotTimeline } from './components/SnapshotTimeline';
import { UrlBar } from './components/UrlBar';
import { useSnapshotChangeCounts } from './hooks/useSnapshotChangeCounts';
import { parseInputUrl } from './lib/parseUrl';
import { getArchiveBrowserUrl, getSnapshotBrowserUrl } from './lib/archiveUrls';
import { log, logError, logWarn } from './lib/log';
import type {
  DiffGranularity,
  DiffHighlightMode,
  DiffView,
  ExtractedContent,
  Snapshot,
} from './types';
import './App.css';

const HIGHLIGHT_MODE_KEY = 'archivediff_highlight_mode';

function readHighlightMode(): DiffHighlightMode {
  const stored = localStorage.getItem(HIGHLIGHT_MODE_KEY);
  return stored === 'classic' ? 'classic' : 'smart';
}

export default function App() {
  const [url, setUrl] = useState('');
  const [loadingTimemap, setLoadingTimemap] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState(false);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [leftIndex, setLeftIndex] = useState(0);
  const [rightIndex, setRightIndex] = useState(0);
  const [leftContent, setLeftContent] = useState<ExtractedContent | null>(null);
  const [rightContent, setRightContent] = useState<ExtractedContent | null>(null);
  const [contentCache, setContentCache] = useState<Record<string, ExtractedContent>>({});
  const contentCacheRef = useRef(contentCache);
  contentCacheRef.current = contentCache;
  const [sessionTick, setSessionTick] = useState(0);

  const { changeCounts, loadingChanges } = useSnapshotChangeCounts(
    snapshots,
    sessionTick,
    contentCache,
    setContentCache,
  );
  const [granularity, setGranularity] = useState<DiffGranularity>('paragraph');
  const [view, setView] = useState<DiffView>('unified');
  const [highlightMode, setHighlightMode] = useState<DiffHighlightMode>(readHighlightMode);

  function handleHighlightModeChange(mode: DiffHighlightMode) {
    setHighlightMode(mode);
    localStorage.setItem(HIGHLIGHT_MODE_KEY, mode);
  }

  const loadTimemap = useCallback(async () => {
    setError(null);
    setChallenge(false);
    setLoadingTimemap(true);
    setLeftContent(null);
    setRightContent(null);
    setContentCache({});

    try {
      const parsed = parseInputUrl(url);
      if (!parsed.inputUrl) {
        throw new Error('Enter a URL');
      }

      const queryUrl = parsed.originalUrl ?? parsed.inputUrl;
      log('Loading timemap', { input: url, queryUrl });
      const result = await fetchTimemap(queryUrl);
      log('Timemap loaded', {
        originalUrl: result.originalUrl,
        snapshotCount: result.mementos.length,
        snapshots: result.mementos.map((m) => ({ url: m.url, date: m.date })),
      });
      setOriginalUrl(result.originalUrl);
      setSnapshots(result.mementos);

      if (result.mementos.length === 0) {
        setError('No snapshots found for this URL.');
        return;
      }

      const last = result.mementos.length - 1;
      setLeftIndex(0);
      setRightIndex(last > 0 ? last : 0);
    } catch (err) {
      if (err instanceof ApiError && err.challenge) {
        setChallenge(true);
        setError(err.message);
        logWarn('Timemap challenge', err.challenge.kind, err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load snapshots');
        logError('Timemap failed', err);
      }
    } finally {
      setLoadingTimemap(false);
    }
  }, [url, sessionTick]);

  const loadContent = useCallback(async () => {
    if (snapshots.length < 2) {
      setLeftContent(null);
      setRightContent(null);
      return;
    }

    const left = snapshots[leftIndex];
    const right = snapshots[rightIndex];
    if (!left || !right) return;

    setLoadingContent(true);
    setError(null);
    setChallenge(false);

    log('Loading content', { left: left.url, right: right.url });

    try {
      const cachedLeft = contentCacheRef.current[left.url];
      const cachedRight = contentCacheRef.current[right.url];

      const leftData = cachedLeft ?? (await fetchContent(left.url));
      if (!cachedLeft) {
        setContentCache((prev) => ({ ...prev, [left.url]: leftData }));
      }

      if (!cachedRight) {
        await new Promise((r) => setTimeout(r, 500));
      }

      const rightData = cachedRight ?? (await fetchContent(right.url));
      if (!cachedRight) {
        setContentCache((prev) => ({ ...prev, [right.url]: rightData }));
      }
      log('Content loaded', {
        left: { title: leftData.title, paragraphs: leftData.paragraphs.length },
        right: { title: rightData.title, paragraphs: rightData.paragraphs.length },
      });
      setLeftContent(leftData);
      setRightContent(rightData);
    } catch (err) {
      setLeftContent(null);
      setRightContent(null);
      if (err instanceof ApiError && err.challenge) {
        setChallenge(true);
        setError(err.message);
        logWarn('Content challenge', err.challenge.kind, err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load content');
        logError('Content failed', err);
      }
    } finally {
      setLoadingContent(false);
    }
  }, [snapshots, leftIndex, rightIndex, sessionTick]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  function handlePrevPair() {
    if (leftIndex <= 0) return;
    setLeftIndex((i) => i - 1);
    setRightIndex((i) => Math.max(i - 1, 1));
  }

  function handleNextPair() {
    if (rightIndex >= snapshots.length - 1) return;
    setLeftIndex((i) => Math.min(i + 1, snapshots.length - 2));
    setRightIndex((i) => i + 1);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>ArchiveDiff</h1>
        <p className="subtitle">Compare archive.is snapshots side by side</p>
      </header>

      <UrlBar value={url} loading={loadingTimemap} onChange={setUrl} onSubmit={loadTimemap} />
      <SessionPanel
        onSaved={() => setSessionTick((t) => t + 1)}
        verificationUrl={
          originalUrl
            ? getArchiveBrowserUrl(originalUrl)
            : snapshots[0]
              ? getSnapshotBrowserUrl(snapshots[0].url)
              : 'https://archive.today'
        }
      />

      {error && (
        <div className={`banner${challenge ? ' banner-warn' : ' banner-error'}`}>
          <p>{error}</p>
          {challenge && originalUrl && (
            <p>
              Run <code>npm run auth</code> in your terminal — it opens a browser for you to pass
              verification, then saves the session automatically. Or open{' '}
              <a
                href={getArchiveBrowserUrl(originalUrl)}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  log('Opening archive.is for verification', getArchiveBrowserUrl(originalUrl))
                }
              >
                archive.is
              </a>{' '}
              manually.
            </p>
          )}
          {challenge && !originalUrl && (
            <p>
              Open{' '}
              <a href="https://archive.today" target="_blank" rel="noreferrer">
                archive.today
              </a>{' '}
              first, pass verification, then paste cookies in Configure session.
            </p>
          )}
        </div>
      )}

      {snapshots.length > 0 && (
        <>
          {originalUrl && (
            <p className="original-url">
              Original: <a href={originalUrl}>{originalUrl}</a>
            </p>
          )}

          {snapshots.length === 1 ? (
            <div className="banner banner-info">Only one snapshot exists — nothing to diff yet.</div>
          ) : (
            <>
              <SnapshotTimeline
                snapshots={snapshots}
                changeCounts={changeCounts}
                loadingChanges={loadingChanges}
                leftIndex={leftIndex}
                rightIndex={rightIndex}
                onSelectIndices={(left, right) => {
                  setLeftIndex(left);
                  setRightIndex(right);
                }}
              />

              <SnapshotPicker
                snapshots={snapshots}
                leftIndex={leftIndex}
                rightIndex={rightIndex}
                onLeftChange={setLeftIndex}
                onRightChange={setRightIndex}
                onPrevPair={handlePrevPair}
                onNextPair={handleNextPair}
              />

              <DiffPanel
                left={leftContent}
                right={rightContent}
                leftSnapshot={snapshots[leftIndex]}
                rightSnapshot={snapshots[rightIndex]}
                granularity={granularity}
                view={view}
                highlightMode={highlightMode}
                loading={loadingContent}
                onGranularityChange={setGranularity}
                onViewChange={setView}
                onHighlightModeChange={handleHighlightModeChange}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}

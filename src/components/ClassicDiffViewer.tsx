import ReactDiffViewer, { DiffMethod } from 'react-diff-viewer-continued';
import type { DiffGranularity, DiffView } from '../types';

interface ClassicDiffViewerProps {
  oldText: string;
  newText: string;
  granularity: DiffGranularity;
  view: DiffView;
}

export function ClassicDiffViewer({
  oldText,
  newText,
  granularity,
  view,
}: ClassicDiffViewerProps) {
  return (
    <ReactDiffViewer
      oldValue={oldText}
      newValue={newText}
      splitView={view === 'split'}
      compareMethod={DiffMethod.WORDS}
      hideLineNumbers={granularity === 'word'}
      styles={{
        variables: {
          dark: {
            diffViewerBackground: '#111318',
            diffViewerColor: '#e6e8ef',
            addedBackground: '#1a3d2a',
            addedColor: '#b8f0c8',
            removedBackground: '#3d1a1a',
            removedColor: '#f0b8b8',
            wordAddedBackground: '#2d6a3e',
            wordRemovedBackground: '#6a2d2d',
          },
        },
      }}
      useDarkTheme
    />
  );
}

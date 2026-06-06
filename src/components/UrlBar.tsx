interface UrlBarProps {
  value: string;
  loading: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function UrlBar({ value, loading, onChange, onSubmit }: UrlBarProps) {
  return (
    <form
      className="url-bar"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://archive.is/https://example.com/article"
        spellCheck={false}
      />
      <button type="submit" className="btn-primary" disabled={loading || !value.trim()}>
        {loading ? 'Loading…' : 'Load snapshots'}
      </button>
    </form>
  );
}

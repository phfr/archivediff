import { useEffect, useMemo, useState } from 'react';
import {
  clearStoredCookies,
  fetchSessionStatus,
  getStoredCookies,
  setStoredCookies,
  type SessionStatus,
} from '../api/client';
import { parseCookieInput } from '../lib/parseCookies';
import { log } from '../lib/log';

interface SessionPanelProps {
  onSaved: () => void;
  verificationUrl: string;
}

export function SessionPanel({ onSaved, verificationUrl }: SessionPanelProps) {
  const [open, setOpen] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [draft, setDraft] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [serverSession, setServerSession] = useState<SessionStatus | null>(null);

  const hasBrowserCookies = Boolean(getStoredCookies());
  const preview = useMemo(() => (draft.trim() ? parseCookieInput(draft) : null), [draft]);

  useEffect(() => {
    void fetchSessionStatus()
      .then(setServerSession)
      .catch((err) => log('Could not load server session status', err));
  }, [saveMessage]);

  function save() {
    if (!draft.trim()) return;
    const result = setStoredCookies(draft);
    if (!result.cookie) {
      setSaveMessage('Could not parse any cookies — see warnings below.');
      return;
    }
    setSaveMessage(
      result.warnings.length > 0
        ? `Saved ${result.names.join(', ')} in browser. ${result.warnings[0]}`
        : `Saved browser cookies: ${result.names.join(', ')}`,
    );
    setDraft('');
    onSaved();
  }

  function clear() {
    clearStoredCookies();
    setSaveMessage(null);
    log('Browser cookies cleared');
    onSaved();
  }

  const hasSession = serverSession?.active || hasBrowserCookies;

  return (
    <div className="session-panel">
      <div className="session-status">
        <span className="session-status-text">
          {serverSession?.playwright ? (
            <span className="session-ok">
              Playwright session active
              {serverSession.savedAt
                ? ` (saved ${new Date(serverSession.savedAt).toLocaleString()})`
                : ''}
              {serverSession.cookieNames.length > 0
                ? ` — ${serverSession.cookieNames.join(', ')}`
                : ''}
            </span>
          ) : hasSession ? (
            <span className="session-ok">Session active (browser cookies)</span>
          ) : (
            <span className="session-warn">
              No session — run <code>npm run auth</code> once to pass archive.is verification
            </span>
          )}
        </span>
        <div className="session-status-actions">
          <button type="button" className="btn-secondary" onClick={() => setOpen((v) => !v)}>
            {open ? 'Close' : 'Session help'}
          </button>
          {hasBrowserCookies && (
            <button type="button" className="btn-secondary" onClick={clear}>
              Clear browser cookies
            </button>
          )}
        </div>
      </div>

      {saveMessage && <p className="session-message">{saveMessage}</p>}

      {open && (
        <div className="session-config">
          <div className="session-auth-primary">
            <h3>Recommended: Playwright auth (automatic)</h3>
            <p>
              Opens a real Chrome window. You solve the captcha manually, then the app saves the
              session and reuses it for all fetches — no cookie copying.
            </p>
            <pre className="session-command">npm run auth</pre>
            <p className="session-hint">
              Or with your URL:{' '}
              <code>npm run auth "{verificationUrl}"</code>
            </p>
            <p className="session-hint">
              After it says "Session saved", <strong>restart the dev server</strong> (Ctrl+C →{' '}
              <code>npm run dev</code>), then Load snapshots.
            </p>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowManual((v) => !v)}
          >
            {showManual ? 'Hide manual cookie paste' : 'Manual cookie paste (fallback)'}
          </button>

          {showManual && (
            <div className="session-manual">
              <ol className="session-steps">
                <li>
                  Open{' '}
                  <a href={verificationUrl} target="_blank" rel="noreferrer">
                    archive.is page
                  </a>{' '}
                  and complete captcha.
                </li>
                <li>
                  DevTools → Network → Request Headers → copy <code>Cookie</code> (not
                  Set-Cookie).
                </li>
              </ol>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Cookie: qki=...; other=..."
                rows={4}
              />
              {preview && draft.trim() && (
                <div className="session-preview">
                  <strong>Will send:</strong>{' '}
                  <code>{preview.cookie || '(nothing parsed)'}</code>
                  {preview.warnings.map((w) => (
                    <p key={w} className="session-preview-warn">
                      {w}
                    </p>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="btn-primary"
                onClick={save}
                disabled={!draft.trim() || !preview?.cookie}
              >
                Save browser cookies
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

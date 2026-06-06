# ArchiveDiff

Compare archive.is snapshots side by side with paragraph and word-level diffs.

![ArchiveDiff screenshot](assets/screenshot-archivediff.png)

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173 — the Vite dev server proxies `/api` to the backend on port 8787.

Production:

```bash
npm run build
npm start
```

Open http://localhost:8787

## Usage

1. Paste an archive.is URL (or the original page URL) in the top box.
2. Click **Load snapshots** to fetch all archived versions.
3. Pick **left** and **right** snapshots from the dropdowns.
4. Read the diff — paragraph mode (default) shows structural changes; word mode shows finer edits.

Example:

```
https://archive.is/https://bricksandminifigs.com/blog/blog/2026/06/04/bricks-and-minifigs-salem-joshua-johnson-brandon-best-resignation/
```

## Captcha / verification

Cookie paste is unreliable. **Use Playwright auth instead:**

```bash
npm run auth
```

1. A Chrome window opens to archive.is
2. Complete the captcha manually
3. Session saves when the archive page loads, or press **Enter** in the terminal when done
4. Reload snapshots in the app — fetches use the saved browser session automatically

With a specific URL:

```bash
npm run auth "https://archive.is/https://example.com/page"
```

### Manual fallback

If needed: Configure session → manual cookie paste, or `ARCHIVE_IS_COOKIES="..." npm run dev`

## DNS note

If archive.is shows an infinite captcha loop in your browser, try switching DNS away from Cloudflare (1.1.1.1) to Google (8.8.8.8) or Quad9 (9.9.9.9).

## Testing

```bash
npm test          # unit + integration tests (includes live archive.is fetch)
npm run test:watch
```

Tests use the bricksandminifigs example URL with a recorded timemap fixture plus live integration tests against archive.is.


- Vite + React + TypeScript frontend
- Hono API proxy (timemap + content extraction)
- Mozilla Readability for article text extraction
- react-diff-viewer-continued for side-by-side diffs

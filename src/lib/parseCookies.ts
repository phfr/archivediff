const COOKIE_ATTRIBUTES = new Set([
  'max-age',
  'domain',
  'path',
  'expires',
  'httponly',
  'secure',
  'samesite',
  'priority',
  'partitioned',
]);

export interface ParsedCookies {
  cookie: string;
  warnings: string[];
  names: string[];
}

/** Normalize pasted Cookie or Set-Cookie text into a request Cookie header value. */
export function parseCookieInput(raw: string): ParsedCookies {
  const warnings: string[] = [];
  let input = raw.trim();

  if (!input) {
    return { cookie: '', warnings: ['Empty input'], names: [] };
  }

  if (/^cookie:\s*/i.test(input)) {
    input = input.replace(/^cookie:\s*/i, '');
  }

  if (/^set-cookie:\s*/i.test(input)) {
    input = input.replace(/^set-cookie:\s*/i, '');
    warnings.push(
      'You pasted a Set-Cookie response header. We extracted the cookie value, but the full Request Headers → Cookie line works better.',
    );
  }

  const segments = input
    .split(/[\n\r]+/)
    .flatMap((line) => line.split(';'))
    .map((s) => s.trim())
    .filter(Boolean);

  const pairs: string[] = [];
  let sawAttributes = false;

  for (const segment of segments) {
    const eq = segment.indexOf('=');
    if (eq === -1) {
      if (['httponly', 'secure'].includes(segment.toLowerCase())) {
        sawAttributes = true;
      }
      continue;
    }

    const name = segment.slice(0, eq).trim();
    const nameLower = name.toLowerCase();

    if (COOKIE_ATTRIBUTES.has(nameLower)) {
      sawAttributes = true;
      continue;
    }

    pairs.push(`${name}=${segment.slice(eq + 1).trim()}`);
  }

  if (sawAttributes && !warnings.some((w) => w.includes('Set-Cookie'))) {
    warnings.push(
      'Removed Max-Age / Domain / Path attributes — only name=value pairs are kept for requests.',
    );
  }

  const cookie = pairs.join('; ');
  const names = pairs.map((p) => p.split('=')[0]);

  if (!cookie) {
    warnings.push('No cookie name=value pairs found. Copy the Cookie line from Request Headers.');
  } else if (names.length === 1 && names[0] === 'qki') {
    warnings.push(
      'Only the qki cookie was found. If requests still fail, copy the full Cookie request header (it may include more cookies).',
    );
  }

  return { cookie, warnings, names };
}

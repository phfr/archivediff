import { describe, expect, it } from 'vitest';
import { parseCookieInput } from './parseCookies';

describe('parseCookieInput', () => {
  it('extracts name=value from Set-Cookie paste', () => {
    const result = parseCookieInput(
      'qki=16102859747770781186; Max-Age=3600; Domain=.archive.is; Path=/',
    );
    expect(result.cookie).toBe('qki=16102859747770781186');
    expect(result.names).toEqual(['qki']);
  });

  it('keeps full Cookie request header as-is', () => {
    const result = parseCookieInput('qki=123; abc=def');
    expect(result.cookie).toBe('qki=123; abc=def');
    expect(result.names).toEqual(['qki', 'abc']);
  });

  it('strips Cookie: prefix', () => {
    const result = parseCookieInput('Cookie: qki=123; foo=bar');
    expect(result.cookie).toBe('qki=123; foo=bar');
  });

  it('handles Set-Cookie: prefix', () => {
    const result = parseCookieInput('Set-Cookie: qki=999; Path=/');
    expect(result.cookie).toBe('qki=999');
  });
});

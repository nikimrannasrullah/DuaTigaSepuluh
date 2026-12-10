import { describe, expect, it, vi } from 'vitest';
import { normalizeOrigin } from './config.js';

describe('normalizeOrigin', () => {
  it('adds https:// to bare domains and http:// to LAN addresses', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(normalizeOrigin('play.example.com/', 'PUBLIC_URL')).toBe('https://play.example.com');
    expect(normalizeOrigin('192.168.1.5:3000', 'ALLOWED_ORIGINS')).toBe('http://192.168.1.5:3000');
    expect(normalizeOrigin('https://play.example.com', 'PUBLIC_URL')).toBe('https://play.example.com');
    expect(normalizeOrigin('  ', 'PUBLIC_URL')).toBeNull();
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});

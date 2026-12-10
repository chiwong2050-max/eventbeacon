import { getSafeCallbackUrl } from './safe-callback-url';

const origin = 'https://habits.example.com';

describe('getSafeCallbackUrl', () => {
  it.each([
    ['/dashboard', '/dashboard'],
    ['/dashboard?tab=billing#top', '/dashboard?tab=billing#top'],
    ['/api/auth/expo-web-success', '/api/auth/expo-web-success'],
    ['dashboard', '/dashboard'],
    [`${origin}/settings`, '/settings'],
  ])('keeps %s on this app as %s', (callbackUrl, expected) => {
    expect(getSafeCallbackUrl({ callbackUrl, origin })).toBe(expected);
  });

  it.each([
    'javascript:fetch("/api/auth/token")',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'https://evil.example/phish',
    '//evil.example/phish',
    '/\\evil.example/phish',
    '\\\\evil.example/phish',
    '/\t/evil.example/phish',
    '/\n/evil.example/phish',
    'http://habits.example.com/insecure',
    'https://habits.example.com.evil.example/',
  ])('sends %j to / instead', (callbackUrl) => {
    expect(getSafeCallbackUrl({ callbackUrl, origin })).toBe('/');
  });

  it('defaults to / when there is no callbackUrl', () => {
    expect(getSafeCallbackUrl({ callbackUrl: null, origin })).toBe('/');
    expect(getSafeCallbackUrl({ callbackUrl: '', origin })).toBe('/');
  });
});

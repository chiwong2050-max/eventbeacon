import { describe, expect, it } from 'vitest';
import { pieSlug } from './pie';

// Every expectation below is a filename that already exists on the server:
// the right-hand side was read from /_pie/manifest.json (403 keys) and matched
// by the generator's own slug rule.
describe('pieSlug', () => {
  it('matches the generator for an event page', () => {
    expect(pieSlug('/event/blue-october-austin-f3756f8')).toBe(
      'event-blue-october-austin-f3756f8'
    );
  });

  it('matches the generator for an area page', () => {
    expect(pieSlug('/events-in/spain/catalonia/barcelona')).toBe(
      'events-in-spain-catalonia-barcelona'
    );
  });

  it('matches the generator when a long path is truncated and hashed', () => {
    // 83 characters: 70 slug characters + "-" + the first 8 hex chars of the
    // SHA-1 of the original path.
    expect(
      pieSlug(
        '/event/pediatric-palliative-care-in-africa-research-partnerships-an-stanford-be73ee4'
      )
    ).toBe('event-pediatric-palliative-care-in-africa-research-partnerships-an-sta-dda74774');
  });

  it('ignores surrounding slashes, case and punctuation runs', () => {
    expect(pieSlug('/')).toBe('home');
    expect(pieSlug('/events-in/australia/queensland/mt-coot-tha/')).toBe(
      'events-in-australia-queensland-mt-coot-tha'
    );
  });
});

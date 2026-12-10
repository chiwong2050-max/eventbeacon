import { describe, expect, it } from 'vitest';
import { areaPath, placeSlug } from './events';

describe('placeSlug', () => {
  it('keeps a hyphen that is part of the place name', () => {
    expect(placeSlug('Mt Coot-tha')).toBe('mt-coot-tha');
  });

  it('turns spaces into hyphens and lower-cases the rest', () => {
    expect(placeSlug('New South Wales')).toBe('new-south-wales');
    expect(placeSlug('Carlton')).toBe('carlton');
  });
});

describe('areaPath', () => {
  it('builds the area URL for a suburb whose name contains a hyphen', () => {
    expect(areaPath('Australia', 'Queensland', 'Mt Coot-tha')).toBe(
      '/events-in/australia/queensland/mt-coot-tha'
    );
  });

  it('builds plain area URLs unchanged', () => {
    expect(areaPath('Australia', 'Victoria', 'Carlton')).toBe(
      '/events-in/australia/victoria/carlton'
    );
  });
});

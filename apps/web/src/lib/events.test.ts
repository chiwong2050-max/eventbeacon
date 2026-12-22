import { describe, expect, it } from 'vitest';
import { areaPath, cityRegionLabel, placeSlug, regionLabel } from './events';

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

describe('regionLabel', () => {
  it('uses the English name for a region stored in another language', () => {
    expect(regionLabel('Hollande-Septentrionale')).toBe('North Holland');
    expect(regionLabel('Genève')).toBe('Geneva');
  });

  it('leaves an English region name alone', () => {
    expect(regionLabel('CA')).toBe('CA');
    expect(regionLabel('New South Wales')).toBe('New South Wales');
  });
});

describe('cityRegionLabel', () => {
  it('uses the country when the region repeats the city', () => {
    expect(cityRegionLabel('Genève', 'Genève', 'Switzerland')).toBe('Switzerland');
  });

  it('uses the country for province names visitors do not search', () => {
    expect(cityRegionLabel('Amsterdam', 'Hollande-Septentrionale', 'Netherlands')).toBe(
      'Netherlands'
    );
  });

  it('keeps a short state code', () => {
    expect(cityRegionLabel('Stanford', 'CA', 'United States')).toBe('CA');
  });
});

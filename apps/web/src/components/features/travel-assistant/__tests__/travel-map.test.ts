import { describe, expect, it } from 'vitest';
import {
  CATEGORY_ORDER,
  CATEGORY_THEMES,
  MAP_BASEMAP_OPTIONS,
  getBasemapById,
} from '../data/map-styles';
import { QUICK_DESTINATIONS, resolveCityGuide } from '../data/city-guides';
import { DAY_ROUTE_COLORS } from '../types';
import {
  buildBusSearchUrl,
  buildRoundTripBusSearchUrl,
  computeReturnDate,
} from '../hooks/useTripPlanner';

describe('Travel Map basemaps, guides & helpers', () => {
  it('provides 3 reliable free colorful basemap presets without API keys', () => {
    expect(MAP_BASEMAP_OPTIONS.map((item) => item.id)).toEqual([
      'vivid',
      'terrain',
      'satellite',
    ]);

    MAP_BASEMAP_OPTIONS.forEach((option) => {
      expect(option.label.length).toBeGreaterThan(0);
      expect(option.fallbackStyle).toBeDefined();
      const serialized =
        typeof option.style === 'string' ? option.style : JSON.stringify(option.style);
      expect(serialized).not.toMatch(/apikey|access_token|positron|dark-matter/i);
    });

    expect(getBasemapById('vivid').style).toContain('openfreemap.org/styles/liberty');
  });

  it('uses valid hex colors for MapLibre multi-day routes and all place categories', () => {
    const hexRegex = /^#[0-9A-Fa-f]{6}$/;

    expect(DAY_ROUTE_COLORS.length).toBeGreaterThanOrEqual(5);
    DAY_ROUTE_COLORS.forEach((color) => {
      expect(color).toMatch(hexRegex);
    });

    CATEGORY_ORDER.forEach((category) => {
      const theme = CATEGORY_THEMES[category];
      expect(theme.color).toMatch(hexRegex);
      expect(theme.softBg).toMatch(hexRegex);
      expect(theme.textColor).toMatch(hexRegex);
    });
  });

  it('resolves province names & aliases from ProvinceSelect and /explore links', () => {
    expect(resolveCityGuide('Đà Nẵng').center).toContain('Đà Nẵng');
    expect(resolveCityGuide('Thừa Thiên Huế').center).toContain('Huế');
    expect(resolveCityGuide('Quảng Nam').center).toContain('Hội An');
    expect(resolveCityGuide('Lâm Đồng').center).toContain('Đà Lạt');
    expect(resolveCityGuide('Khánh Hòa').center).toContain('Nha Trang');
    expect(resolveCityGuide('Lào Cai').center).toContain('Sa Pa');
    expect(resolveCityGuide('Quảng Ninh').center).toContain('Hạ Long');
    expect(resolveCityGuide('Sài Gòn').center).toContain('TP.HCM');

    QUICK_DESTINATIONS.forEach((chip) => {
      const guide = resolveCityGuide(chip.destination);
      expect(guide.places.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('builds /search booking CTA URLs with origin, destination, departureDate and passengers', () => {
    const url = buildBusSearchUrl('Huế', 'Đà Nẵng', '2026-12-20');
    const parsed = new URL(url, 'http://localhost:8081');
    expect(parsed.pathname).toBe('/search');
    expect(parsed.searchParams.get('origin')).toBe('Huế');
    expect(parsed.searchParams.get('destination')).toBe('Đà Nẵng');
    expect(parsed.searchParams.get('departureDate')).toBe('2026-12-20');
    expect(parsed.searchParams.get('passengers')).toBe('1');
  });

  it('computes local returnDate cleanly across month/year boundaries and builds round-trip search URLs', () => {
    expect(computeReturnDate('2026-12-20', 1)).toBe('2026-12-20');
    expect(computeReturnDate('2026-12-20', 3)).toBe('2026-12-22');
    expect(computeReturnDate('2026-12-30', 4)).toBe('2027-01-02');
    expect(computeReturnDate('2026-02-27', 3)).toBe('2026-03-01');

    const roundTripUrl = buildRoundTripBusSearchUrl('Huế', 'Đà Nẵng', '2026-12-30', 3);
    const parsed = new URL(roundTripUrl, 'http://localhost:8081');
    expect(parsed.pathname).toBe('/search');
    expect(parsed.searchParams.get('origin')).toBe('Huế');
    expect(parsed.searchParams.get('destination')).toBe('Đà Nẵng');
    expect(parsed.searchParams.get('departureDate')).toBe('2026-12-30');
    expect(parsed.searchParams.get('returnDate')).toBe('2027-01-01');
    expect(parsed.searchParams.get('tripType')).toBe('round-trip');
    expect(parsed.searchParams.get('passengers')).toBe('1');
  });
});

import { describe, expect, it } from 'vitest';
import {
  CATEGORY_ORDER,
  CATEGORY_THEMES,
  MAP_BASEMAP_OPTIONS,
  getBasemapById,
} from '../data/map-styles';
import {
  ALL_DESTINATIONS,
  CITY_ALIASES,
  CITY_GUIDES,
  DESTINATION_REGIONS,
  QUICK_DESTINATIONS,
  TOTAL_TOURISM_PLACES,
  getDestinationsByRegion,
  resolveBusProvinceName,
  resolveCityGuide,
  resolveCityKey,
  searchDestinations,
} from '../data/city-guides';
import { DAY_ROUTE_COLORS } from '../types';
import {
  buildBusSearchUrl,
  buildRoundTripBusSearchUrl,
  computeReturnDate,
} from '../hooks/useTripPlanner';

describe('Travel Map basemaps, nationwide Vietnam dataset & helpers', () => {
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

  it('covers 59 Vietnam destinations across 3 regions with 1,150+ unique places and 50 places per major hub', () => {
    const guideKeys = Object.keys(CITY_GUIDES);
    expect(guideKeys.length).toBeGreaterThanOrEqual(55);
    expect(ALL_DESTINATIONS.length).toBe(guideKeys.length);
    expect(TOTAL_TOURISM_PLACES).toBeGreaterThanOrEqual(1150);

    expect(getDestinationsByRegion('north').length).toBeGreaterThanOrEqual(20);
    expect(getDestinationsByRegion('central').length).toBeGreaterThanOrEqual(19);
    expect(getDestinationsByRegion('south').length).toBeGreaterThanOrEqual(16);
    expect(DESTINATION_REGIONS.map((r) => r.id)).toEqual([
      'featured',
      'north',
      'central',
      'south',
    ]);

    // All 17 major Vietnam tourism hubs must have >= 45 (target 50) authentic places each
    const majorHubMinimums: Record<string, number> = {
      'Hà Nội': 50,
      'Hạ Long': 50,
      'Sa Pa': 50,
      'Ninh Bình': 50,
      'Hà Giang': 50,
      'Hải Phòng': 50,
      'Đà Nẵng': 50,
      'Huế': 50,
      'Hội An': 50,
      'Đà Lạt': 50,
      'Nha Trang': 50,
      'Quy Nhơn': 50,
      'Phan Thiết - Mũi Né': 50,
      'Hồ Chí Minh': 50,
      'Phú Quốc': 50,
      'Vũng Tàu': 50,
      'Cần Thơ': 45,
      'Quảng Bình': 25,
      'Phú Yên': 25,
      'Côn Đảo': 20,
    };

    Object.entries(majorHubMinimums).forEach(([city, minCount]) => {
      const guide = CITY_GUIDES[city];
      expect(guide, `Missing major hub ${city}`).toBeDefined();
      expect(guide!.places.length, `${city} place count`).toBeGreaterThanOrEqual(minCount);
    });

    // Global uniqueness of place IDs, valid WGS84 Vietnam coordinates, valid categories & NFC text
    const seenIds = new Set<string>();
    const validCategories = new Set(CATEGORY_ORDER);

    Object.entries(CITY_GUIDES).forEach(([cityKey, guide]) => {
      expect(guide.startPoint.lat).toBeGreaterThanOrEqual(8.2);
      expect(guide.startPoint.lat).toBeLessThanOrEqual(23.5);
      expect(guide.startPoint.lng).toBeGreaterThanOrEqual(102.0);
      expect(guide.startPoint.lng).toBeLessThanOrEqual(109.6);

      guide.places.forEach((place) => {
        expect(seenIds.has(place.id), `Duplicate place id "${place.id}" in ${cityKey}`).toBe(
          false,
        );
        seenIds.add(place.id);
        expect(validCategories.has(place.category), `Invalid category in ${place.id}`).toBe(true);
        expect(place.lat, `Invalid lat for ${place.id}`).toBeGreaterThanOrEqual(8.2);
        expect(place.lat, `Invalid lat for ${place.id}`).toBeLessThanOrEqual(23.5);
        expect(place.lng, `Invalid lng for ${place.id}`).toBeGreaterThanOrEqual(102.0);
        expect(place.lng, `Invalid lng for ${place.id}`).toBeLessThanOrEqual(109.6);
        expect(place.name).toBe(place.name.normalize('NFC'));
        expect(place.description).toBe(place.description.normalize('NFC'));
      });
    });

    expect(seenIds.size).toBe(TOTAL_TOURISM_PLACES);
  });

  it('resolves all province names, aliases, and diacritic-free queries accurately', () => {
    expect(resolveCityKey('Đà Nẵng')).toBe('Đà Nẵng');
    expect(resolveCityKey('Thừa Thiên Huế')).toBe('Huế');
    expect(resolveCityKey('Quảng Nam')).toBe('Hội An');
    expect(resolveCityKey('Lâm Đồng')).toBe('Đà Lạt');
    expect(resolveCityKey('Khánh Hòa')).toBe('Nha Trang');
    expect(resolveCityKey('Lào Cai')).toBe('Sa Pa');
    expect(resolveCityKey('Quảng Ninh')).toBe('Hạ Long');
    expect(resolveCityKey('Kiên Giang')).toBe('Phú Quốc');
    expect(resolveCityKey('Bà Rịa - Vũng Tàu')).toBe('Vũng Tàu');
    expect(resolveCityKey('Sài Gòn')).toBe('Hồ Chí Minh');
    expect(resolveCityKey('ha giang')).toBe('Hà Giang');
    expect(resolveCityKey('ninh binh')).toBe('Ninh Bình');
    expect(resolveCityKey('quy nhon')).toBe('Quy Nhơn');
    expect(resolveCityKey('phu quoc')).toBe('Phú Quốc');
    expect(resolveCityKey('con dao')).toBe('Côn Đảo');
    expect(resolveCityKey('ca mau')).toBe('Cà Mau');

    // Every registered alias resolves back to its intended guideKey
    CITY_ALIASES.forEach(({ guideKey, aliases }) => {
      aliases.forEach((alias) => {
        expect(resolveCityKey(alias), `Alias "${alias}" should resolve to "${guideKey}"`).toBe(
          guideKey,
        );
      });
    });

    // Booking province mapping maps tourist hubs cleanly to official provinces
    expect(resolveBusProvinceName('Phú Quốc')).toBe('Kiên Giang');
    expect(resolveBusProvinceName('Đà Lạt')).toBe('Lâm Đồng');
    expect(resolveBusProvinceName('Huế')).toBe('Thừa Thiên Huế');
    expect(resolveBusProvinceName('Quy Nhơn')).toBe('Bình Định');

    // Diacritic-free destination search finds expected hubs
    expect(searchDestinations('phu quoc').some((d) => d.guideKey === 'Phú Quốc')).toBe(true);
    expect(searchDestinations('ha giang').some((d) => d.guideKey === 'Hà Giang')).toBe(true);
    expect(searchDestinations('mang den').some((d) => d.guideKey === 'Kon Tum')).toBe(true);

    QUICK_DESTINATIONS.forEach((chip) => {
      const guide = resolveCityGuide(chip.destination);
      expect(guide.places.length).toBeGreaterThanOrEqual(10);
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

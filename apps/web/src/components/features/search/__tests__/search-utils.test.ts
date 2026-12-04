import { describe, expect, it } from 'vitest';
import type { Route } from '@vexeviet/types';
import {
  applySearchFiltersAndSort,
  buildBookingUrl,
  buildGoogleMapsSearchUrl,
  buildSearchUrl,
  clampPassengers,
  compareCalendarDays,
  countActiveSearchFilters,
  formatLocalDateParam,
  getQuickDatePresets,
  getUpcomingWeekendDate,
  parseLocalDateParam,
} from '../searchUtils';

function makeRoute(overrides: Partial<Route> = {}): Route {
  return {
    id: 'route-1',
    operatorId: 'op-1',
    origin: 'TP. Hồ Chí Minh',
    destination: 'Đà Lạt',
    departureTime: '08:00',
    arrivalTime: '14:30',
    duration: 390,
    price: 300000,
    availableSeats: 20,
    totalSeats: 34,
    busType: 'SLEEPER_BUS',
    amenities: ['WiFi', 'Air Conditioning'],
    status: 'ACTIVE',
    pickupPoints: [],
    dropoffPoints: [],
    operator: {
      id: 'op-1',
      name: 'Phương Trang',
      rating: 4.6,
      reviewCount: 120,
    },
    ...overrides,
  };
}

describe('searchUtils (Phase 1 D1–D4)', () => {
  it('computes quick date presets and upcoming weekend accurately', () => {
    // Wednesday 2026-06-10 -> Saturday 2026-06-13
    const wed = new Date(2026, 5, 10);
    const presets = getQuickDatePresets(wed);
    expect(formatLocalDateParam(presets[0]!.date)).toBe('2026-06-10');
    expect(formatLocalDateParam(presets[1]!.date)).toBe('2026-06-11');
    expect(formatLocalDateParam(presets[2]!.date)).toBe('2026-06-13');

    // Saturday stays same day; Sunday rolls to next Saturday
    const sat = new Date(2026, 5, 13);
    expect(formatLocalDateParam(getUpcomingWeekendDate(sat))).toBe('2026-06-13');
    const sun = new Date(2026, 5, 14);
    expect(formatLocalDateParam(getUpcomingWeekendDate(sun))).toBe('2026-06-20');
  });

  it('compares calendar days ignoring time-of-day (allowing same-day round-trip)', () => {
    const dep = new Date(2026, 5, 15, 22, 0);
    const sameDayReturn = new Date(2026, 5, 15, 8, 0);
    const nextDayReturn = new Date(2026, 5, 16, 6, 0);
    const prevDay = new Date(2026, 5, 14, 23, 59);

    expect(compareCalendarDays(sameDayReturn, dep)).toBe(0);
    expect(compareCalendarDays(nextDayReturn, dep)).toBe(1);
    expect(compareCalendarDays(prevDay, dep)).toBe(-1);
    expect(parseLocalDateParam('2026-02-31')).toBeUndefined();
  });

  it('clamps passengers strictly to 1–5 matching seat selection limit', () => {
    expect(clampPassengers(0)).toBe(1);
    expect(clampPassengers(-3)).toBe(1);
    expect(clampPassengers(3)).toBe(3);
    expect(clampPassengers(9)).toBe(5);
    expect(clampPassengers('invalid')).toBe(1);
    expect(clampPassengers('4')).toBe(4);
  });

  it('builds round-trip search and booking URLs carrying passengers & returnDate', () => {
    const searchUrl = buildSearchUrl({
      origin: 'Hà Nội',
      destination: 'Sa Pa',
      departureDate: new Date(2026, 6, 1),
      returnDate: new Date(2026, 6, 4),
      tripType: 'round-trip',
      passengers: 3,
    });
    expect(searchUrl).toContain('origin=H%C3%A0+N%E1%BB%99i');
    expect(searchUrl).toContain('departureDate=2026-07-01');
    expect(searchUrl).toContain('returnDate=2026-07-04');
    expect(searchUrl).toContain('tripType=round-trip');
    expect(searchUrl).toContain('passengers=3');

    const bookingUrl = buildBookingUrl({
      routeId: 'r-123',
      departureDate: '2026-07-01',
      returnDate: '2026-07-04',
      passengers: 3,
      tripType: 'round-trip',
    });
    expect(bookingUrl).toBe(
      '/booking/r-123?date=2026-07-01&departureDate=2026-07-01&passengers=3&returnDate=2026-07-04&tripType=round-trip'
    );
  });

  it('filters by multi-select time slots, operators, rating 4★+, and bus type', () => {
    const routes: Route[] = [
      makeRoute({
        id: 'r1',
        departureTime: '05:30',
        price: 250000,
        busType: 'SLEEPER_BUS',
        operator: { id: 'op-1', name: 'Phương Trang', rating: 4.7 },
      }),
      makeRoute({
        id: 'r2',
        departureTime: '14:00',
        price: 380000,
        busType: 'LIMOUSINE',
        operator: { id: 'op-2', name: 'Thành Bưởi', rating: 3.8 },
      }),
      makeRoute({
        id: 'r3',
        departureTime: '22:00',
        price: 320000,
        busType: 'SLEEPER',
        operator: { id: 'op-1', name: 'Phương Trang', rating: 4.7 },
      }),
    ];

    // Multi-select time slots: early-morning + evening
    const multiSlot = applySearchFiltersAndSort(
      routes,
      { departureTimeSlots: ['early-morning', 'evening'] },
      'price',
      'asc'
    );
    expect(multiSlot.map((r) => r.id)).toEqual(['r1', 'r3']);

    // Rating 4★+ filters out Thành Bưởi (3.8)
    const highRated = applySearchFiltersAndSort(routes, { minRating: 4 }, 'price', 'asc');
    expect(highRated.map((r) => r.id)).toEqual(['r1', 'r3']);

    // Operator filter
    const byOperator = applySearchFiltersAndSort(
      routes,
      { operators: ['Thành Bưởi'] },
      'price',
      'asc'
    );
    expect(byOperator.map((r) => r.id)).toEqual(['r2']);

    // Bus type SLEEPER matches SLEEPER_BUS too
    const sleepers = applySearchFiltersAndSort(
      routes,
      { busTypes: ['SLEEPER'] },
      'price',
      'asc'
    );
    expect(sleepers.map((r) => r.id)).toEqual(['r1', 'r3']);
  });

  it('counts active filters accurately as 0 when filters are empty', () => {
    expect(countActiveSearchFilters({})).toBe(0);
    expect(
      countActiveSearchFilters({
        minPrice: 0,
        maxPrice: 2000000,
        busTypes: [],
        departureTimeSlots: [],
        operators: [],
        amenities: [],
      })
    ).toBe(0);

    expect(
      countActiveSearchFilters({
        minPrice: 200000,
        departureTimeSlots: ['morning', 'evening'],
        operators: ['Phương Trang'],
        minRating: 4,
      })
    ).toBe(5);
  });

  it('builds Google Maps search URL for pickup/dropoff points', () => {
    const url = buildGoogleMapsSearchUrl('Bến xe Miền Đông Mới', '501 Hoàng Hữu Nam', 'TP. Hồ Chí Minh');
    expect(url.startsWith('https://www.google.com/maps/search/?api=1&query=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('Bến xe Miền Đông Mới, 501 Hoàng Hữu Nam, TP. Hồ Chí Minh');
  });
});

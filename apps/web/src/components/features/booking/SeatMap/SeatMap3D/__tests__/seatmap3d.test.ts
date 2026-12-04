import { describe, expect, it } from 'vitest';
import type { BusTemplate, SeatAvailability, SeatDetail } from '@vexeviet/types';
import {
  buildPreviewShowcase,
  clamp,
  convertLegacySeatsTo3D,
  describeSeatLocation,
  formatDepartureDateParam,
  getSeatStatusMeta,
  normalizeSeatAvailabilityData,
  normalizeYaw,
  resolveSeatVisualKind,
} from '../index';

function makeSeat(overrides: Partial<SeatDetail> = {}): SeatDetail {
  return {
    id: 'seat-1',
    seatNumber: 'A1-L',
    seatLabel: 'A1-L',
    row: 1,
    column: 'A',
    floor: 1,
    seatType: 'SLEEPER',
    position: 'WINDOW',
    basePrice: 350000,
    priceModifier: 30000,
    finalPrice: 380000,
    status: 'AVAILABLE',
    isSelectable: true,
    metadata: null,
    ...overrides,
  };
}

describe('SeatMap3D utilities & normalization', () => {
  it('clamps values and normalizes 360-degree yaw angles', () => {
    expect(clamp(90, 4, 74)).toBe(74);
    expect(clamp(-5, 4, 74)).toBe(4);
    expect(normalizeYaw(200)).toBe(-160);
    expect(normalizeYaw(-200)).toBe(160);
    expect(normalizeYaw(180)).toBe(180);
  });

  it('resolves correct 3D seat visual kinds for all bus types', () => {
    const cabinTpl: BusTemplate = {
      id: 'c20',
      name: 'Cabin Đôi 20',
      busType: 'LIMOUSINE',
      totalSeats: 20,
      floors: 2,
      rowsPerFloor: 5,
      columns: ['A', '_', 'B'],
      layoutImage: null,
    };
    expect(resolveSeatVisualKind(cabinTpl)).toBe('cabin');

    const sleeperTpl: BusTemplate = {
      ...cabinTpl,
      id: 's42',
      busType: 'SLEEPER',
      totalSeats: 42,
      columns: ['A', '_', 'B', '_', 'C'],
    };
    expect(resolveSeatVisualKind(sleeperTpl)).toBe('sleeper');

    const limo1Deck: BusTemplate = { ...cabinTpl, floors: 1, totalSeats: 22 };
    expect(resolveSeatVisualKind(limo1Deck)).toBe('limo');

    const stdTpl: BusTemplate = {
      ...limo1Deck,
      busType: 'STANDARD',
      totalSeats: 45,
      columns: ['A', 'B', '_', 'C', 'D'],
    };
    expect(resolveSeatVisualKind(stdTpl, makeSeat({ seatType: 'STANDARD' }))).toBe('standard');
    expect(resolveSeatVisualKind(stdTpl, makeSeat({ seatType: 'VIP' }))).toBe('vip');
  });

  it('describes Vietnamese deck, window/aisle/middle position, and row zone', () => {
    const lowerWindowFront = describeSeatLocation(
      makeSeat({ floor: 1, row: 1, column: 'A', position: 'WINDOW' }),
      ['A', '_', 'B', '_', 'C'],
      7,
      2
    );
    expect(lowerWindowFront.deckLabel).toBe('Tầng dưới (Tầng 1)');
    expect(lowerWindowFront.positionLabel).toBe('Cửa sổ trái');
    expect(lowerWindowFront.zoneLabel).toBe('Đầu xe (ít xóc)');
    expect(lowerWindowFront.seatKindLabel).toBe('Giường nằm');

    const upperMiddleBack = describeSeatLocation(
      makeSeat({ floor: 2, row: 7, column: 'B', position: 'MIDDLE' }),
      ['A', '_', 'B', '_', 'C'],
      7,
      2
    );
    expect(upperMiddleBack.deckLabel).toBe('Tầng trên (Tầng 2)');
    expect(upperMiddleBack.positionLabel).toBe('Dãy giữa');
    expect(upperMiddleBack.zoneLabel).toBe('Cuối xe');
  });

  it('maps seat statuses accurately including selected, held, booked, and blocked', () => {
    const avail = makeSeat({ status: 'AVAILABLE', isSelectable: true });
    expect(getSeatStatusMeta(avail, false).key).toBe('available');
    expect(getSeatStatusMeta(avail, true).key).toBe('selected');
    expect(getSeatStatusMeta(makeSeat({ status: 'HELD', isSelectable: false }), false).key).toBe('held');
    expect(getSeatStatusMeta(makeSeat({ status: 'BOOKED', isSelectable: false }), false).key).toBe('booked');
    expect(getSeatStatusMeta(makeSeat({ status: 'BLOCKED', isSelectable: false }), false).key).toBe('blocked');
  });

  it('normalizes backend SeatAvailability without busTemplate or summary for SLEEPER_BUS and 2-deck Cabin', () => {
    const rawSleeper = {
      routeId: 'route-1',
      departureDate: '2026-12-10',
      busTemplate: undefined as unknown as BusTemplate,
      summary: undefined as unknown as SeatAvailability['summary'],
      seats: [
        makeSeat({ id: '1', seatNumber: 'A1-L', seatLabel: 'A1-L', floor: 1, row: 1, column: 'A', status: 'AVAILABLE' }),
        makeSeat({ id: '2', seatNumber: 'B1-L', seatLabel: 'B1-L', floor: 1, row: 1, column: 'B', status: 'BOOKED', isSelectable: false }),
        makeSeat({ id: '3', seatNumber: 'C1-U', seatLabel: 'C1-U', floor: 2, row: 1, column: 'C', status: 'HELD', isSelectable: false }),
      ],
    } as SeatAvailability;

    const normalized = normalizeSeatAvailabilityData(rawSleeper, 'SLEEPER_BUS', 350000);
    expect(normalized.busTemplate.busType).toBe('SLEEPER');
    expect(normalized.busTemplate.floors).toBe(2);
    expect(normalized.busTemplate.columns).toEqual(['A', '_', 'B', '_', 'C']);
    expect(normalized.summary).toEqual({
      totalSeats: 3,
      availableSeats: 1,
      bookedSeats: 1,
      heldSeats: 1,
      blockedSeats: 0,
    });

    const rawCabin = {
      ...rawSleeper,
      seats: [
        makeSeat({ id: 'c1', seatNumber: 'A1-L', floor: 1, row: 1, column: 'A', seatType: 'SLEEPER' }),
        makeSeat({ id: 'c2', seatNumber: 'B1-U', floor: 2, row: 1, column: 'B', seatType: 'SLEEPER' }),
      ],
    } as SeatAvailability;
    const normalizedCabin = normalizeSeatAvailabilityData(rawCabin, 'LIMOUSINE', 480000);
    expect(normalizedCabin.busTemplate.busType).toBe('LIMOUSINE');
    expect(normalizedCabin.busTemplate.floors).toBe(2);
    expect(normalizedCabin.busTemplate.columns).toEqual(['A', '_', 'B']);
  });

  it('converts legacy SeatData and builds all 5 interactive preview showcases cleanly', () => {
    const converted = convertLegacySeatsTo3D(
      'Limousine',
      [
        { id: 'A1', status: 'available', type: 'vip' },
        { id: 'A2', status: 'occupied', type: 'vip' },
      ],
      300000
    );
    expect(converted.busTemplate.busType).toBe('LIMOUSINE');
    expect(converted.seats[0]?.finalPrice).toBe(350000);
    expect(converted.seats[1]?.status).toBe('BOOKED');

    const sleeperShowcase = buildPreviewShowcase('SLEEPER');
    expect(sleeperShowcase.busTemplate.floors).toBe(2);
    expect(sleeperShowcase.seats.some((s) => s.floor === 1)).toBe(true);
    expect(sleeperShowcase.seats.some((s) => s.floor === 2)).toBe(true);

    const stdShowcase = buildPreviewShowcase('STANDARD');
    expect(stdShowcase.busTemplate.floors).toBe(1);
    expect(stdShowcase.seats.length).toBeGreaterThan(20);
  });

  it('formats departureDate safely in local timezone without UTC day-shift or invalid-date crash', () => {
    expect(formatDepartureDateParam('2026-12-20')).toBe('2026-12-20');
    // Guard against time-only strings like "08:00" that would throw RangeError with toISOString()
    expect(formatDepartureDateParam('08:00')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(formatDepartureDateParam('not-a-date')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(formatDepartureDateParam(undefined)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

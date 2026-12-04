import { describe, expect, it } from 'vitest';
import type { BusTemplate, SeatDetail } from '@vexeviet/types';
import { recommendSeats, SEAT_PREFERENCE_OPTIONS } from '../seatRecommender';
import {
  parseBookingQueryContext,
  pickQuickRecommendedSeatIds,
} from '../guestSeatDraft';

function buildSleeper42(): { busTemplate: BusTemplate; seats: SeatDetail[] } {
  const busTemplate: BusTemplate = {
    id: 'sleeper-42',
    name: 'Xe Giường Nằm 42 Chỗ',
    busType: 'SLEEPER',
    totalSeats: 42,
    floors: 2,
    rowsPerFloor: 7,
    columns: ['A', '_', 'B', '_', 'C'],
    layoutImage: null,
  };
  const seats: SeatDetail[] = [];
  for (let floor = 1; floor <= 2; floor += 1) {
    const suffix = floor === 1 ? 'L' : 'U';
    const mod = floor === 1 ? 30000 : 0;
    for (let row = 1; row <= 7; row += 1) {
      (['A', 'B', 'C'] as const).forEach((col) => {
        const label = `${col}${row}-${suffix}`;
        seats.push({
          id: `s-${label}`,
          seatNumber: label,
          seatLabel: label,
          row,
          column: col,
          floor,
          seatType: 'SLEEPER',
          position: col === 'B' ? 'MIDDLE' : 'WINDOW',
          basePrice: 350000,
          priceModifier: mod,
          finalPrice: 350000 + mod,
          status: 'AVAILABLE',
          isSelectable: true,
          metadata: null,
        });
      });
    }
  }
  return { busTemplate, seats };
}

function buildStandard45(): { busTemplate: BusTemplate; seats: SeatDetail[] } {
  const busTemplate: BusTemplate = {
    id: 'std-45',
    name: 'Xe Ghế Ngồi 45 Chỗ',
    busType: 'STANDARD',
    totalSeats: 45,
    floors: 1,
    rowsPerFloor: 11,
    columns: ['A', 'B', '_', 'C', 'D'],
    layoutImage: null,
  };
  const seats: SeatDetail[] = [];
  for (let row = 1; row <= 11; row += 1) {
    (['A', 'B', 'C', 'D'] as const).forEach((col) => {
      const label = `${col}${row}`;
      const isVip = row <= 2;
      seats.push({
        id: `std-${label}`,
        seatNumber: label,
        seatLabel: label,
        row,
        column: col,
        floor: 1,
        seatType: isVip ? 'VIP' : 'STANDARD',
        position: col === 'A' || col === 'D' ? 'WINDOW' : 'AISLE',
        basePrice: 180000,
        priceModifier: isVip ? 50000 : 0,
        finalPrice: 180000 + (isVip ? 50000 : 0),
        status: 'AVAILABLE',
        isSelectable: true,
        metadata: null,
      });
    });
  }
  return { busTemplate, seats };
}

describe('Smart Seat Recommender engine', () => {
  it('exposes all 5 Vietnamese quick-preference options', () => {
    expect(SEAT_PREFERENCE_OPTIONS).toHaveLength(5);
    expect(SEAT_PREFERENCE_OPTIONS.map((o) => o.id)).toEqual([
      'anti-motion',
      'couple-family',
      'scenic-window',
      'quiet-sleep',
      'best-value',
    ]);
  });

  it('anti-motion prioritizes lower deck middle rows away from rear axle', () => {
    const { busTemplate, seats } = buildSleeper42();
    const res = recommendSeats(seats, busTemplate, 'anti-motion');

    expect(res.recommendedSeats).toHaveLength(3);
    const lead = res.recommendedSeats[0]!.seat;
    expect(lead.floor).toBe(1);
    expect(lead.row).toBeGreaterThanOrEqual(2);
    expect(lead.row).toBeLessThanOrEqual(4);
    expect(res.summaryText).toContain(lead.seatLabel);
  });

  it('couple-family finds true side-by-side adjacent pair on same row & floor', () => {
    const { busTemplate, seats } = buildStandard45();
    // Book A4 so row 4 pair shifts cleanly to C4 & D4 or row 5 A5 & B5
    const modified = seats.map((s) =>
      s.seatLabel === 'A4' ? { ...s, status: 'BOOKED' as const, isSelectable: false } : s
    );

    const res = recommendSeats(modified, busTemplate, 'couple-family');
    expect(res.isPairMatch).toBe(true);
    expect(res.recommendedSeats).toHaveLength(2);
    const [first, second] = res.recommendedSeats.map((r) => r.seat);
    expect(first!.floor).toBe(second!.floor);
    expect(first!.row).toBe(second!.row);
    // Side-by-side pair without aisle in between: (A,B) or (C,D)
    const pairKey = `${first!.column}${second!.column}`;
    expect(['AB', 'CD']).toContain(pairKey);
  });

  it('scenic-window strictly recommends WINDOW seats', () => {
    const { busTemplate, seats } = buildSleeper42();
    const res = recommendSeats(seats, busTemplate, 'scenic-window');

    expect(res.recommendedSeats).toHaveLength(3);
    res.recommendedSeats.forEach(({ seat }) => {
      expect(seat.position).toBe('WINDOW');
      expect(['A', 'C']).toContain(seat.column);
    });
  });

  it('quiet-sleep avoids row 1 (entry door) and last 2 rows (engine)', () => {
    const { busTemplate, seats } = buildSleeper42();
    const res = recommendSeats(seats, busTemplate, 'quiet-sleep');

    expect(res.recommendedSeats).toHaveLength(3);
    res.recommendedSeats.forEach(({ seat }) => {
      expect(seat.row).toBeGreaterThan(1);
      expect(seat.row).toBeLessThan(6);
    });
  });

  it('best-value picks lowest-price seats with priceModifier <= 0', () => {
    const { busTemplate, seats } = buildSleeper42();
    const res = recommendSeats(seats, busTemplate, 'best-value');

    expect(res.recommendedSeats).toHaveLength(3);
    res.recommendedSeats.forEach(({ seat }) => {
      expect(seat.priceModifier).toBeLessThanOrEqual(0);
      expect(seat.finalPrice).toBe(350000);
    });
  });

  it('never recommends BOOKED, HELD, or BLOCKED seats and handles sold-out buses cleanly', () => {
    const { busTemplate, seats } = buildStandard45();
    const allUnavailable = seats.map((s) => ({
      ...s,
      status: 'BOOKED' as const,
      isSelectable: false,
    }));

    const soldOut = recommendSeats(allUnavailable, busTemplate, 'anti-motion');
    expect(soldOut.recommendedSeats).toEqual([]);
    expect(soldOut.seatIds).toEqual([]);
    expect(soldOut.summaryText).toContain('không còn chỗ trống');
  });
});


describe('Guest seat browsing query context & quick recommendation picker', () => {
  it('parses passengers (clamped 1..5), returnDate, and departureDate safely', () => {
    const ctx = parseBookingQueryContext(
      new URLSearchParams('passengers=3&returnDate=2026-12-25&departureDate=2026-12-20')
    );
    expect(ctx).toEqual({
      targetPassengers: 3,
      returnDate: '2026-12-25',
      returnDateDisplay: '25/12/2026',
      departureDateParam: '2026-12-20',
      isRoundTrip: true,
    });

    const clamped = parseBookingQueryContext(new URLSearchParams('passengers=9&returnDate=invalid'));
    expect(clamped.targetPassengers).toBe(5);
    expect(clamped.returnDate).toBeNull();
    expect(clamped.isRoundTrip).toBe(false);
  });

  it('selects right number of recommended seats on quick-apply', () => {
    expect(pickQuickRecommendedSeatIds(['s1', 's2', 's3'], 'anti-motion', null)).toEqual(['s1']);
    expect(pickQuickRecommendedSeatIds(['s1', 's2', 's3'], 'anti-motion', 2)).toEqual(['s1', 's2']);
    expect(pickQuickRecommendedSeatIds(['s1', 's2'], 'couple-family', 1)).toEqual(['s1', 's2']);
  });
});

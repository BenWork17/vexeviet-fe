import { describe, expect, it } from 'vitest';
import {
  buildRebookUrl,
  classifyTripTab,
  computeRefundPolicy,
  matchesTripSearch,
  normalizeTripBooking,
  tripBookingToOfflineTickets,
} from '../tripHubUtils';

describe('tripHubUtils (Phase 1 R1 + R2)', () => {
  const fixedNow = new Date('2026-06-15T10:00:00.000Z');

  it('normalizes backend booking DTO shapes cleanly', () => {
    const normalized = normalizeTripBooking({
      bookingId: 'bk-101',
      bookingCode: 'VXV9988',
      status: 'CONFIRMED',
      totalAmount: 640000,
      seats: ['A1', 'A2'],
      route: {
        id: 'route-55',
        origin: 'TP. Hồ Chí Minh',
        destination: 'Đà Lạt',
        departureTime: '2026-06-18T14:00:00.000Z',
        duration: 390,
        busType: 'LIMOUSINE',
        operator: { id: 'op-1', name: 'VeXeViet Express' },
      },
    });

    expect(normalized.id).toBe('bk-101');
    expect(normalized.bookingCode).toBe('VXV9988');
    expect(normalized.totalPrice).toBe(640000);
    expect(normalized.route.from).toBe('TP. Hồ Chí Minh');
    expect(normalized.route.to).toBe('Đà Lạt');
    expect(normalized.route.duration).toBe('6h 30m');
    expect(normalized.passengers).toHaveLength(2);
    expect(normalized.passengers[0]?.seatNumber).toBe('A1');
  });

  it('classifies bookings into upcoming, pending, completed, and cancelled tabs', () => {
    const upcoming = normalizeTripBooking({
      id: '1',
      status: 'CONFIRMED',
      route: { departureTime: '2026-06-20T10:00:00.000Z' },
    });
    const pastConfirmed = normalizeTripBooking({
      id: '2',
      status: 'CONFIRMED',
      route: { departureTime: '2026-06-10T10:00:00.000Z' },
    });
    const pending = normalizeTripBooking({ id: '3', status: 'PENDING' });
    const cancelled = normalizeTripBooking({ id: '4', status: 'CANCELLED' });
    const completed = normalizeTripBooking({ id: '5', status: 'COMPLETED' });

    expect(classifyTripTab(upcoming, fixedNow)).toBe('upcoming');
    expect(classifyTripTab(pastConfirmed, fixedNow)).toBe('completed');
    expect(classifyTripTab(pending, fixedNow)).toBe('pending');
    expect(classifyTripTab(cancelled, fixedNow)).toBe('cancelled');
    expect(classifyTripTab(completed, fixedNow)).toBe('completed');
  });

  it('computes unified refund tiers (>24h: 100% | 12-24h: 50% | <12h: 0%)', () => {
    // 36h before departure -> 100%
    const gt24 = normalizeTripBooking({
      id: 'b1',
      status: 'CONFIRMED',
      totalPrice: 400000,
      route: { departureTime: '2026-06-16T22:00:00.000Z' },
    });
    const p1 = computeRefundPolicy(gt24, fixedNow);
    expect(p1.canCancel).toBe(true);
    expect(p1.tier).toBe('full');
    expect(p1.refundPercent).toBe(100);
    expect(p1.estimatedRefundAmount).toBe(400000);

    // 18h before departure -> 50%
    const mid18 = normalizeTripBooking({
      id: 'b2',
      status: 'CONFIRMED',
      totalPrice: 400000,
      route: { departureTime: '2026-06-16T04:00:00.000Z' },
    });
    const p2 = computeRefundPolicy(mid18, fixedNow);
    expect(p2.canCancel).toBe(true);
    expect(p2.tier).toBe('half');
    expect(p2.refundPercent).toBe(50);
    expect(p2.estimatedRefundAmount).toBe(200000);

    // 6h before departure -> 0%
    const lt12 = normalizeTripBooking({
      id: 'b3',
      status: 'CONFIRMED',
      totalPrice: 400000,
      route: { departureTime: '2026-06-15T16:00:00.000Z' },
    });
    const p3 = computeRefundPolicy(lt12, fixedNow);
    expect(p3.canCancel).toBe(true);
    expect(p3.tier).toBe('none');
    expect(p3.refundPercent).toBe(0);
    expect(p3.estimatedRefundAmount).toBe(0);

    // PENDING -> free cancel
    const pending = normalizeTripBooking({ id: 'b4', status: 'PENDING', totalPrice: 300000 });
    const p4 = computeRefundPolicy(pending, fixedNow);
    expect(p4.canCancel).toBe(true);
    expect(p4.tier).toBe('pending-free');

    // Past departure -> cannot cancel
    const past = normalizeTripBooking({
      id: 'b5',
      status: 'CONFIRMED',
      totalPrice: 400000,
      route: { departureTime: '2026-06-15T08:00:00.000Z' },
    });
    expect(computeRefundPolicy(past, fixedNow).canCancel).toBe(false);
  });

  it('matches booking search query across code, route, operator, and seats', () => {
    const booking = normalizeTripBooking({
      id: 'bk-1',
      bookingCode: 'VXV2026ABC',
      status: 'CONFIRMED',
      seats: ['B12'],
      route: {
        origin: 'Đà Nẵng',
        destination: 'Huế',
        operator: { name: 'Hải Vân Limousine' },
      },
    });

    expect(matchesTripSearch(booking, 'VXV2026')).toBe(true);
    expect(matchesTripSearch(booking, 'huế')).toBe(true);
    expect(matchesTripSearch(booking, 'hải vân')).toBe(true);
    expect(matchesTripSearch(booking, 'b12')).toBe(true);
    expect(matchesTripSearch(booking, 'Cần Thơ')).toBe(false);
  });

  it('builds 1-click re-book URL and generates offline QR ticket records', () => {
    const booking = normalizeTripBooking({
      id: 'bk-77',
      bookingCode: 'VXV7788',
      status: 'CONFIRMED',
      totalPrice: 320000,
      seats: ['A1', 'A2'],
      route: {
        origin: 'TP. Hồ Chí Minh',
        destination: 'Nha Trang',
        departureTime: '2026-06-20T21:00:00.000Z',
      },
    });

    const rebook = buildRebookUrl(booking, new Date(2026, 5, 15));
    expect(rebook).toContain('/search?');
    expect(rebook).toContain('departureDate=2026-06-16');
    expect(rebook).toContain('passengers=2');

    const offlineTickets = tripBookingToOfflineTickets(booking);
    expect(offlineTickets).toHaveLength(2);
    expect(offlineTickets[0]?.bookingCode).toBe('VXV7788');
    expect(offlineTickets[0]?.qrCode.bookingCode).toBe('VXV7788');
    expect(offlineTickets[1]?.passenger.seatNumber).toBe('A2');
  });
});

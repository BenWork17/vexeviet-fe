import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Booking, Route } from '@vexeviet/types';
import type { BookingDetails } from '@/types/booking';
import { TicketCard } from '../TicketCard';
import {
  extractTicketViewModel,
  formatBusTypeLabel,
  formatLocalDateYmd,
  formatTicketDate,
  formatTicketDateTime,
  formatTicketTime,
  formatTripDuration,
  isUuid,
  resolveStopPoint,
} from '../ticket-utils';
import {
  buildPickupDirectionsUrl,
  buildReturnTripSearchUrl,
  generateTicketIcsContent,
} from '../ticket-actions';

describe('ticket-utils formatting and trip info mapping', () => {
  it('validates UUID vs booking code accurately', () => {
    expect(isUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isUuid('VXV892041')).toBe(false);
    expect(isUuid('undefined')).toBe(false);
  });

  it('never renders Invalid Date on empty, invalid, or time-only values', () => {
    expect(formatTicketDate('')).toBe('Đang cập nhật');
    expect(formatTicketDate('not-a-date')).toBe('Đang cập nhật');
    expect(formatTicketDate('08:30')).toBe('Đang cập nhật');
    expect(formatTicketTime('')).toBe('Đang cập nhật');
    expect(formatTicketTime('08:30')).toBe('08:30');
    expect(formatTicketTime('2026-05-10')).toBe('Đang cập nhật');
    expect(formatTicketDateTime('')).toBe('Đang cập nhật');
    expect(formatTicketDateTime('08:30')).toBe('08:30');
    expect(formatTicketDateTime('invalid')).toBe('Đang cập nhật');
  });

  it('preserves local calendar date without UTC -1 day shift for early-morning VN timestamps', () => {
    // 01:30 local time should always keep the same local YYYY-MM-DD
    const localEarlyMorning = new Date(2026, 4, 10, 1, 30, 0);
    expect(formatLocalDateYmd(localEarlyMorning)).toBe('2026-05-10');
    expect(formatLocalDateYmd('2026-05-10')).toBe('2026-05-10');
    expect(formatLocalDateYmd('invalid-date', false)).toBe('');
  });

  it('formats bus types and trip durations cleanly in Vietnamese', () => {
    expect(formatBusTypeLabel('STANDARD')).toBe('Ghế ngồi tiêu chuẩn');
    expect(formatBusTypeLabel('VIP')).toBe('Ghế VIP');
    expect(formatBusTypeLabel('LIMOUSINE')).toBe('Limousine');
    expect(formatBusTypeLabel('SLEEPER')).toBe('Giường nằm');
    expect(formatBusTypeLabel('SLEEPER_BUS')).toBe('Giường nằm');
    expect(formatBusTypeLabel('')).toBe('Xe khách');

    expect(formatTripDuration(390)).toBe('6 giờ 30 phút');
    expect(formatTripDuration(120)).toBe('2 giờ');
    expect(formatTripDuration(45)).toBe('45 phút');
    expect(formatTripDuration('5h 15m')).toBe('5 giờ 15 phút');
    expect(
      formatTripDuration(0, '2026-05-10T08:00:00Z', '2026-05-10T11:45:00Z')
    ).toBe('3 giờ 45 phút');
    expect(formatTripDuration('N/A')).toBeNull();
  });

  it('resolves pickup/dropoff points by ID, synthetic ID, index, and fallback', () => {
    const points = [
      { id: 'pt-a', time: '07:30', location: 'Bến xe Miền Đông', address: '292 Đinh Bộ Lĩnh' },
      { id: 'pt-b', time: '08:00', location: 'Ngã tư Thủ Đức', address: 'Xa lộ Hà Nội' },
    ];

    expect(resolveStopPoint('pt-b', points)).toEqual({
      location: 'Ngã tư Thủ Đức',
      time: '08:00',
      address: 'Xa lộ Hà Nội',
    });
    expect(resolveStopPoint('p1', points)?.location).toBe('Bến xe Miền Đông');
    expect(resolveStopPoint('1', points)?.location).toBe('Ngã tư Thủ Đức');
    expect(resolveStopPoint('unknown', [], 'Bến xe Đà Lạt')).toEqual({
      location: 'Bến xe Đà Lạt',
    });
  });

  it('maps backend Booking + Route enrichment into complete TicketViewModel with all passengers', () => {
    const booking: Booking = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      bookingId: '550e8400-e29b-41d4-a716-446655440000',
      bookingCode: 'VXV892041',
      userId: 'u-1',
      routeId: 'route-1',
      departureDate: '2026-05-10',
      status: 'COMPLETED',
      totalAmount: 1280000,
      totalPrice: {
        amount: 1280000,
        currency: 'VND',
        breakdown: { tickets: 1200000, serviceFee: 80000, discount: 0, total: 1280000 },
      },
      passengers: [
        { firstName: 'An', lastName: 'Nguyễn', seatNumber: 'A1' },
        { firstName: 'Bình', lastName: 'Nguyễn', seatNumber: 'A2' },
        { firstName: 'Chi', lastName: 'Trần', seatNumber: 'A3' },
        { firstName: 'Dũng', lastName: 'Lê', seatNumber: 'A4' },
      ],
      seats: ['A1', 'A2', 'A3', 'A4'],
      pickupPointId: 'p2',
      dropoffPointId: 'd1',
      contactInfo: { email: 'khach@vexeviet.vn', phone: '0901234567' },
      paymentDeadline: '2026-05-01T10:15:00.000Z',
      createdAt: '2026-05-01T10:00:00.000Z',
      route: {
        id: 'route-1',
        operatorId: 'op-1',
        origin: 'TP. Hồ Chí Minh',
        destination: 'Đà Lạt',
        departureLocation: 'Bến xe Miền Đông',
        arrivalLocation: 'Bến xe Đà Lạt',
        departureTime: '2026-05-10T08:00:00.000Z',
        arrivalTime: '2026-05-10T14:30:00.000Z',
        duration: 390,
        price: 300000,
        availableSeats: 20,
        totalSeats: 34,
        busType: 'SLEEPER',
        licensePlate: '51B-999.88',
        amenities: [],
        status: 'ACTIVE',
        pickupPoints: [],
        dropoffPoints: [],
        operator: { id: 'op-1', name: 'Phương Trang' },
      },
    };

    const routeDetail: Route = {
      ...booking.route!,
      pickupPoints: [
        { id: 'pk-1', time: '07:30', location: 'Bến xe Miền Đông', address: 'Bình Thạnh' },
        { id: 'pk-2', time: '08:00', location: 'Văn phòng Hàng Xanh', address: '486 Điện Biên Phủ' },
      ],
      dropoffPoints: [
        { id: 'dp-1', time: '14:30', location: 'Bến xe Liên tỉnh Đà Lạt', address: '01 Tô Hiến Thành' },
      ],
    };

    const vm = extractTicketViewModel(booking, routeDetail);

    expect(vm.statusTone).toBe('confirmed');
    expect(vm.statusLabel).toBe('Hoàn thành');
    expect(vm.operatorName).toBe('Phương Trang');
    expect(vm.origin).toBe('TP. Hồ Chí Minh');
    expect(vm.destination).toBe('Đà Lạt');
    expect(vm.durationText).toBe('6 giờ 30 phút');
    expect(vm.busTypeLabel).toBe('Giường nằm');
    expect(vm.licensePlate).toBe('51B-999.88');
    expect(vm.pickupPoint?.location).toBe('Văn phòng Hàng Xanh');
    expect(vm.dropoffPoint?.location).toBe('Bến xe Liên tỉnh Đà Lạt');
    expect(vm.passengers).toHaveLength(4);
    expect(vm.passengers[3]?.fullName).toBe('Lê Dũng');
    expect(vm.totalAmount).toBe(1280000);
  });

  it('renders TicketCard with complete trip info and never outputs Invalid Date, NaN, or null when passengers are empty', () => {
    const partialBooking: Booking = {
      id: 'b-empty-passengers',
      bookingCode: 'VXV777888',
      userId: 'u-2',
      routeId: 'r-2',
      departureDate: '',
      status: 'CONFIRMED',
      totalAmount: 350000,
      passengers: [],
      seats: ['B1'],
      pickupPointId: '',
      dropoffPointId: '',
      contactInfo: { email: 'test@vexeviet.vn', phone: '0912345678' },
      paymentDeadline: '',
      createdAt: '',
      route: {
        id: 'r-2',
        operatorId: 'op-2',
        origin: 'Đà Nẵng',
        destination: 'Huế',
        departureTime: '',
        arrivalTime: '',
        duration: 150,
        price: 350000,
        availableSeats: 10,
        totalSeats: 22,
        busType: 'LIMOUSINE',
        licensePlate: '43B-555.66',
        amenities: [],
        status: 'ACTIVE',
        pickupPoints: [],
        dropoffPoints: [],
        operator: { id: 'op-2', name: 'Hải Vân Limousine' },
      },
    };

    const html = renderToStaticMarkup(React.createElement(TicketCard, { booking: partialBooking }));

    expect(html).toContain('Thông tin chuyến đi');
    expect(html).toContain('Hải Vân Limousine');
    expect(html).toContain('Đà Nẵng');
    expect(html).toContain('Huế');
    expect(html).toContain('2 giờ 30 phút');
    expect(html).toContain('Limousine');
    expect(html).toContain('43B-555.66');
    expect(html).toContain('B1');
    expect(html).toContain('1900 6868');
    expect(html).toContain('hello@vexeviet.vn');
    expect(html).not.toContain('Invalid Date');
    expect(html).not.toContain('NaN');
    expect(html).not.toContain('1900-xxxx');
  });

  it('renders TicketCard cleanly for legacy BookingDetails shape too', () => {
    const details: BookingDetails = {
      id: 'details-1',
      bookingCode: 'VXV123123',
      status: 'CONFIRMED',
      createdAt: '2026-05-01T08:00:00.000Z',
      route: {
        id: 'r-1',
        from: 'Hà Nội',
        to: 'Hải Phòng',
        departureTime: '2026-05-12T07:00:00.000Z',
        arrivalTime: '2026-05-12T09:00:00.000Z',
        duration: '2h 0m',
      },
      operator: {
        id: 'op-hp',
        name: 'Hải Âu Express',
        logoUrl: '',
      },
      busType: 'STANDARD',
      licensePlate: '15B-111.22',
      passengers: [
        { fullName: 'Trần Văn Nam', phone: '0909999888', seatNumber: 'C1' },
      ],
      ticketPrice: 120000,
      serviceFee: 0,
      totalPrice: 120000,
      paymentMethod: 'VNPAY',
      paymentStatus: 'PAID',
    };

    const html = renderToStaticMarkup(React.createElement(TicketCard, { booking: details }));

    expect(html).toContain('Hải Âu Express');
    expect(html).toContain('Hà Nội');
    expect(html).toContain('Hải Phòng');
    expect(html).toContain('Ghế ngồi tiêu chuẩn');
    expect(html).toContain('2 giờ');
    expect(html).toContain('Trần Văn Nam');
    expect(html).toContain('15B-111.22');
    expect(html).not.toContain('Invalid Date');
    expect(html).not.toContain('NaN');
  });

  it('generates RFC 5545 .ics calendar content, return-trip search URL, and pickup directions URL', () => {
    const sampleBooking: Booking = {
      id: '550e8400-e29b-41d4-a716-446655440001',
      bookingCode: 'VXV555666',
      userId: 'u-1',
      routeId: 'route-dn-dl',
      departureDate: '2026-06-15',
      status: 'CONFIRMED',
      totalAmount: 700000,
      passengers: [
        { firstName: 'An', lastName: 'Nguyễn', seatNumber: 'A1' },
        { firstName: 'Bình', lastName: 'Nguyễn', seatNumber: 'A2' },
      ],
      seats: ['A1', 'A2'],
      pickupPointId: 'pk-1',
      dropoffPointId: 'dp-1',
      contactInfo: { email: 'khach@vexeviet.vn', phone: '0901234567' },
      paymentDeadline: '2026-06-01T10:15:00.000Z',
      createdAt: '2026-06-01T10:00:00.000Z',
      route: {
        id: 'route-dn-dl',
        operatorId: 'op-1',
        origin: 'TP. Hồ Chí Minh',
        destination: 'Đà Lạt',
        departureLocation: 'Bến xe Miền Đông',
        arrivalLocation: 'Bến xe Đà Lạt',
        departureTime: '2026-06-15T08:00:00.000Z',
        arrivalTime: '2026-06-15T14:30:00.000Z',
        duration: 390,
        price: 350000,
        availableSeats: 15,
        totalSeats: 34,
        busType: 'SLEEPER',
        licensePlate: '51B-888.99',
        amenities: [],
        status: 'ACTIVE',
        pickupPoints: [
          { id: 'pk-1', time: '07:45', location: 'Văn phòng Hàng Xanh', address: '486 Điện Biên Phủ, Bình Thạnh' },
        ],
        dropoffPoints: [
          { id: 'dp-1', time: '14:30', location: 'Bến xe Đà Lạt', address: '01 Tô Hiến Thành' },
        ],
        operator: { id: 'op-1', name: 'Phương Trang' },
      },
    };

    const vm = extractTicketViewModel(sampleBooking);

    const ics = generateTicketIcsContent(vm);
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('UID:vexeviet-VXV555666@vexeviet.vn\r\n');
    expect(ics).toContain('DTSTART:20260615T080000Z\r\n');
    expect(ics).toContain('DTEND:20260615T143000Z\r\n');
    expect(ics).toContain('Văn phòng Hàng Xanh');
    expect(ics).toContain('END:VCALENDAR\r\n');

    const returnUrl = buildReturnTripSearchUrl(vm);
    expect(returnUrl.startsWith('/search?')).toBe(true);
    const parsed = new URL(`https://vexeviet.vn${returnUrl}`);
    expect(parsed.searchParams.get('origin')).toBe('Đà Lạt');
    expect(parsed.searchParams.get('destination')).toBe('TP. Hồ Chí Minh');
    expect(parsed.searchParams.get('departureDate')).toBe('2026-06-16');
    expect(parsed.searchParams.get('passengers')).toBe('2');

    const mapsUrl = buildPickupDirectionsUrl(vm);
    expect(mapsUrl).toContain('https://www.google.com/maps/search/?api=1&query=');
    expect(decodeURIComponent(mapsUrl)).toContain('Văn phòng Hàng Xanh');

    const htmlWithExpand = renderToStaticMarkup(
      React.createElement(TicketCard, {
        booking: sampleBooking,
        onExpandQr: () => undefined,
      })
    );
    expect(htmlWithExpand).toContain('Chạm để phóng to QR toàn màn hình');
  });
});

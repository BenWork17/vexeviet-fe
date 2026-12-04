import { afterEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../client';
import {
  createBooking,
  createBookingShareToken,
  getBookingByCode,
  getBookingById,
  getMyBookings,
  getSharedBooking,
  lookupBookings,
  normalizeBooking,
  validateVoucher,
} from '../bookings';

describe('Booking API normalizer and client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes backend BookingDetailResponse (bookingId, nested route, totalPrice object)', () => {
    const backendDto = {
      bookingId: '550e8400-e29b-41d4-a716-446655440000',
      bookingCode: 'VXV892041',
      status: 'CONFIRMED',
      route: {
        id: 'route-uuid-1',
        name: 'TP.HCM - Đà Lạt',
        origin: 'TP. Hồ Chí Minh',
        destination: 'Đà Lạt',
        departureLocation: 'Bến xe Miền Đông',
        arrivalLocation: 'Bến xe Đà Lạt',
        departureTime: '2026-05-10T22:00:00.000Z',
        arrivalTime: '2026-05-11T04:30:00.000Z',
        duration: 390,
        busType: 'SLEEPER',
        licensePlate: '51B-123.45',
        operatorId: 'op-1',
        operatorName: 'Phương Trang',
        operator: {
          id: 'op-1',
          name: 'Phương Trang',
          firstName: 'Phương',
          lastName: 'Trang',
          operatorAvatarUrl: '/uploads/phuong-trang.png',
        },
      },
      passengers: [
        { firstName: 'Văn A', lastName: 'Nguyễn', seatNumber: '1A-L' },
        { firstName: 'Thị B', lastName: 'Trần', seatNumber: '1B-L' },
      ],
      seats: ['1A-L', '1B-L'],
      totalPrice: {
        amount: 672000,
        currency: 'VND',
        breakdown: {
          tickets: 640000,
          serviceFee: 32000,
          discount: 0,
          total: 672000,
        },
      },
      paymentDeadline: '2026-05-01T10:15:00.000Z',
      createdAt: '2026-05-01T10:00:00.000Z',
      pickupPointId: 'p1',
      dropoffPointId: 'd1',
      contactInfo: {
        email: 'khach@vexeviet.vn',
        phone: '0901234567',
      },
    };

    const normalized = normalizeBooking(backendDto);

    expect(normalized.id).toBe('550e8400-e29b-41d4-a716-446655440000');
    expect(normalized.bookingId).toBe('550e8400-e29b-41d4-a716-446655440000');
    expect(normalized.routeId).toBe('route-uuid-1');
    expect(normalized.totalAmount).toBe(672000);
    expect(normalized.seats).toEqual(['1A-L', '1B-L']);
    expect(normalized.route?.origin).toBe('TP. Hồ Chí Minh');
    expect(normalized.route?.destination).toBe('Đà Lạt');
    expect(normalized.route?.departureLocation).toBe('Bến xe Miền Đông');
    expect(normalized.route?.arrivalLocation).toBe('Bến xe Đà Lạt');
    expect(normalized.route?.duration).toBe(390);
    expect(normalized.route?.busType).toBe('SLEEPER');
    expect(normalized.route?.licensePlate).toBe('51B-123.45');
    expect(normalized.route?.operator?.name).toBe('Phương Trang');
  });

  it('derives seats from passengers when backend list endpoint omits seats', () => {
    const normalized = normalizeBooking({
      bookingId: 'b-2',
      bookingCode: 'VXV200002',
      status: 'COMPLETED',
      seats: [],
      passengers: [
        { firstName: 'An', lastName: 'Lê', seatNumber: 'A1' },
        { firstName: 'Bình', lastName: 'Lê', seatNumber: 'A2' },
      ],
      totalPrice: { amount: 500000, currency: 'VND' },
    });

    expect(normalized.id).toBe('b-2');
    expect(normalized.seats).toEqual(['A1', 'A2']);
    expect(normalized.totalAmount).toBe(500000);
  });

  it('normalizes flat/legacy booking shape including overnight time-only strings without fabricating values', () => {
    const normalized = normalizeBooking({
      id: 'legacy-1',
      bookingCode: 'VXV300003',
      status: 'CONFIRMED',
      origin: 'Hà Nội',
      destination: 'Sa Pa',
      departureDate: '2026-06-20',
      departureTime: '22:00',
      arrivalTime: '04:30',
      busType: 'limousine',
      operatorName: 'Sao Việt',
      contactEmail: 'sapa@vexeviet.vn',
      contactPhone: '0987654321',
      totalPrice: 420000,
      passengers: [{ fullName: 'Phạm Minh Tuấn', seatNumber: 'C3' }],
    });

    expect(normalized.id).toBe('legacy-1');
    expect(normalized.route?.origin).toBe('Hà Nội');
    expect(normalized.route?.destination).toBe('Sa Pa');
    expect(normalized.route?.departureTime).toBe('2026-06-20T22:00:00');
    expect(normalized.route?.arrivalTime).toBe('2026-06-21T04:30:00');
    expect(normalized.route?.duration).toBe(390);
    expect(normalized.route?.busType).toBe('LIMOUSINE');
    expect(normalized.route?.operator?.name).toBe('Sao Việt');
    expect(normalized.passengers[0]).toMatchObject({
      lastName: 'Phạm',
      firstName: 'Minh Tuấn',
      seatNumber: 'C3',
    });
    expect(normalized.seats).toEqual(['C3']);
    expect(normalized.contactInfo).toMatchObject({
      email: 'sapa@vexeviet.vn',
      phone: '0987654321',
    });
  });

  it('unwraps and normalizes getBookingById, getBookingByCode, getMyBookings, and createBooking', async () => {
    vi.spyOn(apiClient, 'get')
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            bookingId: 'id-1',
            bookingCode: 'VXV111',
            status: 'CONFIRMED',
            totalPrice: { amount: 300000 },
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            bookingId: 'id-2',
            bookingCode: 'VXV222',
            status: 'PENDING',
            totalPrice: { amount: 450000 },
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: [
            {
              bookingId: 'id-3',
              bookingCode: 'VXV333',
              status: 'COMPLETED',
              totalPrice: { amount: 250000 },
            },
          ],
        },
      });

    vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          bookingId: 'created-1',
          bookingCode: 'VXV999',
          status: 'PENDING',
          totalPrice: { amount: 336000, currency: 'VND' },
          paymentDeadline: '2026-05-01T10:15:00.000Z',
        },
      },
    });

    const byId = await getBookingById('id-1');
    expect(byId.id).toBe('id-1');
    expect(byId.totalAmount).toBe(300000);

    const byCode = await getBookingByCode('VXV222');
    expect(byCode.id).toBe('id-2');
    expect(byCode.totalAmount).toBe(450000);

    const list = await getMyBookings();
    expect(list).toHaveLength(1);
    expect(list[0]?.id).toBe('id-3');

    const created = await createBooking({
      routeId: 'route-1',
      departureDate: '2026-05-10',
      passengers: [{ firstName: 'A', lastName: 'Nguyen', seatNumber: 'A1' }],
      seats: ['A1'],
      pickupPointId: 'p1',
      dropoffPointId: 'd1',
      contactInfo: { email: 'a@b.vn', phone: '0901234567' },
      idempotencyKey: 'idem-1',
    });
    expect(created.totalAmount).toBe(336000);
  });

  it('propagates real API errors without swallowing them', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce(new Error('Network failure'));
    await expect(getBookingById('missing-id')).rejects.toThrow('Network failure');
  });

  it('validates voucher codes via POST /vouchers/validate with trimmed uppercase code', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          valid: true,
          code: 'CHAOBAN',
          title: 'Giảm 30.000đ cho khách mới',
          discountAmount: 30000,
          finalAmount: 270000,
        },
      },
    });

    const result = await validateVoucher({
      code: '  chaoban ',
      subtotal: 300000,
      routeId: 'route-1',
    });

    expect(postSpy).toHaveBeenCalledWith('/vouchers/validate', {
      code: 'CHAOBAN',
      subtotal: 300000,
      routeId: 'route-1',
    });
    expect(result.valid).toBe(true);
    expect(result.discountAmount).toBe(30000);
    expect(result.finalAmount).toBe(270000);
  });

  it('creates and fetches safe Trip Safety Share tokens without exposing PII', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          token: 'share-tok-123',
          sharePath: '/trip-share/share-tok-123',
          expiresAt: '2026-06-16T08:00:00.000Z',
        },
      },
    });

    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          bookingCode: 'VXV892041',
          status: 'CONFIRMED',
          departureDate: '2026-06-15',
          seatCount: 2,
          seats: ['A1', 'A2'],
          route: {
            id: 'route-1',
            origin: 'TP. Hồ Chí Minh',
            destination: 'Đà Lạt',
            departureTime: '2026-06-15T08:00:00.000Z',
            busType: 'SLEEPER',
            licensePlate: '51B-999.88',
            operator: { id: 'op-1', name: 'Phương Trang' },
          },
          expiresAt: '2026-06-16T08:00:00.000Z',
        },
      },
    });

    const created = await createBookingShareToken('booking-uuid-1');
    expect(created.sharePath).toBe('/trip-share/share-tok-123');

    const shared = await getSharedBooking('share-tok-123');
    expect(shared.bookingCode).toBe('VXV892041');
    expect(shared.route.licensePlate).toBe('51B-999.88');
    expect(shared.seats).toEqual(['A1', 'A2']);
  });

  it('performs multi-mode lookup by phone/email and preserves maskedContact', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          bookings: [
            {
              bookingId: 'b-lookup-1',
              bookingCode: 'VXV404505',
              status: 'CONFIRMED',
              seatCount: 2,
              seats: ['A1', 'A2'],
              totalPrice: { amount: 600000, currency: 'VND' },
              maskedContact: { email: 'k***@vexeviet.vn', phone: '090***567' },
              route: {
                id: 'r-1',
                origin: 'Hà Nội',
                destination: 'Đà Nẵng',
                departureTime: '2026-06-20T19:00:00.000Z',
              },
            },
          ],
          total: 1,
        },
      },
    });

    const res = await lookupBookings({ phone: ' 0901234567 ' });
    expect(getSpy).toHaveBeenCalledWith('/bookings/lookup', {
      params: { phone: '0901234567' },
    });
    expect(res.total).toBe(1);
    expect(res.bookings[0]?.id).toBe('b-lookup-1');
    expect(res.bookings[0]?.maskedContact?.phone).toBe('090***567');
    expect(res.bookings[0]?.seatCount).toBe(2);
  });
});

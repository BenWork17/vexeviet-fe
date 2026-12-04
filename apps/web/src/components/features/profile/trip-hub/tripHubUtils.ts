import { resolveMediaUrl } from '@/lib/api/media';
import type { BookingDetails } from '@/types/booking';
import { bookingToTickets, type Ticket } from '@/types/ticket';
import {
  addLocalDays,
  buildSearchUrl,
  clampPassengers,
  formatLocalDateParam,
  startOfLocalDay,
} from '@/components/features/search/searchUtils';

export type TripHubTabId = 'upcoming' | 'pending' | 'completed' | 'cancelled' | 'offline';

export interface TripBookingRecord extends BookingDetails {
  rawStatus: string;
  paymentDeadline?: string;
}

export interface RawTripBookingInput {
  id?: string;
  bookingId?: string;
  bookingCode?: string;
  status?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  paymentDeadline?: string;
  transactionId?: string;
  createdAt?: string;
  departureDate?: string;
  totalAmount?: number;
  totalPrice?: number | { amount?: number; total?: number };
  ticketPrice?: number;
  serviceFee?: number;
  busType?: string;
  licensePlate?: string;
  seats?: string[];
  routeId?: string;
  contactInfo?: { fullName?: string; phone?: string; email?: string };
  passengers?: Array<{
    fullName?: string;
    firstName?: string;
    lastName?: string;
    seatNumber?: string;
    phone?: string;
    email?: string;
  }>;
  operator?: {
    id?: string;
    name?: string;
    operatorAvatarUrl?: string;
    logoUrl?: string;
    logo?: string;
  };
  route?: {
    id?: string;
    name?: string;
    from?: string;
    to?: string;
    origin?: string;
    destination?: string;
    departureTime?: string;
    arrivalTime?: string;
    duration?: number | string;
    busType?: string;
    licensePlate?: string;
    operatorId?: string;
    operatorName?: string;
    operator?: {
      id?: string;
      name?: string;
      operatorAvatarUrl?: string;
      logo?: string;
    };
  };
}

export const TRIP_BUS_TYPE_LABELS: Record<string, string> = {
  LIMOUSINE: 'Limousine',
  SLEEPER: 'Giường nằm',
  SLEEPER_BUS: 'Giường nằm',
  VIP: 'VIP',
  STANDARD: 'Tiêu chuẩn',
};

export function normalizeTripBooking(rawInput: unknown): TripBookingRecord {
  const raw = (rawInput ?? {}) as RawTripBookingInput;
  const totalPrice =
    raw.totalPrice && typeof raw.totalPrice === 'object'
      ? raw.totalPrice.amount || raw.totalPrice.total || 0
      : raw.totalAmount ?? (typeof raw.totalPrice === 'number' ? raw.totalPrice : 0);

  const durationMinutes = typeof raw.route?.duration === 'number' ? raw.route.duration : null;
  const duration =
    durationMinutes !== null
      ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`
      : String(raw.route?.duration || 'Đang cập nhật');

  const passengers = Array.isArray(raw.passengers) && raw.passengers.length > 0
    ? raw.passengers.map((p) => ({
        fullName:
          p.fullName ||
          `${p.lastName || ''} ${p.firstName || ''}`.trim() ||
          'Hành khách',
        seatNumber: p.seatNumber || '',
        phone: p.phone || raw.contactInfo?.phone || '',
        email: p.email || raw.contactInfo?.email,
      }))
    : (raw.seats || []).map((seat: string) => ({
        fullName: raw.contactInfo?.fullName || 'Hành khách',
        seatNumber: seat,
        phone: raw.contactInfo?.phone || '',
        email: raw.contactInfo?.email,
      }));

  const rawStatus = (raw.status || 'PENDING').toUpperCase();
  const normalizedStatus: BookingDetails['status'] =
    rawStatus === 'CONFIRMED' || rawStatus === 'COMPLETED'
      ? 'CONFIRMED'
      : rawStatus === 'CANCELLED'
        ? 'CANCELLED'
        : 'PENDING';

  const paymentStatus: BookingDetails['paymentStatus'] =
    raw.paymentStatus === 'PAID' || raw.paymentStatus === 'REFUNDED'
      ? raw.paymentStatus
      : normalizedStatus === 'CONFIRMED'
        ? 'PAID'
        : 'PENDING';

  return {
    id: raw.id || raw.bookingId || '',
    bookingCode: raw.bookingCode || raw.id || raw.bookingId || '',
    status: normalizedStatus,
    rawStatus,
    paymentDeadline: raw.paymentDeadline,
    route: {
      id: raw.route?.id || raw.routeId || '',
      from: raw.route?.from || raw.route?.origin || 'Đang cập nhật',
      to: raw.route?.to || raw.route?.destination || 'Đang cập nhật',
      departureTime: raw.route?.departureTime || raw.departureDate || '',
      arrivalTime: raw.route?.arrivalTime || raw.route?.departureTime || '',
      duration,
    },
    operator: {
      id: raw.operator?.id || raw.route?.operator?.id || raw.route?.operatorId || '',
      name:
        raw.operator?.name ||
        raw.route?.operator?.name ||
        raw.route?.operatorName ||
        'Nhà xe VeXeViet',
      logoUrl:
        resolveMediaUrl(
          raw.operator?.operatorAvatarUrl ||
            raw.operator?.logoUrl ||
            raw.operator?.logo ||
            raw.route?.operator?.operatorAvatarUrl ||
            raw.route?.operator?.logo
        ) || '',
    },
    busType: raw.busType || raw.route?.busType || 'STANDARD',
    licensePlate: raw.licensePlate || raw.route?.licensePlate || 'Đang cập nhật',
    passengers,
    ticketPrice: raw.ticketPrice ?? totalPrice,
    serviceFee: raw.serviceFee ?? 0,
    totalPrice,
    paymentMethod: raw.paymentMethod || 'VNPAY',
    paymentStatus,
    transactionId: raw.transactionId,
    createdAt: raw.createdAt || '',
  };
}

export function classifyTripTab(
  booking: TripBookingRecord,
  now: Date = new Date()
): Exclude<TripHubTabId, 'offline'> {
  if (booking.rawStatus === 'CANCELLED' || booking.status === 'CANCELLED') {
    return 'cancelled';
  }
  if (booking.rawStatus === 'PENDING' || booking.status === 'PENDING') {
    return 'pending';
  }
  if (booking.rawStatus === 'COMPLETED') {
    return 'completed';
  }
  if (booking.route.departureTime) {
    const dep = new Date(booking.route.departureTime);
    if (!Number.isNaN(dep.getTime()) && dep.getTime() <= now.getTime()) {
      return 'completed';
    }
  }
  return 'upcoming';
}

export type RefundTier = 'full' | 'half' | 'none' | 'pending-free';

export interface RefundPolicySummary {
  canCancel: boolean;
  tier: RefundTier;
  refundPercent: number;
  estimatedRefundAmount: number;
  hoursUntilDeparture: number | null;
  summaryText: string;
}

/**
 * Unified VeXeViet cancellation & refund policy:
 * - PENDING (unpaid): free cancellation
 * - CONFIRMED > 24h before departure: 100% refund
 * - CONFIRMED 12h – 24h before departure: 50% refund
 * - CONFIRMED < 12h before departure: 0% refund
 */
export function computeRefundPolicy(
  booking: TripBookingRecord,
  now: Date = new Date()
): RefundPolicySummary {
  if (booking.rawStatus === 'CANCELLED' || booking.rawStatus === 'COMPLETED') {
    return {
      canCancel: false,
      tier: 'none',
      refundPercent: 0,
      estimatedRefundAmount: 0,
      hoursUntilDeparture: null,
      summaryText: 'Đơn vé không thể hủy ở trạng thái hiện tại.',
    };
  }

  if (booking.status === 'PENDING') {
    return {
      canCancel: true,
      tier: 'pending-free',
      refundPercent: 100,
      estimatedRefundAmount: 0,
      hoursUntilDeparture: null,
      summaryText: 'Đơn chưa thanh toán — hủy miễn phí ngay lập tức.',
    };
  }

  const dep = booking.route.departureTime ? new Date(booking.route.departureTime) : null;
  if (!dep || Number.isNaN(dep.getTime())) {
    return {
      canCancel: true,
      tier: 'full',
      refundPercent: 100,
      estimatedRefundAmount: Math.round(booking.totalPrice),
      hoursUntilDeparture: null,
      summaryText: 'Áp dụng mốc hoàn theo thời gian trước giờ xe chạy.',
    };
  }

  const hoursUntilDeparture = (dep.getTime() - now.getTime()) / (1000 * 60 * 60);
  if (hoursUntilDeparture <= 0) {
    return {
      canCancel: false,
      tier: 'none',
      refundPercent: 0,
      estimatedRefundAmount: 0,
      hoursUntilDeparture,
      summaryText: 'Chuyến xe đã khởi hành — không thể hủy vé.',
    };
  }

  if (hoursUntilDeparture > 24) {
    return {
      canCancel: true,
      tier: 'full',
      refundPercent: 100,
      estimatedRefundAmount: Math.round(booking.totalPrice),
      hoursUntilDeparture,
      summaryText: 'Còn hơn 24 giờ trước giờ chạy — được hoàn 100% giá vé.',
    };
  }

  if (hoursUntilDeparture >= 12) {
    return {
      canCancel: true,
      tier: 'half',
      refundPercent: 50,
      estimatedRefundAmount: Math.round(booking.totalPrice * 0.5),
      hoursUntilDeparture,
      summaryText: 'Còn 12–24 giờ trước giờ chạy — được hoàn 50% giá vé.',
    };
  }

  return {
    canCancel: true,
    tier: 'none',
    refundPercent: 0,
    estimatedRefundAmount: 0,
    hoursUntilDeparture,
    summaryText: 'Còn dưới 12 giờ trước giờ chạy — không hỗ trợ hoàn tiền (0%).',
  };
}

export function matchesTripSearch(booking: TripBookingRecord, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;

  const haystack = [
    booking.bookingCode,
    booking.id,
    booking.route.from,
    booking.route.to,
    booking.operator.name,
    booking.licensePlate,
    ...booking.passengers.flatMap((p) => [p.fullName, p.seatNumber]),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return haystack.includes(query);
}

export function buildRebookUrl(
  booking: TripBookingRecord,
  baseDate: Date = new Date()
): string | null {
  const from = booking.route.from?.trim();
  const to = booking.route.to?.trim();
  if (!from || !to || from === 'Đang cập nhật' || to === 'Đang cập nhật') {
    return null;
  }

  const tomorrow = formatLocalDateParam(addLocalDays(startOfLocalDay(baseDate), 1));
  const passengers = clampPassengers(booking.passengers.length || 1);

  return buildSearchUrl({
    origin: from,
    destination: to,
    departureDate: tomorrow,
    passengers,
    tripType: 'one-way',
  });
}

export function tripBookingToOfflineTickets(booking: TripBookingRecord): Ticket[] {
  const safeBooking: BookingDetails =
    booking.passengers.length > 0
      ? booking
      : {
          ...booking,
          passengers: [{ fullName: 'Hành khách', phone: '', seatNumber: '' }],
        };
  return bookingToTickets(safeBooking);
}

export function formatTripDate(value?: string): string {
  if (!value) return 'Đang cập nhật';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatTripTime(value?: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

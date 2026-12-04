import type { Booking, Route } from '@vexeviet/types';
import type { BookingDetails } from '@/types/booking';
import { resolveMediaUrl } from '@/lib/api/media';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIME_ONLY_REGEX = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export const SUPPORT_HOTLINE = '1900 6868';
export const SUPPORT_HOTLINE_TEL = '19006868';
export const SUPPORT_EMAIL = 'hello@vexeviet.vn';

export interface StopPointInfo {
  location: string;
  time?: string;
  address?: string;
}

export interface TicketPassengerItem {
  fullName: string;
  seatNumber?: string;
  phone?: string;
  email?: string;
}

export interface TicketViewModel {
  bookingId: string;
  bookingCode: string;
  status: string;
  statusLabel: string;
  statusTone: 'confirmed' | 'pending' | 'cancelled';
  canShowQr: boolean;

  operatorName: string;
  operatorLogoUrl: string;
  operatorInitials: string;

  routeId: string;
  routeName?: string;
  origin: string;
  destination: string;
  departureLocation?: string;
  arrivalLocation?: string;
  pickupPoint: StopPointInfo | null;
  dropoffPoint: StopPointInfo | null;

  departureTimeRaw: string;
  arrivalTimeRaw: string;
  departureDateText: string;
  departureTimeText: string;
  departureDateTimeText: string;
  arrivalDateText: string;
  arrivalTimeText: string;
  arrivalDateTimeText: string;
  durationText: string | null;

  busTypeLabel: string;
  licensePlate: string | null;

  seats: string[];
  passengers: TicketPassengerItem[];
  contactPhone: string | null;
  contactEmail: string | null;

  ticketPrice: number | null;
  serviceFee: number | null;
  discount: number | null;
  totalAmount: number;

  createdAtText: string | null;
  qrValue: string;
}

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function parseSafeDate(value?: string | Date | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const trimmed = value.trim();
  if (!trimmed || TIME_ONLY_REGEX.test(trimmed)) {
    return null;
  }

  const dateOnly = trimmed.match(DATE_ONLY_REGEX);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    const localDate = new Date(year, month - 1, day);
    return Number.isNaN(localDate.getTime()) ? null : localDate;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a date/timestamp into local calendar `YYYY-MM-DD`.
 * Avoids `toISOString().split('T')[0]` UTC shift for early-morning VN times (00:00-06:59 +07).
 */
export function formatLocalDateYmd(
  value?: string | Date | null,
  fallbackToToday = false
): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (DATE_ONLY_REGEX.test(trimmed)) {
      return trimmed;
    }
  }

  const date = parseSafeDate(value) ?? (fallbackToToday ? new Date() : null);
  if (!date) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTicketDate(value?: string | Date | null): string {
  const date = parseSafeDate(value);
  if (!date) return 'Đang cập nhật';
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatTicketTime(value?: string | Date | null): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const timeMatch = trimmed.match(TIME_ONLY_REGEX);
    if (timeMatch) {
      return `${timeMatch[1]!.padStart(2, '0')}:${timeMatch[2]!}`;
    }
    if (DATE_ONLY_REGEX.test(trimmed)) {
      return 'Đang cập nhật';
    }
  }

  const date = parseSafeDate(value);
  if (!date) return 'Đang cập nhật';
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTicketDateTime(value?: string | Date | null): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const timeMatch = trimmed.match(TIME_ONLY_REGEX);
    if (timeMatch) {
      return `${timeMatch[1]!.padStart(2, '0')}:${timeMatch[2]!}`;
    }
    if (DATE_ONLY_REGEX.test(trimmed)) {
      return formatTicketDate(trimmed);
    }
  }

  const date = parseSafeDate(value);
  if (!date) return 'Đang cập nhật';

  const datePart = date.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${timePart} · ${datePart}`;
}

export function formatTripDuration(
  duration?: number | string | null,
  departureTime?: string | null,
  arrivalTime?: string | null
): string | null {
  let minutes: number | null = null;

  if (typeof duration === 'number' && Number.isFinite(duration) && duration > 0) {
    minutes = Math.round(duration);
  } else if (typeof duration === 'string') {
    const trimmed = duration.trim();
    if (trimmed && trimmed.toUpperCase() !== 'N/A') {
      const hourMatch = trimmed.match(/(\d+)\s*(?:h|giờ|gio)/i);
      const minuteMatch = trimmed.match(/(\d+)\s*(?:m|p|phút|phut)/i);
      if (hourMatch || minuteMatch) {
        const h = hourMatch ? Number(hourMatch[1]) : 0;
        const m = minuteMatch ? Number(minuteMatch[1]) : 0;
        if (h > 0 || m > 0) {
          minutes = h * 60 + m;
        }
      } else {
        const numeric = Number(trimmed);
        if (Number.isFinite(numeric) && numeric > 0) {
          minutes = Math.round(numeric);
        }
      }
    }
  }

  if (minutes === null && departureTime && arrivalTime) {
    const dep = parseSafeDate(departureTime);
    const arr = parseSafeDate(arrivalTime);
    if (dep && arr && arr.getTime() > dep.getTime()) {
      minutes = Math.round((arr.getTime() - dep.getTime()) / 60000);
    }
  }

  if (minutes === null || minutes <= 0) return null;

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) return `${hours} giờ ${mins} phút`;
  if (hours > 0) return `${hours} giờ`;
  return `${mins} phút`;
}

export function formatBusTypeLabel(busType?: string | null): string {
  const normalized = busType?.trim().toUpperCase();
  if (!normalized) return 'Xe khách';
  switch (normalized) {
    case 'LIMOUSINE':
      return 'Limousine';
    case 'SLEEPER':
    case 'SLEEPER_BUS':
      return 'Giường nằm';
    case 'VIP':
      return 'Ghế VIP';
    case 'STANDARD':
      return 'Ghế ngồi tiêu chuẩn';
    default:
      return busType!.trim();
  }
}

export function formatBookingStatus(
  status?: string | null,
  paymentStatus?: string | null
): { label: string; tone: 'confirmed' | 'pending' | 'cancelled' } {
  const normalized = status?.trim().toUpperCase();
  switch (normalized) {
    case 'CONFIRMED':
      return { label: 'Đã xác nhận', tone: 'confirmed' };
    case 'COMPLETED':
      return { label: 'Hoàn thành', tone: 'confirmed' };
    case 'PENDING':
      return { label: 'Chờ thanh toán', tone: 'pending' };
    case 'CANCELLED':
      return { label: 'Đã hủy', tone: 'cancelled' };
    case 'EXPIRED':
      return { label: 'Hết hạn', tone: 'cancelled' };
    default: {
      const pay = paymentStatus?.trim().toUpperCase();
      if (pay === 'PAID') return { label: 'Đã thanh toán', tone: 'confirmed' };
      if (pay === 'REFUNDED') return { label: 'Đã hoàn tiền', tone: 'cancelled' };
      return { label: status?.trim() || 'Chờ thanh toán', tone: 'pending' };
    }
  }
}

export function formatCurrencyVnd(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return `${new Intl.NumberFormat('vi-VN').format(safeAmount)}₫`;
}

interface StopPointCandidate {
  id?: string;
  time?: string;
  location?: string;
  name?: string;
  address?: string;
}

export function resolveStopPoint(
  pointId?: string | null,
  points?: StopPointCandidate[] | null,
  fallbackLocation?: string | null
): StopPointInfo | null {
  const list = Array.isArray(points) ? points : [];
  const trimmedId = pointId?.trim() || '';

  if (trimmedId && list.length > 0) {
    // 1. Direct ID match
    let matched = list.find((point) => point.id && point.id === trimmedId);

    // 2. Numeric 0-based index match (e.g. "0", "1" from RouteDetailPage)
    if (!matched && /^\d+$/.test(trimmedId)) {
      matched = list[Number(trimmedId)];
    }

    // 3. Synthetic 1-based ID match (e.g. "p1", "p-1", "d1", "d-1")
    if (!matched) {
      const idxMatch = trimmedId.match(/^[pd]-?(\d+)$/i);
      if (idxMatch?.[1]) {
        const oneBasedIndex = Number(idxMatch[1]) - 1;
        if (oneBasedIndex >= 0 && oneBasedIndex < list.length) {
          matched = list[oneBasedIndex];
        }
      }
    }

    if (matched) {
      const location = (matched.location || matched.name || matched.address || '').trim();
      if (location) {
        return {
          location,
          time: matched.time?.trim() || undefined,
          address:
            matched.address && matched.address.trim() !== location
              ? matched.address.trim()
              : undefined,
        };
      }
    }
  }

  const fallback = fallbackLocation?.trim();
  if (fallback) {
    return { location: fallback };
  }

  return null;
}

function getOperatorInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'VX';
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0] ?? ''}${words[words.length - 1]![0] ?? ''}`.toUpperCase();
}

function isBookingDetailsShape(input: Booking | BookingDetails): input is BookingDetails {
  const route = input.route as Record<string, unknown> | undefined;
  return Boolean(
    route && typeof route.from === 'string' && typeof route.origin !== 'string'
  );
}

/**
 * Unifies `@vexeviet/types` `Booking` (backend DTO / normalized) and `@/types/booking`
 * `BookingDetails`, optionally enriched with a `Route` detail response, into a single
 * safe view model for ticket rendering.
 */
export function extractTicketViewModel(
  input: Booking | BookingDetails,
  routeDetail?: Route | null
): TicketViewModel {
  const raw = input as unknown as Record<string, unknown>;
  const route = (input.route as unknown as Record<string, unknown> | undefined) ?? undefined;
  const detailRoute = routeDetail ?? null;

  const bookingId =
    (typeof raw.id === 'string' && raw.id.trim()) ||
    (typeof raw.bookingId === 'string' && raw.bookingId.trim()) ||
    '';
  const bookingCode =
    (typeof raw.bookingCode === 'string' && raw.bookingCode.trim()) || bookingId || '—';

  const statusRaw = typeof raw.status === 'string' ? raw.status : 'PENDING';
  const paymentStatusRaw =
    typeof raw.paymentStatus === 'string' ? raw.paymentStatus : undefined;
  const { label: statusLabel, tone: statusTone } = formatBookingStatus(
    statusRaw,
    paymentStatusRaw
  );
  const canShowQr =
    statusTone === 'confirmed' ||
    (statusTone === 'pending' && Boolean(bookingCode && bookingCode !== '—'));

  // Operator info (check route.operator, routeDetail.operator, top-level operator, operatorName)
  const routeOperator = (route?.operator as Record<string, unknown> | undefined) ?? undefined;
  const topOperator = (raw.operator as Record<string, unknown> | undefined) ?? undefined;
  const detailOperator = detailRoute?.operator;

  const operatorName =
    (typeof routeOperator?.name === 'string' && routeOperator.name.trim()) ||
    [routeOperator?.firstName, routeOperator?.lastName]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .join(' ')
      .trim() ||
    (typeof route?.operatorName === 'string' && route.operatorName.trim()) ||
    (typeof topOperator?.name === 'string' && topOperator.name.trim()) ||
    (typeof detailOperator?.name === 'string' && detailOperator.name.trim()) ||
    [detailOperator?.firstName, detailOperator?.lastName]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .join(' ')
      .trim() ||
    'VeXeViet';

  const rawOperatorLogo =
    (typeof routeOperator?.operatorAvatarUrl === 'string' && routeOperator.operatorAvatarUrl) ||
    (typeof routeOperator?.logoUrl === 'string' && routeOperator.logoUrl) ||
    (typeof routeOperator?.logo === 'string' && routeOperator.logo) ||
    (typeof topOperator?.logoUrl === 'string' && topOperator.logoUrl) ||
    (typeof topOperator?.operatorAvatarUrl === 'string' && topOperator.operatorAvatarUrl) ||
    detailOperator?.operatorAvatarUrl ||
    detailOperator?.logo ||
    '';
  const operatorLogoUrl = resolveMediaUrl(rawOperatorLogo) || '';

  // Route & locations
  const routeId =
    (typeof raw.routeId === 'string' && raw.routeId.trim()) ||
    (typeof route?.id === 'string' && route.id.trim()) ||
    detailRoute?.id ||
    '';
  const routeName =
    (typeof route?.name === 'string' && route.name.trim()) ||
    detailRoute?.name ||
    undefined;

  const origin =
    (typeof route?.origin === 'string' && route.origin.trim()) ||
    (typeof route?.from === 'string' && route.from.trim()) ||
    detailRoute?.origin ||
    (typeof route?.departureLocation === 'string' && route.departureLocation.trim()) ||
    detailRoute?.departureLocation ||
    'Đang cập nhật';
  const destination =
    (typeof route?.destination === 'string' && route.destination.trim()) ||
    (typeof route?.to === 'string' && route.to.trim()) ||
    detailRoute?.destination ||
    (typeof route?.arrivalLocation === 'string' && route.arrivalLocation.trim()) ||
    detailRoute?.arrivalLocation ||
    'Đang cập nhật';

  const departureLocation =
    (typeof route?.departureLocation === 'string' && route.departureLocation.trim()) ||
    detailRoute?.departureLocation ||
    undefined;
  const arrivalLocation =
    (typeof route?.arrivalLocation === 'string' && route.arrivalLocation.trim()) ||
    detailRoute?.arrivalLocation ||
    undefined;

  const routePickupPoints = Array.isArray(route?.pickupPoints) && route.pickupPoints.length > 0
    ? (route.pickupPoints as StopPointCandidate[])
    : detailRoute?.pickupPoints;
  const routeDropoffPoints = Array.isArray(route?.dropoffPoints) && route.dropoffPoints.length > 0
    ? (route.dropoffPoints as StopPointCandidate[])
    : detailRoute?.dropoffPoints;

  const pickupPointId =
    typeof raw.pickupPointId === 'string' ? raw.pickupPointId : undefined;
  const dropoffPointId =
    typeof raw.dropoffPointId === 'string' ? raw.dropoffPointId : undefined;

  const pickupPoint = resolveStopPoint(
    pickupPointId,
    routePickupPoints,
    departureLocation && departureLocation !== origin ? departureLocation : null
  );
  const dropoffPoint = resolveStopPoint(
    dropoffPointId,
    routeDropoffPoints,
    arrivalLocation && arrivalLocation !== destination ? arrivalLocation : null
  );

  // Times & duration
  const departureTimeRaw =
    (typeof route?.departureTime === 'string' && route.departureTime.trim()) ||
    detailRoute?.departureTime ||
    (typeof raw.departureDate === 'string' && raw.departureDate.trim()) ||
    '';
  const arrivalTimeRaw =
    (typeof route?.arrivalTime === 'string' && route.arrivalTime.trim()) ||
    detailRoute?.arrivalTime ||
    '';

  const durationInput =
    (route?.duration as number | string | undefined) ?? detailRoute?.duration;
  const durationText = formatTripDuration(
    durationInput,
    departureTimeRaw,
    arrivalTimeRaw
  );

  // Bus info
  const rawBusType =
    (typeof route?.busType === 'string' && route.busType.trim()) ||
    (typeof raw.busType === 'string' && raw.busType.trim()) ||
    detailRoute?.busType ||
    '';
  const busTypeLabel = formatBusTypeLabel(rawBusType);

  const licensePlateCandidate =
    (typeof route?.licensePlate === 'string' && route.licensePlate.trim()) ||
    (typeof raw.licensePlate === 'string' && raw.licensePlate.trim()) ||
    detailRoute?.licensePlate ||
    '';
  const licensePlate =
    licensePlateCandidate && licensePlateCandidate.toUpperCase() !== 'N/A'
      ? licensePlateCandidate
      : null;

  // Passengers & seats (never truncate passengers!)
  const rawPassengers = Array.isArray(raw.passengers)
    ? (raw.passengers as Array<Record<string, unknown>>)
    : [];
  const passengers: TicketPassengerItem[] = rawPassengers.map((p) => {
    const fullName =
      (typeof p.fullName === 'string' && p.fullName.trim()) ||
      [p.lastName, p.firstName]
        .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
        .join(' ')
        .trim() ||
      'Hành khách';
    return {
      fullName,
      seatNumber:
        typeof p.seatNumber === 'string' && p.seatNumber.trim()
          ? p.seatNumber.trim()
          : undefined,
      phone:
        typeof p.phone === 'string' && p.phone.trim() ? p.phone.trim() : undefined,
      email:
        typeof p.email === 'string' && p.email.trim() ? p.email.trim() : undefined,
    };
  });

  const seatsFromPassengers = passengers
    .map((p) => p.seatNumber)
    .filter((s): s is string => Boolean(s));
  const seatsFromBooking = Array.isArray(raw.seats)
    ? (raw.seats as unknown[])
        .map((s) =>
          typeof s === 'string'
            ? s.trim()
            : s && typeof s === 'object' && typeof (s as Record<string, unknown>).seatNumber === 'string'
              ? ((s as Record<string, unknown>).seatNumber as string).trim()
              : ''
        )
        .filter(Boolean)
    : [];
  const seats = seatsFromPassengers.length > 0 ? seatsFromPassengers : seatsFromBooking;

  // Contact info
  const contactRec =
    raw.contactInfo && typeof raw.contactInfo === 'object'
      ? (raw.contactInfo as Record<string, unknown>)
      : null;
  const contactPhone =
    (typeof contactRec?.phone === 'string' && contactRec.phone.trim()) ||
    passengers[0]?.phone ||
    (typeof raw.contactPhone === 'string' && raw.contactPhone.trim()) ||
    null;
  const contactEmail =
    (typeof contactRec?.email === 'string' && contactRec.email.trim()) ||
    passengers[0]?.email ||
    (typeof raw.contactEmail === 'string' && raw.contactEmail.trim()) ||
    null;

  // Pricing (handle both nested totalPrice object and direct numeric fields)
  let totalAmount = 0;
  let ticketPrice: number | null = null;
  let serviceFee: number | null = null;
  let discount: number | null = null;

  if (raw.totalPrice && typeof raw.totalPrice === 'object') {
    const tp = raw.totalPrice as Record<string, unknown>;
    const breakdown =
      tp.breakdown && typeof tp.breakdown === 'object'
        ? (tp.breakdown as Record<string, unknown>)
        : null;
    totalAmount = Number(tp.amount ?? tp.total ?? breakdown?.total ?? 0);
    if (breakdown) {
      if (typeof breakdown.tickets === 'number' && Number.isFinite(breakdown.tickets)) {
        ticketPrice = breakdown.tickets;
      }
      if (typeof breakdown.serviceFee === 'number' && Number.isFinite(breakdown.serviceFee)) {
        serviceFee = breakdown.serviceFee;
      }
      if (typeof breakdown.discount === 'number' && Number.isFinite(breakdown.discount)) {
        discount = breakdown.discount;
      }
    }
  } else {
    totalAmount = Number(raw.totalAmount ?? raw.totalPrice ?? 0);
    if (isBookingDetailsShape(input)) {
      ticketPrice = Number.isFinite(input.ticketPrice) ? input.ticketPrice : null;
      serviceFee = Number.isFinite(input.serviceFee) ? input.serviceFee : null;
    }
  }
  if (!Number.isFinite(totalAmount)) totalAmount = 0;

  const createdAtDate = parseSafeDate(
    typeof raw.createdAt === 'string' ? raw.createdAt : null
  );
  const createdAtText = createdAtDate
    ? createdAtDate.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : null;

  return {
    bookingId,
    bookingCode,
    status: statusRaw,
    statusLabel,
    statusTone,
    canShowQr,

    operatorName,
    operatorLogoUrl,
    operatorInitials: getOperatorInitials(operatorName),

    routeId,
    routeName,
    origin,
    destination,
    departureLocation:
      departureLocation && departureLocation !== origin ? departureLocation : undefined,
    arrivalLocation:
      arrivalLocation && arrivalLocation !== destination ? arrivalLocation : undefined,
    pickupPoint,
    dropoffPoint,

    departureTimeRaw,
    arrivalTimeRaw,
    departureDateText: formatTicketDate(departureTimeRaw),
    departureTimeText: formatTicketTime(departureTimeRaw),
    departureDateTimeText: formatTicketDateTime(departureTimeRaw),
    arrivalDateText: formatTicketDate(arrivalTimeRaw),
    arrivalTimeText: formatTicketTime(arrivalTimeRaw),
    arrivalDateTimeText: formatTicketDateTime(arrivalTimeRaw),
    durationText,

    busTypeLabel,
    licensePlate,

    seats,
    passengers,
    contactPhone,
    contactEmail,

    ticketPrice,
    serviceFee,
    discount,
    totalAmount,

    createdAtText,
    qrValue: bookingCode !== '—' ? bookingCode : bookingId || 'VEXEVIET',
  };
}

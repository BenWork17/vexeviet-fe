/**
 * Booking API functions and response normalizers
 */

import apiClient from './client';
import {
  ApiResponse,
  Booking,
  BookingStatus,
  CreateBookingRequest,
  CreateBookingResponse,
  CancelBookingRequest,
  CancelBookingResponse,
  ConfirmBookingResponse,
  Passenger,
  Route,
  RouteDropoffPoint,
  RouteOperator,
  RoutePickupPoint,
  SeatAvailability,
  CheckSeatsRequest,
  CheckSeatsResponse,
  HoldSeatsRequest,
  HoldSeatsResponse,
  ReleaseSeatsRequest,
  ReleaseSeatsResponse,
  VehicleType,
  API_ENDPOINTS,
} from '@vexeviet/types';

type RawRecord = Record<string, unknown>;

const TIME_ONLY_REGEX = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
const DATE_ONLY_REGEX = /^(\d{4}-\d{2}-\d{2})/;

function asRecord(value: unknown): RawRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as RawRecord)
    : null;
}

function asNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function asFiniteNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function parseDurationMinutes(value: unknown): number | undefined {
  const numeric = asFiniteNumber(value);
  if (numeric !== undefined && numeric > 0) return Math.round(numeric);
  if (typeof value !== 'string') return undefined;

  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const hourMatch = trimmed.match(/(\d+)\s*(?:h|giờ|gio)/i);
  const minuteMatch = trimmed.match(/(\d+)\s*(?:m|p|phút|phut)/i);
  const hours = hourMatch ? Number(hourMatch[1]) : 0;
  const minutes = minuteMatch ? Number(minuteMatch[1]) : 0;

  if (hours > 0 || minutes > 0) {
    return hours * 60 + minutes;
  }

  return undefined;
}

function normalizeDateTimeValue(
  timeValue: unknown,
  fallbackDate?: string,
  addDayIfBefore?: string
): string {
  const raw = asNonEmptyString(timeValue);
  if (!raw) {
    return fallbackDate ?? '';
  }

  const timeMatch = raw.match(TIME_ONLY_REGEX);
  if (timeMatch && fallbackDate) {
    const dateMatch = fallbackDate.match(DATE_ONLY_REGEX);
    if (dateMatch?.[1]) {
      const hh = timeMatch[1]!.padStart(2, '0');
      const mm = timeMatch[2]!;
      const ss = timeMatch[3] ?? '00';
      let combined = `${dateMatch[1]}T${hh}:${mm}:${ss}`;

      if (addDayIfBefore) {
        const startMs = Date.parse(addDayIfBefore);
        const endMs = Date.parse(combined);
        if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs < startMs) {
          const next = new Date(endMs);
          next.setDate(next.getDate() + 1);
          const y = next.getFullYear();
          const m = String(next.getMonth() + 1).padStart(2, '0');
          const d = String(next.getDate()).padStart(2, '0');
          combined = `${y}-${m}-${d}T${hh}:${mm}:${ss}`;
        }
      }

      return combined;
    }
  }

  return raw;
}

function normalizeVehicleType(value: unknown): VehicleType {
  const normalized = asNonEmptyString(value)?.toUpperCase();
  if (
    normalized === 'STANDARD' ||
    normalized === 'VIP' ||
    normalized === 'LIMOUSINE' ||
    normalized === 'SLEEPER' ||
    normalized === 'SLEEPER_BUS'
  ) {
    return normalized;
  }
  return 'STANDARD';
}

function normalizeStopPoints(value: unknown): RoutePickupPoint[] {
  if (!Array.isArray(value)) return [];
  const points: RoutePickupPoint[] = [];
  for (const item of value) {
    const rec = asRecord(item);
    if (!rec) continue;
    const location = asNonEmptyString(rec.location) ?? asNonEmptyString(rec.name) ?? '';
    const address = asNonEmptyString(rec.address) ?? '';
    const time = asNonEmptyString(rec.time) ?? '';
    if (!location && !address) continue;
    points.push({
      id: asNonEmptyString(rec.id),
      time,
      location: location || address,
      address,
    });
  }
  return points;
}

function normalizeOperator(
  rawRoute: RawRecord | null,
  rawBooking: RawRecord
): RouteOperator | undefined {
  const opRec = asRecord(rawRoute?.operator) ?? asRecord(rawBooking.operator);
  const firstName = asNonEmptyString(opRec?.firstName);
  const lastName = asNonEmptyString(opRec?.lastName);
  const joinedName = [firstName, lastName].filter(Boolean).join(' ').trim();
  const name =
    asNonEmptyString(opRec?.name) ??
    (joinedName || undefined) ??
    asNonEmptyString(rawRoute?.operatorName) ??
    asNonEmptyString(rawBooking.operatorName);
  const id =
    asNonEmptyString(opRec?.id) ??
    asNonEmptyString(rawRoute?.operatorId) ??
    asNonEmptyString(rawBooking.operatorId) ??
    '';
  const operatorAvatarUrl =
    asNonEmptyString(opRec?.operatorAvatarUrl) ??
    asNonEmptyString(opRec?.logoUrl) ??
    asNonEmptyString(opRec?.logo) ??
    null;

  if (!id && !name && !operatorAvatarUrl) {
    return undefined;
  }

  return {
    id,
    firstName,
    lastName,
    name,
    logo: operatorAvatarUrl ?? undefined,
    operatorAvatarUrl,
    rating: asFiniteNumber(opRec?.rating) ?? null,
    reviewCount: asFiniteNumber(opRec?.reviewCount),
    totalTrips: asFiniteNumber(opRec?.totalTrips),
  };
}

function normalizePassengers(raw: RawRecord): Passenger[] {
  if (!Array.isArray(raw.passengers)) return [];
  const passengers: Passenger[] = [];

  for (const entry of raw.passengers) {
    const rec = asRecord(entry);
    if (!rec) continue;

    let firstName = asNonEmptyString(rec.firstName) ?? '';
    let lastName = asNonEmptyString(rec.lastName) ?? '';
    const fullName = asNonEmptyString(rec.fullName);

    if (!firstName && !lastName && fullName) {
      const parts = fullName.split(/\s+/).filter(Boolean);
      if (parts.length === 1) {
        firstName = parts[0]!;
      } else {
        lastName = parts[0]!;
        firstName = parts.slice(1).join(' ');
      }
    }

    const seatNumber = asNonEmptyString(rec.seatNumber) ?? asNonEmptyString(rec.seat) ?? '';
    passengers.push({
      firstName,
      lastName,
      seatNumber,
      idNumber: asNonEmptyString(rec.idNumber),
      dateOfBirth: asNonEmptyString(rec.dateOfBirth),
      phone: asNonEmptyString(rec.phone),
    });
  }

  return passengers;
}

function normalizeSeats(raw: RawRecord, passengers: Passenger[]): string[] {
  const fromSeats: string[] = [];
  if (Array.isArray(raw.seats)) {
    for (const item of raw.seats) {
      if (typeof item === 'string' && item.trim()) {
        fromSeats.push(item.trim());
      } else {
        const rec = asRecord(item);
        const seatNum = asNonEmptyString(rec?.seatNumber) ?? asNonEmptyString(rec?.seatLabel);
        if (seatNum) fromSeats.push(seatNum);
      }
    }
  }

  if (fromSeats.length > 0) return fromSeats;

  return passengers.map((p) => p.seatNumber).filter((s): s is string => Boolean(s && s.trim()));
}

function extractTotalAmount(raw: RawRecord): number {
  const totalPriceObj = asRecord(raw.totalPrice);
  if (totalPriceObj) {
    const breakdown = asRecord(totalPriceObj.breakdown);
    const amount =
      asFiniteNumber(totalPriceObj.amount) ??
      asFiniteNumber(totalPriceObj.total) ??
      asFiniteNumber(breakdown?.total);
    if (amount !== undefined) return amount;
  }

  return (
    asFiniteNumber(raw.totalAmount) ??
    asFiniteNumber(raw.totalPrice) ??
    asFiniteNumber(raw.ticketPrice) ??
    0
  );
}

/**
 * Normalize backend BookingDetailResponse (nested route, bookingId, totalPrice object)
 * as well as flat/legacy shapes into the canonical `@vexeviet/types` `Booking` shape.
 * Never fabricates placeholder route names or dates when absent.
 */
export function normalizeBooking(input: unknown): Booking {
  const raw = asRecord(input) ?? {};
  const rawRoute = asRecord(raw.route);

  const id = asNonEmptyString(raw.id) ?? asNonEmptyString(raw.bookingId) ?? '';
  const bookingId = asNonEmptyString(raw.bookingId) ?? id;
  const routeId = asNonEmptyString(raw.routeId) ?? asNonEmptyString(rawRoute?.id) ?? '';

  const rawDepartureDate = asNonEmptyString(raw.departureDate);
  const departureTime = normalizeDateTimeValue(
    rawRoute?.departureTime ?? raw.departureTime,
    rawDepartureDate
  );
  const arrivalTime = normalizeDateTimeValue(
    rawRoute?.arrivalTime ?? raw.arrivalTime,
    rawDepartureDate ?? (departureTime.match(DATE_ONLY_REGEX)?.[1] || undefined),
    departureTime || undefined
  );

  let duration =
    parseDurationMinutes(rawRoute?.duration ?? raw.duration) ?? 0;
  if (duration === 0 && departureTime && arrivalTime) {
    const depMs = Date.parse(departureTime);
    const arrMs = Date.parse(arrivalTime);
    if (!Number.isNaN(depMs) && !Number.isNaN(arrMs) && arrMs > depMs) {
      duration = Math.round((arrMs - depMs) / 60000);
    }
  }

  const origin =
    asNonEmptyString(rawRoute?.origin) ??
    asNonEmptyString(rawRoute?.from) ??
    asNonEmptyString(rawRoute?.fromCity) ??
    asNonEmptyString(rawRoute?.departureCity) ??
    asNonEmptyString(raw.origin) ??
    asNonEmptyString(raw.from) ??
    '';
  const destination =
    asNonEmptyString(rawRoute?.destination) ??
    asNonEmptyString(rawRoute?.to) ??
    asNonEmptyString(rawRoute?.toCity) ??
    asNonEmptyString(rawRoute?.arrivalCity) ??
    asNonEmptyString(raw.destination) ??
    asNonEmptyString(raw.to) ??
    '';

  const departureLocation =
    asNonEmptyString(rawRoute?.departureLocation) ??
    asNonEmptyString(raw.departureLocation);
  const arrivalLocation =
    asNonEmptyString(rawRoute?.arrivalLocation) ??
    asNonEmptyString(raw.arrivalLocation);

  const operator = normalizeOperator(rawRoute, raw);
  const licensePlate =
    asNonEmptyString(rawRoute?.licensePlate) ?? asNonEmptyString(raw.licensePlate);
  const rawBusType = rawRoute?.busType ?? rawRoute?.vehicleType ?? raw.busType;

  const hasRouteData = Boolean(
    rawRoute ||
      routeId ||
      origin ||
      destination ||
      departureLocation ||
      arrivalLocation ||
      departureTime ||
      arrivalTime ||
      operator ||
      licensePlate ||
      rawBusType
  );

  const normalizedRoute: Route | undefined = hasRouteData
    ? {
        id: routeId,
        name: asNonEmptyString(rawRoute?.name) ?? asNonEmptyString(raw.routeName),
        operatorId:
          asNonEmptyString(rawRoute?.operatorId) ?? operator?.id ?? '',
        origin,
        destination,
        departureLocation,
        arrivalLocation,
        departureTime,
        arrivalTime,
        duration,
        price: asFiniteNumber(rawRoute?.price) ?? 0,
        availableSeats: asFiniteNumber(rawRoute?.availableSeats) ?? 0,
        totalSeats: asFiniteNumber(rawRoute?.totalSeats) ?? 0,
        busType: normalizeVehicleType(rawBusType),
        amenities: Array.isArray(rawRoute?.amenities)
          ? rawRoute.amenities.filter((a): a is string => typeof a === 'string')
          : [],
        status: 'ACTIVE',
        licensePlate,
        pickupPoints: normalizeStopPoints(rawRoute?.pickupPoints ?? raw.pickupPoints),
        dropoffPoints: normalizeStopPoints(
          rawRoute?.dropoffPoints ?? raw.dropoffPoints
        ) as RouteDropoffPoint[],
        operator,
      }
    : undefined;

  const passengers = normalizePassengers(raw);
  const seats = normalizeSeats(raw, passengers);
  const totalAmount = extractTotalAmount(raw);

  const contactRec = asRecord(raw.contactInfo);
  const contactInfo = {
    email: asNonEmptyString(contactRec?.email) ?? asNonEmptyString(raw.contactEmail) ?? '',
    phone: asNonEmptyString(contactRec?.phone) ?? asNonEmptyString(raw.contactPhone) ?? '',
    fullName: asNonEmptyString(contactRec?.fullName) ?? asNonEmptyString(raw.customerName),
  };

  const departureDate =
    rawDepartureDate ??
    (departureTime.match(DATE_ONLY_REGEX)?.[1] ?? '');

  const rawStatus = asNonEmptyString(raw.status)?.toUpperCase();
  const status: BookingStatus =
    rawStatus === 'PENDING' ||
    rawStatus === 'CONFIRMED' ||
    rawStatus === 'CANCELLED' ||
    rawStatus === 'COMPLETED' ||
    rawStatus === 'EXPIRED'
      ? rawStatus
      : 'PENDING';

  const totalPriceObj = asRecord(raw.totalPrice);
  const breakdownObj = asRecord(totalPriceObj?.breakdown);
  const totalPrice: Booking['totalPrice'] = totalPriceObj
    ? {
        amount: totalAmount,
        currency: asNonEmptyString(totalPriceObj.currency) ?? 'VND',
        breakdown: breakdownObj
          ? {
              tickets: asFiniteNumber(breakdownObj.tickets),
              serviceFee: asFiniteNumber(breakdownObj.serviceFee),
              discount: asFiniteNumber(breakdownObj.discount),
              total: asFiniteNumber(breakdownObj.total) ?? totalAmount,
            }
          : undefined,
      }
    : asFiniteNumber(raw.totalPrice);

  return {
    id,
    bookingId: bookingId || undefined,
    bookingCode: asNonEmptyString(raw.bookingCode) ?? '',
    userId: asNonEmptyString(raw.userId) ?? '',
    routeId,
    departureDate,
    status,
    totalAmount,
    totalPrice,
    passengers,
    seats,
    pickupPointId: asNonEmptyString(raw.pickupPointId) ?? '',
    dropoffPointId: asNonEmptyString(raw.dropoffPointId) ?? '',
    contactInfo,
    paymentDeadline: asNonEmptyString(raw.paymentDeadline) ?? '',
    createdAt: asNonEmptyString(raw.createdAt) ?? '',
    updatedAt: asNonEmptyString(raw.updatedAt),
    route: normalizedRoute,
  };
}

export type CreateBookingPayload = CreateBookingRequest & {
  promoCode?: string;
};

export interface ValidateVoucherRequest {
  code: string;
  subtotal: number;
  routeId?: string;
  operatorId?: string;
}

export interface ValidateVoucherResponse {
  valid: boolean;
  code: string;
  title?: string;
  description?: string;
  discountType?: 'PERCENT' | 'FIXED';
  discountValue?: number;
  maxDiscount?: number;
  minOrderAmount?: number;
  discountAmount: number;
  finalAmount: number;
  reason?: 'INVALID_CODE' | 'MIN_ORDER_NOT_MET' | string;
  message?: string;
}

export interface BookingShareTokenResponse {
  token: string;
  sharePath: string;
  expiresAt: string;
}

export interface SharedBookingStopPoint {
  id?: string;
  time?: string;
  location?: string;
  name?: string;
  address?: string;
}

export interface SharedBookingInfo {
  bookingCode: string;
  status: BookingStatus;
  departureDate: string;
  seatCount: number;
  seats: string[];
  route: {
    id: string;
    name?: string;
    origin: string;
    destination: string;
    departureLocation?: string | null;
    arrivalLocation?: string | null;
    departureTime: string;
    arrivalTime: string;
    duration: number;
    busType: string;
    licensePlate?: string | null;
    operator?: {
      id: string;
      name: string;
      operatorAvatarUrl?: string | null;
    } | null;
    pickupPoint?: SharedBookingStopPoint | null;
    dropoffPoint?: SharedBookingStopPoint | null;
  };
  expiresAt: string;
}

export interface BookingLookupParams {
  code?: string;
  phone?: string;
  email?: string;
}

export interface LookupBookingItem extends Booking {
  maskedContact?: {
    email?: string | null;
    phone?: string | null;
  };
  seatCount?: number;
}

export interface BookingLookupResult {
  bookings: LookupBookingItem[];
  total: number;
}

// ========================
// Booking API Functions
// ========================

/**
 * Create a new booking
 */
export async function createBooking(data: CreateBookingPayload): Promise<CreateBookingResponse> {
  const response = await apiClient.post<ApiResponse<CreateBookingResponse>>(
    API_ENDPOINTS.BOOKINGS_CREATE,
    data
  );
  const payload = response.data.data;
  const totalAmount =
    payload.totalAmount ??
    payload.totalPrice?.amount ??
    payload.totalPrice?.breakdown?.total;

  return {
    ...payload,
    ...(totalAmount !== undefined ? { totalAmount } : {}),
  };
}

/**
 * Validate a promo voucher code against booking subtotal
 */
export async function validateVoucher(
  data: ValidateVoucherRequest
): Promise<ValidateVoucherResponse> {
  const response = await apiClient.post<ApiResponse<ValidateVoucherResponse>>(
    '/vouchers/validate',
    {
      ...data,
      code: data.code.trim().toUpperCase(),
    }
  );
  return response.data.data;
}

/**
 * Create an expiring HMAC-signed Trip Safety Share token for a booking
 */
export async function createBookingShareToken(
  bookingId: string
): Promise<BookingShareTokenResponse> {
  const response = await apiClient.post<ApiResponse<BookingShareTokenResponse>>(
    `/bookings/${encodeURIComponent(bookingId)}/share-token`
  );
  return response.data.data;
}

/**
 * Fetch sanitized public trip information using a Trip Safety Share token
 */
export async function getSharedBooking(token: string): Promise<SharedBookingInfo> {
  const response = await apiClient.get<ApiResponse<SharedBookingInfo>>(
    `/bookings/shared/${encodeURIComponent(token)}`
  );
  return response.data.data;
}

/**
 * Public multi-mode booking lookup by code, phone, and/or email
 */
export async function lookupBookings(
  params: BookingLookupParams
): Promise<BookingLookupResult> {
  const query: Record<string, string> = {};
  if (params.code?.trim()) query.code = params.code.trim().toUpperCase();
  if (params.phone?.trim()) query.phone = params.phone.replace(/\s+/g, '').trim();
  if (params.email?.trim()) query.email = params.email.trim();

  const response = await apiClient.get<
    ApiResponse<{ bookings?: unknown[]; total?: number }>
  >('/bookings/lookup', { params: query });

  const data = response.data.data;
  const rawList = Array.isArray(data?.bookings) ? data.bookings : [];
  const bookings: LookupBookingItem[] = rawList.map((item) => {
    const rec = asRecord(item) ?? {};
    const maskedRec = asRecord(rec.maskedContact);
    const normalized = normalizeBooking(item);
    return {
      ...normalized,
      ...(maskedRec
        ? {
            maskedContact: {
              email: asNonEmptyString(maskedRec.email) ?? null,
              phone: asNonEmptyString(maskedRec.phone) ?? null,
            },
          }
        : {}),
      ...(asFiniteNumber(rec.seatCount) !== undefined
        ? { seatCount: asFiniteNumber(rec.seatCount) }
        : {}),
    };
  });

  return {
    bookings,
    total: asFiniteNumber(data?.total) ?? bookings.length,
  };
}

/**
 * Get user's bookings
 */
export async function getMyBookings(): Promise<Booking[]> {
  const response = await apiClient.get<ApiResponse<Booking[]>>(
    API_ENDPOINTS.BOOKINGS_MY
  );
  const payload = response.data.data;
  if (!Array.isArray(payload)) {
    return [];
  }
  return payload.map((item) => normalizeBooking(item));
}

/**
 * Get booking by ID
 */
export async function getBookingById(id: string): Promise<Booking> {
  const response = await apiClient.get<ApiResponse<Booking>>(
    API_ENDPOINTS.BOOKINGS_BY_ID(id)
  );
  return normalizeBooking(response.data.data);
}

/**
 * Cancel a booking
 */
export async function cancelBooking(id: string, data?: CancelBookingRequest): Promise<CancelBookingResponse> {
  const response = await apiClient.post<ApiResponse<CancelBookingResponse>>(
    API_ENDPOINTS.BOOKINGS_CANCEL(id),
    data || {}
  );
  return response.data.data;
}

/**
 * Get booking by booking code (public - no auth required)
 */
export async function getBookingByCode(code: string): Promise<Booking> {
  const response = await apiClient.get<ApiResponse<Booking>>(
    API_ENDPOINTS.BOOKINGS_BY_CODE(code)
  );
  return normalizeBooking(response.data.data);
}

/**
 * Confirm a booking (Internal API - called by Payment Service)
 */
export async function confirmBooking(id: string): Promise<ConfirmBookingResponse> {
  const response = await apiClient.post<ApiResponse<ConfirmBookingResponse>>(
    API_ENDPOINTS.BOOKINGS_CONFIRM(id)
  );
  return response.data.data;
}

// ========================
// Seat API Functions
// ========================

/**
 * Get seat availability for a route
 */
export async function getSeatAvailability(routeId: string, departureDate: string): Promise<SeatAvailability> {
  const response = await apiClient.get<ApiResponse<SeatAvailability>>(
    `${API_ENDPOINTS.SEATS_AVAILABILITY}?routeId=${routeId}&departureDate=${departureDate}`
  );
  return response.data.data;
}

/**
 * Check if specific seats are available
 */
export async function checkSeats(data: CheckSeatsRequest): Promise<CheckSeatsResponse> {
  const response = await apiClient.post<ApiResponse<CheckSeatsResponse>>(
    API_ENDPOINTS.SEATS_CHECK,
    data
  );
  return response.data.data;
}

/**
 * Hold seats temporarily (15 minutes by default)
 */
export async function holdSeats(data: HoldSeatsRequest): Promise<HoldSeatsResponse> {
  const response = await apiClient.post<ApiResponse<HoldSeatsResponse>>(
    API_ENDPOINTS.SEATS_HOLD,
    data
  );
  return response.data.data;
}

/**
 * Release held seats
 */
export async function releaseSeats(data: ReleaseSeatsRequest): Promise<ReleaseSeatsResponse> {
  const response = await apiClient.post<ApiResponse<ReleaseSeatsResponse>>(
    API_ENDPOINTS.SEATS_RELEASE,
    data
  );
  return response.data.data;
}

// ========================
// Idempotency Key Helper
// ========================

/**
 * Generate a unique idempotency key for booking
 */
export function generateIdempotencyKey(): string {
  return crypto.randomUUID();
}

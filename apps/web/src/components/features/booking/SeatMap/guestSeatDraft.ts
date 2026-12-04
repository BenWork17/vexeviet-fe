import type { SeatPreferenceId } from './seatRecommender';

const GUEST_SEAT_DRAFT_KEY = 'vexeviet_guest_seat_draft';
const DRAFT_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface GuestSeatDraft {
  routeId: string;
  departureDate: string;
  selectedSeats: string[]; // seatNumber labels (e.g. A3-L)
  totalPrice: number;
  savedAt: number;
}

export interface BookingQueryContext {
  targetPassengers: number | null;
  returnDate: string | null;
  returnDateDisplay: string | null;
  departureDateParam: string | null;
  isRoundTrip: boolean;
}

function isIsoYmd(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value.trim()));
}

function formatYmdToVi(ymd: string): string {
  const [year, month, day] = ymd.split('-');
  if (!year || !month || !day) return ymd;
  return `${day}/${month}/${year}`;
}

export function parseBookingQueryContext(
  params: Pick<URLSearchParams, 'get'> | null | undefined
): BookingQueryContext {
  if (!params) {
    return {
      targetPassengers: null,
      returnDate: null,
      returnDateDisplay: null,
      departureDateParam: null,
      isRoundTrip: false,
    };
  }

  const rawPassengers = params.get('passengers');
  let targetPassengers: number | null = null;
  if (rawPassengers) {
    const parsed = Number.parseInt(rawPassengers, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      targetPassengers = Math.min(5, Math.max(1, parsed));
    }
  }

  const rawReturn = params.get('returnDate');
  const returnDate = isIsoYmd(rawReturn) ? rawReturn.trim() : null;
  const rawDeparture = params.get('departureDate') || params.get('date');
  const departureDateParam = isIsoYmd(rawDeparture) ? rawDeparture.trim() : null;
  const tripType = params.get('tripType');
  const isRoundTrip = Boolean(returnDate) || tripType === 'round-trip';

  return {
    targetPassengers,
    returnDate,
    returnDateDisplay: returnDate ? formatYmdToVi(returnDate) : null,
    departureDateParam,
    isRoundTrip,
  };
}

export function saveGuestSeatDraft(draft: Omit<GuestSeatDraft, 'savedAt'>): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: GuestSeatDraft = {
      ...draft,
      savedAt: Date.now(),
    };
    sessionStorage.setItem(GUEST_SEAT_DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function loadGuestSeatDraft(routeId: string): GuestSeatDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(GUEST_SEAT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestSeatDraft;
    if (!parsed || typeof parsed !== 'object' || parsed.routeId !== routeId) {
      return null;
    }
    if (!parsed.savedAt || Date.now() - parsed.savedAt > DRAFT_TTL_MS) {
      sessionStorage.removeItem(GUEST_SEAT_DRAFT_KEY);
      return null;
    }
    if (!Array.isArray(parsed.selectedSeats) || parsed.selectedSeats.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(GUEST_SEAT_DRAFT_KEY);
    return null;
  }
}

export function clearGuestSeatDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(GUEST_SEAT_DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Determine which recommended seats to select on 1-click "Chọn nhanh ghế gợi ý".
 */
export function pickQuickRecommendedSeatIds(
  recommendedIds: string[],
  preference: SeatPreferenceId,
  targetPassengers: number | null
): string[] {
  if (recommendedIds.length === 0) return [];
  if (preference === 'couple-family') {
    const desired = Math.min(recommendedIds.length, Math.max(2, Math.min(targetPassengers ?? 2, 5)));
    return recommendedIds.slice(0, desired);
  }
  const desired = Math.min(recommendedIds.length, Math.max(1, Math.min(targetPassengers ?? 1, 3)));
  return recommendedIds.slice(0, desired);
}

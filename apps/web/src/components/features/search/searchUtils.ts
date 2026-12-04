import type { Route } from '@vexeviet/types';
import type { DepartureTimeSlotId, SearchFilters } from '@/store/slices/searchSlice';

export type TripType = 'one-way' | 'round-trip';

export const MAX_SEARCH_PASSENGERS = 5;
export const MIN_SEARCH_PASSENGERS = 1;
export const RECENT_SEARCHES_STORAGE_KEY = 'vexeviet_recent_searches_v1';
export const MAX_RECENT_SEARCHES = 5;

export interface RecentSearchItem {
  origin: string;
  destination: string;
  departureDate?: string;
  returnDate?: string;
  tripType: TripType;
  passengers: number;
  searchedAt: string;
}

export interface DepartureTimeSlotOption {
  id: DepartureTimeSlotId;
  label: string;
  rangeLabel: string;
  startHour: number;
  endHour: number;
}

export const DEPARTURE_TIME_SLOTS: readonly DepartureTimeSlotOption[] = [
  { id: 'early-morning', label: 'Sáng sớm', rangeLabel: '00:00 - 06:00', startHour: 0, endHour: 6 },
  { id: 'morning', label: 'Buổi sáng', rangeLabel: '06:00 - 12:00', startHour: 6, endHour: 12 },
  { id: 'afternoon', label: 'Buổi chiều', rangeLabel: '12:00 - 18:00', startHour: 12, endHour: 18 },
  { id: 'evening', label: 'Buổi tối', rangeLabel: '18:00 - 24:00', startHour: 18, endHour: 24 },
] as const;

export const BUS_TYPE_LABELS: Record<string, string> = {
  STANDARD: 'Tiêu chuẩn',
  VIP: 'VIP',
  LIMOUSINE: 'Limousine',
  SLEEPER: 'Giường nằm',
  SLEEPER_BUS: 'Giường nằm',
};

export const AMENITY_LABELS: Record<string, string> = {
  wifi: 'WiFi',
  ac: 'Điều hòa',
  toilet: 'Nhà vệ sinh',
  water: 'Nước uống',
  blanket: 'Chăn',
  'massage-seat': 'Ghế massage',
};

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addLocalDays(date: Date, days: number): Date {
  const result = startOfLocalDay(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function formatLocalDateParam(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateParam(dateStr: string | null | undefined): Date | undefined {
  if (!dateStr) return undefined;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(year, month - 1, day);
    if (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    ) {
      return parsed;
    }
    return undefined;
  }
  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? undefined : startOfLocalDay(fallback);
}

export function compareCalendarDays(a: Date, b: Date): number {
  const timeA = startOfLocalDay(a).getTime();
  const timeB = startOfLocalDay(b).getTime();
  if (timeA === timeB) return 0;
  return timeA < timeB ? -1 : 1;
}

export function isSameLocalDay(a: Date | undefined, b: Date | undefined): boolean {
  if (!a || !b) return false;
  return compareCalendarDays(a, b) === 0;
}

export function getUpcomingWeekendDate(baseDate: Date = new Date()): Date {
  const today = startOfLocalDay(baseDate);
  const dayOfWeek = today.getDay(); // 0 = Sun, 6 = Sat
  if (dayOfWeek === 6) {
    return today;
  }
  const daysUntilSaturday = dayOfWeek === 0 ? 6 : 6 - dayOfWeek;
  return addLocalDays(today, daysUntilSaturday);
}

export interface QuickDatePreset {
  id: 'today' | 'tomorrow' | 'weekend';
  label: string;
  date: Date;
}

export function getQuickDatePresets(baseDate: Date = new Date()): QuickDatePreset[] {
  const today = startOfLocalDay(baseDate);
  const tomorrow = addLocalDays(today, 1);
  const weekend = getUpcomingWeekendDate(today);
  return [
    { id: 'today', label: 'Hôm nay', date: today },
    { id: 'tomorrow', label: 'Ngày mai', date: tomorrow },
    { id: 'weekend', label: 'Cuối tuần', date: weekend },
  ];
}

export function clampPassengers(value: number | string | null | undefined): number {
  const parsed = typeof value === 'number' ? value : parseInt(String(value ?? ''), 10);
  if (Number.isNaN(parsed)) return MIN_SEARCH_PASSENGERS;
  return Math.min(MAX_SEARCH_PASSENGERS, Math.max(MIN_SEARCH_PASSENGERS, parsed));
}

export function buildSearchQueryString(params: {
  origin: string;
  destination: string;
  departureDate?: Date | string;
  returnDate?: Date | string;
  tripType?: TripType;
  passengers?: number;
}): string {
  const search = new URLSearchParams();
  if (params.origin) search.set('origin', params.origin);
  if (params.destination) search.set('destination', params.destination);

  if (params.departureDate) {
    const depStr =
      typeof params.departureDate === 'string'
        ? params.departureDate
        : formatLocalDateParam(params.departureDate);
    search.set('departureDate', depStr);
  }

  search.set('passengers', String(clampPassengers(params.passengers ?? 1)));

  const effectiveTripType: TripType =
    params.tripType === 'round-trip' || Boolean(params.returnDate) ? 'round-trip' : 'one-way';

  if (effectiveTripType === 'round-trip' && params.returnDate) {
    const retStr =
      typeof params.returnDate === 'string'
        ? params.returnDate
        : formatLocalDateParam(params.returnDate);
    search.set('tripType', 'round-trip');
    search.set('returnDate', retStr);
  } else {
    search.set('tripType', 'one-way');
  }

  return search.toString();
}

export function buildSearchUrl(params: Parameters<typeof buildSearchQueryString>[0]): string {
  const qs = buildSearchQueryString(params);
  return qs ? `/search?${qs}` : '/search';
}

export function buildBookingUrl(params: {
  routeId: string;
  departureDate?: Date | string;
  returnDate?: Date | string;
  passengers?: number;
  tripType?: TripType;
}): string {
  const query = new URLSearchParams();
  if (params.departureDate) {
    const depStr =
      typeof params.departureDate === 'string'
        ? params.departureDate
        : formatLocalDateParam(params.departureDate);
    query.set('date', depStr);
    query.set('departureDate', depStr);
  }
  query.set('passengers', String(clampPassengers(params.passengers ?? 1)));

  if (params.returnDate && params.tripType !== 'one-way') {
    const retStr =
      typeof params.returnDate === 'string'
        ? params.returnDate
        : formatLocalDateParam(params.returnDate);
    query.set('returnDate', retStr);
    query.set('tripType', 'round-trip');
  }

  const qs = query.toString();
  return qs ? `/booking/${params.routeId}?${qs}` : `/booking/${params.routeId}`;
}

export function loadRecentSearches(): RecentSearchItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentSearchItem =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof item.origin === 'string' &&
              typeof item.destination === 'string' &&
              item.origin.trim().length > 0 &&
              item.destination.trim().length > 0
          )
      )
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function saveRecentSearch(input: Omit<RecentSearchItem, 'searchedAt'>): RecentSearchItem[] {
  const origin = input.origin.trim();
  const destination = input.destination.trim();
  if (!origin || !destination) return loadRecentSearches();

  const existing = loadRecentSearches();
  const normalizedKey = `${origin.toLowerCase()}::${destination.toLowerCase()}::${input.tripType}`;
  const nextEntry: RecentSearchItem = {
    origin,
    destination,
    departureDate: input.departureDate,
    returnDate: input.tripType === 'round-trip' ? input.returnDate : undefined,
    tripType: input.tripType,
    passengers: clampPassengers(input.passengers),
    searchedAt: new Date().toISOString(),
  };

  const merged = [
    nextEntry,
    ...existing.filter(
      (item) =>
        `${item.origin.toLowerCase()}::${item.destination.toLowerCase()}::${item.tripType}` !==
        normalizedKey
    ),
  ].slice(0, MAX_RECENT_SEARCHES);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota errors
    }
  }

  return merged;
}

export function clearRecentSearches(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function normalizeBusTypeKey(busType?: string): string {
  const upper = (busType || '').toUpperCase();
  if (upper === 'SLEEPER_BUS') return 'SLEEPER';
  return upper;
}

export function getRouteOperatorName(route: Route): string {
  if (route.operator?.name?.trim()) return route.operator.name.trim();
  const fullName = [route.operator?.firstName, route.operator?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  return fullName || 'Nhà xe VeXeViet';
}

export function normalizeAmenityTokens(amenity: unknown): string[] {
  const raw =
    typeof amenity === 'string'
      ? amenity
      : amenity && typeof amenity === 'object'
        ? `${(amenity as { id?: string }).id ?? ''} ${(amenity as { name?: string }).name ?? ''}`
        : '';
  const lower = raw.toLowerCase().trim();
  if (!lower) return [];
  const tokens = new Set<string>([lower]);
  if (lower.includes('wifi') || lower.includes('wi-fi')) tokens.add('wifi');
  if (
    lower.includes('air') ||
    lower === 'ac' ||
    lower.includes('điều hòa') ||
    lower.includes('dieu hoa')
  ) {
    tokens.add('ac');
  }
  if (lower.includes('toilet') || lower.includes('wc') || lower.includes('vệ sinh')) {
    tokens.add('toilet');
  }
  if (lower.includes('water') || lower.includes('nước') || lower.includes('nuoc')) {
    tokens.add('water');
  }
  if (lower.includes('blanket') || lower.includes('chăn') || lower.includes('chan')) {
    tokens.add('blanket');
  }
  if (lower.includes('massage')) {
    tokens.add('massage-seat');
  }
  return Array.from(tokens);
}

export function extractDepartureHour(departureTime: string): number {
  if (!departureTime) return 0;
  if (departureTime.includes('T')) {
    const parsed = new Date(departureTime);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.getHours();
    }
  }
  const hour = parseInt(departureTime.split(':')[0] || '0', 10);
  return Number.isNaN(hour) ? 0 : hour;
}

export function matchesTimeSlot(departureHour: number, slotId: DepartureTimeSlotId): boolean {
  const slot = DEPARTURE_TIME_SLOTS.find((item) => item.id === slotId);
  if (!slot) return true;
  if (slot.endHour >= 24) {
    return departureHour >= slot.startHour && departureHour <= 23;
  }
  return departureHour >= slot.startHour && departureHour < slot.endHour;
}

export function applySearchFiltersAndSort(
  routes: Route[],
  filters: SearchFilters,
  sortBy: 'price' | 'duration' | 'departure' | 'rating',
  sortOrder: 'asc' | 'desc'
): Route[] {
  let filtered = [...routes];

  if (filters.minPrice !== undefined) {
    filtered = filtered.filter((r) => {
      const price = typeof r.price === 'string' ? parseFloat(r.price) : r.price;
      return price >= filters.minPrice!;
    });
  }
  if (filters.maxPrice !== undefined) {
    filtered = filtered.filter((r) => {
      const price = typeof r.price === 'string' ? parseFloat(r.price) : r.price;
      return price <= filters.maxPrice!;
    });
  }

  if (filters.busTypes && filters.busTypes.length > 0) {
    const normalizedFilterTypes = filters.busTypes.map(normalizeBusTypeKey);
    filtered = filtered.filter((r) =>
      normalizedFilterTypes.includes(normalizeBusTypeKey(r.busType))
    );
  }

  if (filters.operators && filters.operators.length > 0) {
    const selectedOperators = new Set(filters.operators.map((name) => name.toLowerCase()));
    filtered = filtered.filter((r) =>
      selectedOperators.has(getRouteOperatorName(r).toLowerCase())
    );
  }

  if (filters.minRating !== undefined && filters.minRating > 0) {
    filtered = filtered.filter((r) => (r.operator?.rating ?? 0) >= filters.minRating!);
  }

  if (filters.amenities && filters.amenities.length > 0) {
    filtered = filtered.filter((r) => {
      const routeAmenitySet = new Set(
        (r.amenities ?? []).flatMap((item) => normalizeAmenityTokens(item))
      );
      return filters.amenities!.every((a: string) => routeAmenitySet.has(a.toLowerCase()));
    });
  }

  if (filters.departureTimeSlots && filters.departureTimeSlots.length > 0) {
    filtered = filtered.filter((r) => {
      const hour = extractDepartureHour(r.departureTime);
      return filters.departureTimeSlots!.some((slotId) => matchesTimeSlot(hour, slotId));
    });
  } else if (filters.departureTimeRange) {
    const { start, end } = filters.departureTimeRange;
    const startHour = parseInt(start.split(':')[0] || '0', 10);
    const endHour = parseInt(end.split(':')[0] || '0', 10);
    filtered = filtered.filter((r) => {
      const hour = extractDepartureHour(r.departureTime);
      if (endHour === 24 || endHour === 0) {
        return hour >= startHour;
      }
      return hour >= startHour && hour < endHour;
    });
  }

  filtered.sort((a, b) => {
    let comparison = 0;
    const priceA = typeof a.price === 'string' ? parseFloat(a.price) : a.price;
    const priceB = typeof b.price === 'string' ? parseFloat(b.price) : b.price;

    switch (sortBy) {
      case 'price':
        comparison = priceA - priceB;
        break;
      case 'duration': {
        const durationA = typeof a.duration === 'number' ? a.duration : 0;
        const durationB = typeof b.duration === 'number' ? b.duration : 0;
        comparison = durationA - durationB;
        break;
      }
      case 'departure':
        comparison = a.departureTime.localeCompare(b.departureTime);
        break;
      case 'rating': {
        const ratingA = a.operator?.rating ?? 0;
        const ratingB = b.operator?.rating ?? 0;
        comparison = ratingA - ratingB;
        break;
      }
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  return filtered;
}

export function countActiveSearchFilters(
  filters: SearchFilters,
  priceBounds: { min: number; max: number } = { min: 0, max: 2000000 }
): number {
  const hasPriceFilter =
    (filters.minPrice !== undefined && filters.minPrice > priceBounds.min) ||
    (filters.maxPrice !== undefined && filters.maxPrice < priceBounds.max);

  return (
    (hasPriceFilter ? 1 : 0) +
    (filters.departureTimeSlots?.length ?? 0) +
    (!filters.departureTimeSlots?.length && filters.departureTimeRange ? 1 : 0) +
    (filters.busTypes?.length ?? 0) +
    (filters.operators?.length ?? 0) +
    (filters.minRating ? 1 : 0) +
    (filters.amenities?.length ?? 0)
  );
}

export function buildGoogleMapsSearchUrl(location: string, address?: string, city?: string): string {
  const query = [location, address, city]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || 'Việt Nam')}`;
}

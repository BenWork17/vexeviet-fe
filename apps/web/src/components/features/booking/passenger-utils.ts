import type { BookingStopPoint } from '@/store/slices/bookingSlice';

export interface SplitNameResult {
  lastName: string;
  firstName: string;
}

/**
 * Splits a single Vietnamese full name into `{ lastName, firstName }` matching
 * backend `booking-service` validation (`firstName` required min 1 char, `lastName` optional).
 * Examples:
 *  - "Nguyễn Văn An" -> { lastName: "Nguyễn", firstName: "Văn An" }
 *  - "Trần Bình" -> { lastName: "Trần", firstName: "Bình" }
 *  - "An" -> { lastName: "", firstName: "An" }
 */
export function splitVietnameseFullName(fullName: string): SplitNameResult {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { lastName: '', firstName: '' };
  }
  if (parts.length === 1) {
    return { lastName: '', firstName: parts[0]! };
  }
  return {
    lastName: parts[0]!,
    firstName: parts.slice(1).join(' '),
  };
}

export function joinVietnameseFullName(lastName?: string, firstName?: string): string {
  return [lastName?.trim(), firstName?.trim()].filter(Boolean).join(' ').trim();
}

export function buildGoogleMapsUrl(location: string, address?: string): string {
  const query = [location.trim(), address?.trim()]
    .filter((part, index, arr) => Boolean(part) && arr.indexOf(part) === index)
    .join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || 'Việt Nam')}`;
}

export function hasFreeShuttle(point: Pick<BookingStopPoint, 'location' | 'address' | 'freeShuttle' | 'note'>): boolean {
  if (point.freeShuttle === true) return true;
  const haystack = `${point.location || ''} ${point.address || ''} ${point.note || ''}`.toLowerCase();
  return (
    haystack.includes('trung chuyển') ||
    haystack.includes('trung chuyen') ||
    haystack.includes('shuttle') ||
    haystack.includes('đón tận nơi')
  );
}

export interface VatInvoiceInput {
  enabled: boolean;
  companyName?: string;
  taxCode?: string;
  email?: string;
}

/**
 * Combines customer note and optional VAT invoice request cleanly into `Booking.notes`
 * (capped to backend's 500-char max).
 */
export function composeBookingNotes(note?: string, vat?: VatInvoiceInput): string {
  const sections: string[] = [];
  const trimmedNote = note?.trim();
  if (trimmedNote) {
    sections.push(trimmedNote);
  }
  if (vat?.enabled) {
    const vatParts = ['[Yêu cầu xuất hóa đơn VAT]'];
    if (vat.companyName?.trim()) vatParts.push(`Đơn vị: ${vat.companyName.trim()}`);
    if (vat.taxCode?.trim()) vatParts.push(`MST: ${vat.taxCode.trim()}`);
    if (vat.email?.trim()) vatParts.push(`Email nhận HĐ: ${vat.email.trim()}`);
    sections.push(vatParts.join(' · '));
  }
  return sections.join('\n').slice(0, 500);
}

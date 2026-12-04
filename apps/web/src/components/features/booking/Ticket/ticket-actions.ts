import {
  formatCurrencyVnd,
  formatLocalDateYmd,
  parseSafeDate,
  type TicketViewModel,
} from './ticket-utils';
import { buildGoogleMapsUrl } from '../passenger-utils';

function formatIcsUtcTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(
    date.getUTCHours()
  )}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Generates an RFC 5545 `.ics` calendar event for the bus ticket so passengers can
 * add their trip to Apple Calendar, Google Calendar, or Outlook in 1 tap.
 */
export function generateTicketIcsContent(vm: TicketViewModel): string {
  const startDate = parseSafeDate(vm.departureTimeRaw) ?? new Date();
  let endDate = parseSafeDate(vm.arrivalTimeRaw);
  if (!endDate || endDate.getTime() <= startDate.getTime()) {
    endDate = new Date(startDate.getTime() + 4 * 60 * 60 * 1000);
  }

  const location = vm.pickupPoint
    ? [vm.pickupPoint.location, vm.pickupPoint.address].filter(Boolean).join(' - ')
    : vm.departureLocation || vm.origin;

  const descriptionLines = [
    `Mã đặt vé: ${vm.bookingCode}`,
    `Nhà xe: ${vm.operatorName} (${vm.busTypeLabel})`,
    `Tuyến: ${vm.origin} -> ${vm.destination}`,
    vm.seats.length > 0 ? `Số ghế: ${vm.seats.join(', ')}` : '',
    vm.licensePlate ? `Biển số xe: ${vm.licensePlate}` : '',
    vm.pickupPoint ? `Điểm đón: ${vm.pickupPoint.location}` : '',
    vm.dropoffPoint ? `Điểm trả: ${vm.dropoffPoint.location}` : '',
    'Xuất trình mã QR VeXeViet trước giờ khởi hành 15-30 phút.',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VeXeViet//Mobile Boarding Pass//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:vexeviet-${vm.bookingCode || vm.bookingId}@vexeviet.vn`,
    `DTSTAMP:${formatIcsUtcTimestamp(new Date())}`,
    `DTSTART:${formatIcsUtcTimestamp(startDate)}`,
    `DTEND:${formatIcsUtcTimestamp(endDate)}`,
    `SUMMARY:${escapeIcsText(`Xe khách VeXeViet: ${vm.origin} → ${vm.destination} (${vm.bookingCode})`)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadTicketIcs(vm: TicketViewModel): void {
  if (typeof window === 'undefined') return;
  const content = generateTicketIcsContent(vm);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `vexeviet-${(vm.bookingCode || 'ticket').replace(/[^a-zA-Z0-9_-]/g, '')}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Builds a 1-tap `/search` URL for booking the reverse (return) trip.
 */
export function buildReturnTripSearchUrl(vm: TicketViewModel): string {
  const params = new URLSearchParams();
  if (vm.destination && vm.destination !== 'Đang cập nhật') {
    params.set('origin', vm.destination);
    params.set('from', vm.destination);
  }
  if (vm.origin && vm.origin !== 'Đang cập nhật') {
    params.set('destination', vm.origin);
    params.set('to', vm.origin);
  }

  const baseDate = parseSafeDate(vm.departureTimeRaw) ?? new Date();
  const nextDay = new Date(baseDate.getTime());
  nextDay.setDate(nextDay.getDate() + 1);
  const returnDateYmd = formatLocalDateYmd(nextDay, true);
  if (returnDateYmd) {
    params.set('departureDate', returnDateYmd);
  }

  const passengerCount = Math.min(5, Math.max(1, vm.passengers.length || vm.seats.length || 1));
  params.set('passengers', String(passengerCount));

  return `/search?${params.toString()}`;
}

export function buildPickupDirectionsUrl(vm: TicketViewModel): string {
  const location = vm.pickupPoint?.location || vm.departureLocation || vm.origin;
  const address = vm.pickupPoint?.address || (vm.origin !== location ? vm.origin : undefined);
  return buildGoogleMapsUrl(location, address);
}

/**
 * Renders a crisp Vietnamese boarding pass + QR SVG onto an offscreen canvas and
 * downloads it as a PNG image without any external npm dependency.
 */
export async function downloadTicketPng(
  vm: TicketViewModel,
  qrContainer: HTMLElement | null
): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const width = 760;
  const height = 1040;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ xuất ảnh PNG');
  }

  // Background
  ctx.fillStyle = '#faf9f7';
  ctx.fillRect(0, 0, width, height);

  // Card
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#e2e0dc';
  ctx.lineWidth = 2;
  ctx.fillRect(32, 32, width - 64, height - 64);
  ctx.strokeRect(32, 32, width - 64, height - 64);

  // Header band
  ctx.fillStyle = '#fff7ed';
  ctx.fillRect(34, 34, width - 68, 128);

  ctx.fillStyle = '#f97316';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('VeXeViet.', 64, 88);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(vm.operatorName, 64, 126);

  ctx.fillStyle = '#ea580c';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(vm.statusLabel.toUpperCase(), width - 64, 96);
  ctx.textAlign = 'left';

  // Booking code
  ctx.fillStyle = '#64748b';
  ctx.font = '600 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MÃ ĐẶT VÉ ĐIỆN TỬ', width / 2, 206);
  ctx.fillStyle = '#ea580c';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(vm.bookingCode, width / 2, 254);

  // Dashed divider
  ctx.strokeStyle = '#e2e0dc';
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(56, 280);
  ctx.lineTo(width - 56, 280);
  ctx.stroke();
  ctx.setLineDash([]);

  // Route block
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(`${vm.origin}  →  ${vm.destination}`, 64, 332);

  ctx.fillStyle = '#475569';
  ctx.font = '600 18px sans-serif';
  ctx.fillText(`Khởi hành: ${vm.departureDateTimeText}`, 64, 368);
  ctx.fillText(
    `Loại xe: ${vm.busTypeLabel}${vm.licensePlate ? ` · Biển số: ${vm.licensePlate}` : ''}`,
    64,
    400
  );
  ctx.fillText(
    `Số ghế: ${vm.seats.length > 0 ? vm.seats.join(', ') : 'Đang cập nhật'}  ·  ${
      vm.passengers.length || vm.seats.length || 1
    } hành khách`,
    64,
    432
  );

  let nextY = 466;
  if (vm.pickupPoint) {
    ctx.fillText(
      `Điểm đón: ${vm.pickupPoint.time ? `${vm.pickupPoint.time} · ` : ''}${vm.pickupPoint.location}`,
      64,
      nextY
    );
    nextY += 32;
  }
  if (vm.dropoffPoint) {
    ctx.fillText(
      `Điểm trả: ${vm.dropoffPoint.time ? `${vm.dropoffPoint.time} · ` : ''}${vm.dropoffPoint.location}`,
      64,
      nextY
    );
    nextY += 32;
  }

  ctx.fillStyle = '#ea580c';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`Tổng thanh toán: ${formatCurrencyVnd(vm.totalAmount)}`, 64, nextY + 12);

  // Draw QR SVG if available
  const svgEl = qrContainer?.querySelector('svg');
  if (svgEl) {
    const serialized = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    try {
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const qrSize = 260;
          const qrX = (width - qrSize) / 2;
          const qrY = 600;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);
          ctx.strokeStyle = '#e2e0dc';
          ctx.strokeRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);
          ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
          resolve();
        };
        img.onerror = () => reject(new Error('Không thể render mã QR'));
        img.src = svgUrl;
      });
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('Xuất trình mã QR này khi lên xe · Hotline 1900 6868', width / 2, 926);

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `vexeviet-ve-${(vm.bookingCode || 'ticket').replace(/[^a-zA-Z0-9_-]/g, '')}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

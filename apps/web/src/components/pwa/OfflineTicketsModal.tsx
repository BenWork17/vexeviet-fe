'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'react-qr-code';
import {
  Bus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  QrCode,
  Sun,
  Ticket as TicketIcon,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import type { Ticket } from '@/types/ticket';

export interface OfflineTicketsModalProps {
  open: boolean;
  onClose: () => void;
  tickets: Ticket[];
  initialTicketId?: string | null;
  isOffline?: boolean;
}

const BUS_TYPE_LABELS: Record<string, string> = {
  LIMOUSINE: 'Limousine',
  SLEEPER: 'Giường nằm',
  SLEEPER_BUS: 'Giường nằm',
  VIP: 'VIP',
  STANDARD: 'Tiêu chuẩn',
};

function formatDateTime(value?: string): string {
  if (!value) return 'Đang cập nhật';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return `${parsed.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · ${parsed.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })}`;
}

export function OfflineTicketsModal({
  open,
  onClose,
  tickets,
  initialTicketId,
  isOffline = false,
}: OfflineTicketsModalProps) {
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    if (initialTicketId) {
      const idx = tickets.findIndex((t) => t.id === initialTicketId);
      setSelectedIndex(idx >= 0 ? idx : 0);
    } else {
      setSelectedIndex(0);
    }
  }, [open, initialTicketId, tickets]);

  React.useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && tickets.length > 1) {
        setSelectedIndex((prev) => (prev + 1) % tickets.length);
      } else if (event.key === 'ArrowLeft' && tickets.length > 1) {
        setSelectedIndex((prev) => (prev - 1 + tickets.length) % tickets.length);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, tickets.length]);

  if (!open || typeof document === 'undefined') return null;

  const activeTicket = tickets[selectedIndex] ?? tickets[0] ?? null;
  const qrPayload = activeTicket
    ? JSON.stringify({
        ticketId: activeTicket.qrCode?.ticketId || activeTicket.id,
        bookingCode: activeTicket.bookingCode,
        seat: activeTicket.passenger?.seatNumber || '',
        hash: activeTicket.qrCode?.validationHash || '',
      })
    : '';

  return createPortal(
    <div
      className="pointer-events-auto fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-qr-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-neutral-300 bg-white text-neutral-950 shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 bg-neutral-950 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <div>
              <h2 id="offline-qr-modal-title" className="text-sm font-extrabold leading-tight text-white">
                Thẻ vé QR Offline
              </h2>
              <p className="text-[11px] text-neutral-300">
                {isOffline ? 'Chế độ ngoại tuyến · Độ tương phản cao' : `Đã lưu trên thiết bị (${tickets.length} vé)`}
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng thẻ vé QR Offline"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5">
          {!activeTicket ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-600">
                <WifiOff className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-neutral-900">
                Chưa có vé nào được lưu Offline
              </h3>
              <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-neutral-600">
                Khi có mạng, hãy mở trang vé điện tử hoặc mục <strong>Vé của tôi → Vé Offline</strong> để lưu sẵn mã QR lên máy trước khi ra bến xe.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Ticket switcher when multiple tickets exist */}
              {tickets.length > 1 && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((prev) => (prev - 1 + tickets.length) % tickets.length)
                    }
                    aria-label="Vé trước"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-100"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs font-bold tabular-nums text-neutral-800">
                    Vé {selectedIndex + 1} / {tickets.length}
                    {activeTicket.passenger?.seatNumber
                      ? ` · Ghế ${activeTicket.passenger.seatNumber}`
                      : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex((prev) => (prev + 1) % tickets.length)}
                    aria-label="Vé tiếp theo"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-100"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* High-contrast QR block */}
              <div className="flex flex-col items-center rounded-2xl border-2 border-neutral-900 bg-white p-5 text-center">
                <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-600">
                  Mã đặt vé
                </p>
                <p className="mt-0.5 font-mono text-2xl font-black tracking-wider text-neutral-950">
                  {activeTicket.bookingCode}
                </p>

                <div className="my-4 rounded-xl border border-neutral-200 bg-white p-3">
                  <QRCode
                    value={qrPayload}
                    size={196}
                    bgColor="#FFFFFF"
                    fgColor="#000000"
                    level="M"
                  />
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-950">
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tăng độ sáng màn hình để quét mã nhanh tại bến</span>
                </div>
              </div>

              {/* Boarding details */}
              <div className="space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-900">
                <div className="flex items-start justify-between gap-2 border-b border-neutral-200 pb-2.5">
                  <div className="flex items-center gap-2 font-extrabold text-neutral-950">
                    <MapPin className="h-4 w-4 shrink-0 text-orange-600" aria-hidden="true" />
                    <span>
                      {activeTicket.route.from} → {activeTicket.route.to}
                    </span>
                  </div>
                  <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-900">
                    {activeTicket.status === 'CANCELLED' ? 'Đã hủy' : 'Hợp lệ'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-neutral-500">Khởi hành</p>
                    <p className="mt-0.5 flex items-center gap-1 font-bold text-neutral-950">
                      <Calendar className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
                      <span>{formatDateTime(activeTicket.route.departureTime)}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-neutral-500">Hành khách &amp; Ghế</p>
                    <p className="mt-0.5 flex items-center gap-1 font-bold text-neutral-950">
                      <User className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
                      <span>
                        {activeTicket.passenger.fullName}
                        {activeTicket.passenger.seatNumber
                          ? ` · Ghế ${activeTicket.passenger.seatNumber}`
                          : ''}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-neutral-500">Nhà xe</p>
                    <p className="mt-0.5 flex items-center gap-1 font-bold text-neutral-950">
                      <Bus className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
                      <span>{activeTicket.operator.name}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-neutral-500">Loại xe / Biển số</p>
                    <p className="mt-0.5 flex items-center gap-1 font-bold text-neutral-950">
                      <TicketIcon className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
                      <span>
                        {BUS_TYPE_LABELS[activeTicket.busType?.toUpperCase()] ?? activeTicket.busType}
                        {activeTicket.licensePlate && activeTicket.licensePlate !== 'Đang cập nhật'
                          ? ` · ${activeTicket.licensePlate}`
                          : ''}
                      </span>
                    </p>
                  </div>
                </div>

                {activeTicket.offlineData?.cachedAt && (
                  <p className="border-t border-neutral-200 pt-2 text-[11px] text-neutral-500">
                    Lưu ngoại tuyến lúc:{' '}
                    {new Date(activeTicket.offlineData.cachedAt).toLocaleString('vi-VN')}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

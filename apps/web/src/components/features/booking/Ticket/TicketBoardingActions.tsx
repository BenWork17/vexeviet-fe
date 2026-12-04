'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import QRCode from 'react-qr-code';
import {
  ArrowLeftRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  HardDriveDownload,
  Loader2,
  Maximize2,
  Navigation,
  PhoneCall,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Booking, Route } from '@vexeviet/types';
import type { Ticket } from '@/types/ticket';
import { createBookingShareToken } from '@/lib/api/bookings';
import { parseApiError } from '@/lib/api/client';
import { useOfflineTickets } from '@/lib/hooks/useOfflineTickets';
import { useModalFocus } from '../useModalFocus';
import {
  extractTicketViewModel,
  SUPPORT_HOTLINE,
  SUPPORT_HOTLINE_TEL,
  type TicketViewModel,
} from './ticket-utils';
import {
  buildPickupDirectionsUrl,
  buildReturnTripSearchUrl,
  downloadTicketIcs,
  downloadTicketPng,
} from './ticket-actions';

interface TicketBoardingActionsProps {
  booking: Booking;
  routeDetail?: Route | null;
  qrContainerRef: React.RefObject<HTMLDivElement>;
  externalOpenQrSignal?: number;
}

function buildOfflineTicketRecord(booking: Booking, vm: TicketViewModel): Ticket {
  const firstPassenger = vm.passengers[0];
  const bookingId = vm.bookingId || vm.bookingCode;
  const departureTime = vm.departureTimeRaw || booking.createdAt || new Date().toISOString();

  return {
    id: `${bookingId}-0`,
    bookingId,
    bookingCode: vm.bookingCode,
    status: vm.statusTone === 'cancelled' ? 'CANCELLED' : 'VALID',
    createdAt: booking.createdAt || new Date().toISOString(),
    updatedAt: booking.updatedAt || booking.createdAt || new Date().toISOString(),
    route: {
      id: vm.routeId,
      from: vm.origin,
      to: vm.destination,
      departureTime,
      arrivalTime: vm.arrivalTimeRaw || departureTime,
      duration: vm.durationText ?? '',
      pickupAddress: vm.pickupPoint?.location,
      dropoffAddress: vm.dropoffPoint?.location,
    },
    operator: {
      id: booking.route?.operator?.id || booking.route?.operatorId || '',
      name: vm.operatorName,
      logoUrl: vm.operatorLogoUrl,
    },
    passenger: {
      fullName: firstPassenger?.fullName || 'Hành khách',
      phone: vm.contactPhone || '',
      email: vm.contactEmail || undefined,
      seatNumber: firstPassenger?.seatNumber || vm.seats[0] || 'N/A',
    },
    busType: vm.busTypeLabel,
    licensePlate: vm.licensePlate || '',
    ticketPrice: vm.ticketPrice ?? vm.totalAmount,
    serviceFee: vm.serviceFee ?? 0,
    totalPrice: vm.totalAmount,
    paymentMethod: 'ONLINE',
    paymentStatus: vm.statusTone === 'confirmed' ? 'PAID' : 'PENDING',
    qrCode: {
      ticketId: `${bookingId}-0`,
      bookingCode: vm.bookingCode,
      validationHash: vm.bookingCode,
      expiresAt: departureTime,
    },
  };
}

export function TicketBoardingActions({
  booking,
  routeDetail,
  qrContainerRef,
  externalOpenQrSignal = 0,
}: TicketBoardingActionsProps) {
  const vm = useMemo(() => extractTicketViewModel(booking, routeDetail), [booking, routeDetail]);
  const { tickets, isLoading: isOfflineLoading, saveTicketOffline } = useOfflineTickets();

  const [isQrFullscreen, setIsQrFullscreen] = useState(false);
  const [isDownloadingPng, setIsDownloadingPng] = useState(false);
  const [isSavingOffline, setIsSavingOffline] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [sharePath, setSharePath] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const autoSavedRef = useRef(false);
  const shareCopiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const qrDialogRef = useModalFocus(isQrFullscreen, () => setIsQrFullscreen(false));

  useEffect(() => {
    return () => {
      if (shareCopiedTimeoutRef.current) clearTimeout(shareCopiedTimeoutRef.current);
    };
  }, []);

  // Sync open trigger from QR card click
  useEffect(() => {
    if (externalOpenQrSignal > 0 && vm.statusTone === 'confirmed') {
      setIsQrFullscreen(true);
    }
  }, [externalOpenQrSignal, vm.statusTone]);

  // Check if ticket already exists in IndexedDB and auto-save CONFIRMED/COMPLETED tickets
  useEffect(() => {
    if (isOfflineLoading) return;
    const expectedId = `${vm.bookingId || vm.bookingCode}-0`;
    const alreadyCached = tickets.some(
      (t) => t.id === expectedId || t.bookingCode === vm.bookingCode
    );
    if (alreadyCached) {
      setOfflineSaved(true);
      return;
    }

    if (vm.statusTone === 'confirmed' && !autoSavedRef.current) {
      autoSavedRef.current = true;
      void saveTicketOffline(buildOfflineTicketRecord(booking, vm))
        .then(() => setOfflineSaved(true))
        .catch(() => {
          // Non-blocking in private browsing / unsupported IndexedDB
        });
    }
  }, [booking, isOfflineLoading, saveTicketOffline, tickets, vm]);

  const handleSaveOffline = async () => {
    setIsSavingOffline(true);
    setFeedback(null);
    try {
      await saveTicketOffline(buildOfflineTicketRecord(booking, vm));
      setOfflineSaved(true);
      setFeedback({ type: 'success', text: 'Đã lưu vé điện tử vào bộ nhớ ngoại tuyến.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu vé ngoại tuyến.',
      });
    } finally {
      setIsSavingOffline(false);
    }
  };

  const handleDownloadPng = async () => {
    setIsDownloadingPng(true);
    setFeedback(null);
    try {
      await downloadTicketPng(vm, qrContainerRef.current);
      setFeedback({ type: 'success', text: 'Đã tải xuống ảnh vé PNG.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xuất ảnh PNG.',
      });
    } finally {
      setIsDownloadingPng(false);
    }
  };

  const handleCreateShareLink = async () => {
    const targetBookingId = vm.bookingId;
    if (!targetBookingId) {
      setFeedback({ type: 'error', text: 'Không xác định được mã đơn để tạo liên kết chia sẻ.' });
      return;
    }

    setIsSharing(true);
    setFeedback(null);
    try {
      const res = await createBookingShareToken(targetBookingId);
      const normalizedPath = res.sharePath.startsWith('/') ? res.sharePath : `/${res.sharePath}`;
      const absoluteUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}${normalizedPath}`
          : normalizedPath;
      setSharePath(normalizedPath);
      setShareUrl(absoluteUrl);

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: `Hành trình VeXeViet: ${vm.origin} → ${vm.destination}`,
            text: `Theo dõi chuyến xe ${vm.origin} → ${vm.destination} (${vm.departureDateTimeText}) cùng VeXeViet.`,
            url: absoluteUrl,
          });
          setFeedback({
            type: 'success',
            text: 'Đã chia sẻ liên kết hành trình an toàn (ẩn SĐT, email & giá vé).',
          });
        } catch {
          // User cancelled native share sheet; link stays visible below for copying
          setFeedback({
            type: 'success',
            text: 'Đã tạo liên kết chia sẻ an toàn. Bấm nút Sao chép bên trên để gửi cho người thân.',
          });
        }
      } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(absoluteUrl);
          setShareCopied(true);
          if (shareCopiedTimeoutRef.current) clearTimeout(shareCopiedTimeoutRef.current);
          shareCopiedTimeoutRef.current = setTimeout(() => setShareCopied(false), 2000);
          setFeedback({
            type: 'success',
            text: 'Đã sao chép liên kết Chia sẻ hành trình an toàn (ẩn SĐT, email & giá vé).',
          });
        } catch {
          setFeedback({
            type: 'success',
            text: 'Đã tạo liên kết chia sẻ an toàn. Bấm nút Sao chép bên trên để gửi cho người thân.',
          });
        }
      } else {
        setFeedback({
          type: 'success',
          text: 'Đã tạo liên kết chia sẻ an toàn. Bấm nút Sao chép bên trên để gửi cho người thân.',
        });
      }
    } catch (err) {
      const parsed = parseApiError(err);
      setFeedback({
        type: 'error',
        text: parsed.requestId
          ? `${parsed.message} (Mã tham chiếu: ${parsed.requestId})`
          : parsed.message,
      });
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      if (shareCopiedTimeoutRef.current) clearTimeout(shareCopiedTimeoutRef.current);
      shareCopiedTimeoutRef.current = setTimeout(() => setShareCopied(false), 2000);
      setFeedback({
        type: 'success',
        text: 'Đã sao chép liên kết Chia sẻ hành trình an toàn (ẩn SĐT, email & giá vé).',
      });
    } catch {
      setFeedback({
        type: 'success',
        text: 'Trình duyệt đang chặn tự sao chép. Hãy chọn đường dẫn bên trên và nhấn Ctrl+C để sao chép.',
      });
    }
  };

  const directionsUrl = buildPickupDirectionsUrl(vm);
  const returnTripUrl = buildReturnTripSearchUrl(vm);

  return (
    <>
      <section
        className="no-print mt-5 rounded-2xl border border-border bg-card p-5 shadow-hn-sm"
        aria-label="Thao tác thẻ lên xe di động"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-foreground">
            Thẻ lên xe di động &amp; Tiện ích chuyến đi
          </h2>
          {offlineSaved ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-bold text-success-ink">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Đã lưu Offline
            </span>
          ) : null}
        </div>

        {/* Primary Mobile Boarding Pass Actions */}
        <div className="grid gap-2.5 sm:grid-cols-2">
          {vm.statusTone === 'confirmed' ? (
            <button
              type="button"
              onClick={() => setIsQrFullscreen(true)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-hn-sm transition-colors hover:bg-primary-deep"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              Phóng to QR toàn màn hình
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => void handleDownloadPng()}
            disabled={isDownloadingPng}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            {isDownloadingPng ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            Lưu ảnh vé PNG
          </button>

          <button
            type="button"
            onClick={() => void handleCreateShareLink()}
            disabled={isSharing || !vm.bookingId}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-primary/40 bg-accent px-4 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
          >
            {isSharing ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Share2 className="h-4 w-4" aria-hidden="true" />
            )}
            Chia sẻ hành trình an toàn
          </button>

          {!offlineSaved ? (
            <button
              type="button"
              onClick={() => void handleSaveOffline()}
              disabled={isSavingOffline}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
            >
              <HardDriveDownload className="h-4 w-4" aria-hidden="true" />
              {isSavingOffline ? 'Đang lưu Offline...' : 'Lưu vé xem Offline'}
            </button>
          ) : null}
        </div>

        {/* Share URL Box */}
        {shareUrl ? (
          <div className="mt-3 rounded-xl border border-success/30 bg-success-soft/60 p-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-success-ink">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Liên kết chia sẻ an toàn cho người thân (ẩn SĐT, email &amp; giá vé)</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Liên kết chia sẻ hành trình"
                className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-card px-2.5 font-mono text-xs text-foreground"
              />
              <button
                type="button"
                onClick={() => void handleCopyShareUrl()}
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-primary-deep"
              >
                {shareCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Đã chép
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Sao chép
                  </>
                )}
              </button>
              <Link
                href={sharePath || shareUrl}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-bold text-foreground hover:border-primary hover:text-primary"
              >
                Xem thử
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : null}

        {feedback ? (
          <p
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`mt-3 rounded-lg px-3 py-2 text-xs font-semibold ${
              feedback.type === 'success'
                ? 'bg-success-soft text-success-ink'
                : 'bg-error-soft text-error-ink'
            }`}
          >
            {feedback.text}
          </p>
        ) : null}

        {/* 1-tap Trip Utilities */}
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4 sm:grid-cols-4">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-background px-2.5 py-2.5 text-center text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <Navigation className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Chỉ đường đón</span>
          </a>

          <button
            type="button"
            onClick={() => {
              downloadTicketIcs(vm);
              setFeedback({ type: 'success', text: 'Đã tải tệp lịch (.ics) cho chuyến đi.' });
            }}
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-background px-2.5 py-2.5 text-center text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <CalendarPlus className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Thêm vào Lịch</span>
          </button>

          <a
            href={`tel:${SUPPORT_HOTLINE_TEL}`}
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-background px-2.5 py-2.5 text-center text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <PhoneCall className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Gọi {SUPPORT_HOTLINE}</span>
          </a>

          <Link
            href={returnTripUrl}
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-primary/35 bg-accent px-2.5 py-2.5 text-center text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            <span>Đặt vé chiều về</span>
          </Link>
        </div>
      </section>

      {/* High-Contrast Fullscreen QR Modal */}
      {isQrFullscreen ? (
        <div className="booking-modal-layer">
          <button
            type="button"
            className="booking-modal-backdrop"
            aria-label="Đóng mã QR toàn màn hình"
            onClick={() => setIsQrFullscreen(false)}
          />
          <div
            ref={qrDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="fullscreen-qr-title"
            tabIndex={-1}
            className="relative z-10 flex w-[min(100%,420px)] flex-col items-center rounded-2xl bg-white p-6 text-center text-slate-900 shadow-hn-lg"
          >
            <button
              type="button"
              onClick={() => setIsQrFullscreen(false)}
              aria-label="Đóng"
              className="absolute top-3 right-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <p className="text-xs font-bold uppercase tracking-wider text-orange-600">
              Thẻ lên xe điện tử · VeXeViet
            </p>
            <h2 id="fullscreen-qr-title" className="mt-1 font-display text-xl text-slate-900">
              {vm.origin} → {vm.destination}
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-slate-600">
              {vm.departureDateTimeText} · Ghế {vm.seats.join(', ') || '—'}
            </p>

            <div className="my-5 rounded-2xl border-2 border-slate-900/10 bg-white p-4">
              <QRCode value={vm.qrValue} size={256} level="H" bgColor="#ffffff" fgColor="#000000" />
            </div>

            <p className="font-mono text-2xl font-extrabold tracking-widest text-slate-900">
              {vm.bookingCode}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Tăng độ sáng màn hình để nhân viên bến xe quét mã nhanh nhất.
            </p>

            <button
              type="button"
              onClick={() => setIsQrFullscreen(false)}
              className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-bold text-white hover:bg-slate-800"
            >
              Đóng chế độ toàn màn hình
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

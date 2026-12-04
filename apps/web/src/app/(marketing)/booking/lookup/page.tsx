'use client';

import { FormEvent, Suspense, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Printer,
  Search,
  Ticket as TicketIcon,
  Users,
} from 'lucide-react';
import type { Booking } from '@vexeviet/types';
import { lookupBookings, type LookupBookingItem } from '@/lib/api/bookings';
import { useBookingByCode } from '@/lib/hooks/useBookings';
import { useAuth } from '@/lib/hooks/useAuth';
import { useOfflineTickets } from '@/lib/hooks/useOfflineTickets';
import { useToast } from '@/components/error/ToastProvider';
import { parseApiError, type ParsedApiError } from '@/lib/api/client';
import type { Ticket } from '@/types/ticket';
import { FadeIn } from '@/components/motion';
import {
  extractTicketViewModel,
  formatCurrencyVnd,
} from '@/components/features/booking/Ticket/ticket-utils';

const QRCode = dynamic(() => import('react-qr-code'), {
  ssr: false,
  loading: () => (
    <div
      className="h-[132px] w-[132px] animate-pulse rounded-md bg-muted motion-reduce:animate-none"
      aria-hidden="true"
    />
  ),
});

type LookupMode = 'code' | 'contact';

function mapBookingToOfflineTicket(booking: Booking): Ticket {
  const vm = extractTicketViewModel(booking);
  const firstPassenger = vm.passengers[0];
  const bookingId = vm.bookingId || booking.bookingCode;
  const departureTime = vm.departureTimeRaw || booking.createdAt || '';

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

function LookupResultCard({
  booking,
  savingId,
  onSaveOffline,
}: {
  booking: LookupBookingItem;
  savingId: string | null;
  onSaveOffline: (booking: Booking) => void;
}) {
  const vm = extractTicketViewModel(booking);
  const canShowQr = vm.statusTone === 'confirmed';
  const ticketTargetId = vm.bookingId || vm.bookingCode;
  const ticketHref = ticketTargetId
    ? `/booking/ticket/${encodeURIComponent(ticketTargetId)}?code=${encodeURIComponent(vm.bookingCode)}`
    : null;
  const isSaving = savingId === (vm.bookingId || vm.bookingCode);

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-hn-md">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/50 px-6 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Mã đặt vé điện tử
          </p>
          <p className="font-mono text-2xl font-extrabold tracking-wider text-foreground">
            {vm.bookingCode}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase ${
            vm.statusTone === 'confirmed'
              ? 'bg-success-soft text-success-ink'
              : vm.statusTone === 'pending'
                ? 'bg-warning-soft text-warning-ink'
                : 'bg-error-soft text-error-ink'
          }`}
        >
          {vm.statusTone === 'confirmed' ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : vm.statusTone === 'pending' ? (
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          ) : null}
          {vm.statusLabel}
        </span>
      </header>

      <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Thông tin chuyến đi
            </p>
            <h2 className="mt-1 font-display text-xl text-foreground sm:text-2xl">
              {vm.origin} → {vm.destination}
            </h2>
            {vm.departureLocation || vm.arrivalLocation ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {vm.departureLocation || vm.origin} → {vm.arrivalLocation || vm.destination}
              </p>
            ) : null}
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              Nhà xe: <strong className="text-foreground">{vm.operatorName}</strong>
              {vm.durationText ? ` · ${vm.durationText}` : ''}
            </p>
            {booking.maskedContact?.phone || booking.maskedContact?.email ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Liên hệ:{' '}
                <span className="font-mono font-semibold text-foreground">
                  {[booking.maskedContact.phone, booking.maskedContact.email]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-3">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs text-muted-foreground">Thời gian khởi hành</p>
                <p className="text-sm font-bold text-foreground">{vm.departureDateTimeText}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-3">
              <Bus className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs text-muted-foreground">Loại xe</p>
                <p className="text-sm font-bold text-foreground">
                  {vm.busTypeLabel}
                  {vm.licensePlate ? ` · ${vm.licensePlate}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs text-muted-foreground">Số ghế</p>
                <p className="text-sm font-bold text-foreground">
                  {vm.seats.length > 0 ? vm.seats.join(', ') : 'Chưa gán ghế'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-3">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs text-muted-foreground">Hành khách</p>
                <p className="text-sm font-bold text-foreground">
                  {booking.seatCount || vm.passengers.length || vm.seats.length || 1} hành khách
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-3 sm:col-span-2">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs text-muted-foreground">Tổng thanh toán</p>
                <p className="font-mono text-sm font-bold text-primary">
                  {formatCurrencyVnd(vm.totalAmount)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {canShowQr && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background p-4 text-center">
            <div className="rounded-lg bg-white p-2.5">
              <QRCode
                value={JSON.stringify({
                  bookingCode: vm.bookingCode,
                  bookingId: vm.bookingId || undefined,
                  seats: vm.seats,
                })}
                size={132}
              />
            </div>
            <p className="mt-2 text-[11px] font-medium text-muted-foreground">
              Xuất trình mã QR khi lên xe
            </p>
          </div>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border bg-muted/30 px-6 py-4">
        {booking.status === 'PENDING' && vm.bookingId ? (
          <Link
            href={`/booking/payment?bookingId=${encodeURIComponent(vm.bookingId)}`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-deep"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Thanh toán ngay
          </Link>
        ) : null}

        {canShowQr ? (
          <>
            <button
              type="button"
              onClick={() => onSaveOffline(booking)}
              disabled={isSaving}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {isSaving ? 'Đang lưu...' : 'Lưu vé Offline'}
            </button>
            {ticketHref ? (
              <Link
                href={ticketHref}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-deep"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Mở thẻ lên xe &amp; in vé
                <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
              </Link>
            ) : null}
          </>
        ) : null}
      </footer>
    </article>
  );
}

function BookingLookupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = (searchParams.get('code') || '').trim().toUpperCase();
  const initialPhone = (searchParams.get('phone') || '').trim();
  const initialEmail = (searchParams.get('email') || '').trim();

  const [mode, setMode] = useState<LookupMode>(
    !initialCode && (initialPhone || initialEmail) ? 'contact' : 'code'
  );
  const [inputCode, setInputCode] = useState(initialCode);
  const [submittedCode, setSubmittedCode] = useState(initialCode);
  const [inputPhone, setInputPhone] = useState(initialPhone);
  const [inputEmail, setInputEmail] = useState(initialEmail);

  const [contactResults, setContactResults] = useState<LookupBookingItem[] | null>(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [contactError, setContactError] = useState<ParsedApiError | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const lastSyncedParamRef = useRef(initialCode);
  const lastSyncedContactKeyRef = useRef('');

  const { user } = useAuth();
  const { saveTicketOffline } = useOfflineTickets();
  const { showSuccess, showError } = useToast();

  useEffect(() => {
    if (initialCode && initialCode !== lastSyncedParamRef.current) {
      lastSyncedParamRef.current = initialCode;
      setMode('code');
      setInputCode(initialCode);
      setSubmittedCode(initialCode);
    }
  }, [initialCode]);

  // Trigger contact lookup on direct URL entry (?phone= or ?email=) without duplicating submit requests
  useEffect(() => {
    const contactKey = `${initialPhone}|${initialEmail}`;
    if (!initialCode && (initialPhone || initialEmail) && contactKey !== lastSyncedContactKeyRef.current) {
      lastSyncedContactKeyRef.current = contactKey;
      let cancelled = false;
      setMode('contact');
      setInputPhone(initialPhone);
      setInputEmail(initialEmail);
      setContactLoading(true);
      setContactError(null);
      void lookupBookings({ phone: initialPhone || undefined, email: initialEmail || undefined })
        .then((res) => {
          if (!cancelled) setContactResults(res.bookings);
        })
        .catch((err) => {
          if (!cancelled) setContactError(parseApiError(err));
        })
        .finally(() => {
          if (!cancelled) setContactLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [initialCode, initialPhone, initialEmail]);

  const bookingQuery = useBookingByCode(mode === 'code' ? submittedCode : '');
  const codeBooking = bookingQuery.data;
  const codeError = bookingQuery.error ? parseApiError(bookingQuery.error) : null;

  const handleCodeSearch = (event: FormEvent) => {
    event.preventDefault();
    const normalized = inputCode.trim().toUpperCase();
    if (!normalized) return;
    lastSyncedParamRef.current = normalized;
    setSubmittedCode(normalized);
    router.replace(`/booking/lookup?code=${encodeURIComponent(normalized)}`);
  };

  const handleContactSearch = async (event: FormEvent) => {
    event.preventDefault();
    const phone = inputPhone.replace(/\s+/g, '').trim();
    const email = inputEmail.trim();
    if (!phone && !email) return;

    setContactLoading(true);
    setContactError(null);
    lastSyncedContactKeyRef.current = `${phone}|${email}`;

    const qs = new URLSearchParams();
    if (phone) qs.set('phone', phone);
    if (email) qs.set('email', email);
    router.replace(`/booking/lookup?${qs.toString()}`);

    try {
      const res = await lookupBookings({ phone: phone || undefined, email: email || undefined });
      setContactResults(res.bookings);
    } catch (err) {
      setContactError(parseApiError(err));
      setContactResults(null);
    } finally {
      setContactLoading(false);
    }
  };

  const handleSaveOffline = async (booking: Booking) => {
    const key = booking.id || booking.bookingId || booking.bookingCode;
    setSavingId(key);
    try {
      await saveTicketOffline(mapBookingToOfflineTicket(booking));
      showSuccess('Đã lưu vé điện tử vào bộ nhớ ngoại tuyến trên thiết bị này.');
    } catch (err) {
      showError('Không thể lưu Offline', err instanceof Error ? err.message : 'Vui lòng thử lại.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <FadeIn className="min-h-[calc(100vh-12rem)] bg-background py-10 lg:py-14">
      <div className="container mx-auto max-w-3xl px-4">
        <div className="mb-8 text-center">
          <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-accent px-3 py-1 text-xs font-bold text-primary">
            <TicketIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Tra cứu vé điện tử không cần đăng nhập
          </span>
          <h1 className="font-display text-3xl text-foreground sm:text-4xl">
            Tra cứu đơn hàng &amp; Vé xe
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
            Tra cứu nhanh bằng <strong className="text-foreground">Mã đặt vé</strong> hoặc{' '}
            <strong className="text-foreground">Số điện thoại / Email</strong> đã dùng khi đặt vé.
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted p-1"
          role="tablist"
          aria-label="Phương thức tra cứu vé"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'code'}
            onClick={() => setMode('code')}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold transition-colors sm:text-sm ${
              mode === 'code'
                ? 'bg-card text-primary shadow-hn-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <TicketIcon className="h-4 w-4" aria-hidden="true" />
            Theo mã đặt vé
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'contact'}
            onClick={() => setMode('contact')}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold transition-colors sm:text-sm ${
              mode === 'contact'
                ? 'bg-card text-primary shadow-hn-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Theo SĐT / Email
          </button>
        </div>

        {mode === 'code' ? (
          <form
            onSubmit={handleCodeSearch}
            className="rounded-2xl border border-border bg-card p-4 shadow-hn-sm sm:p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                  placeholder="Nhập mã đặt vé (VD: VXV892041)"
                  aria-label="Mã đặt vé"
                  className="h-12 w-full rounded-xl border border-input bg-field pr-4 pl-10 font-mono text-sm font-bold tracking-wider text-foreground uppercase placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <button
                type="submit"
                disabled={!inputCode.trim() || bookingQuery.isFetching}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-hn-sm transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-50"
              >
                {bookingQuery.isFetching ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    <span>Đang tra cứu...</span>
                  </>
                ) : (
                  <span>Kiểm tra vé</span>
                )}
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Mã đặt vé gồm chữ cái và số được gửi qua Email ngay sau khi giữ chỗ.</span>
              {user ? (
                <Link href="/profile/bookings" className="font-semibold text-primary hover:underline">
                  Xem toàn bộ vé trong tài khoản →
                </Link>
              ) : (
                <Link
                  href="/login?redirect=/profile/bookings"
                  className="font-semibold text-primary hover:underline"
                >
                  Đăng nhập để xem lịch sử đặt vé →
                </Link>
              )}
            </div>
          </form>
        ) : (
          <form
            onSubmit={handleContactSearch}
            className="rounded-2xl border border-border bg-card p-4 shadow-hn-sm sm:p-5"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="tel"
                  inputMode="tel"
                  value={inputPhone}
                  onChange={(e) => setInputPhone(e.target.value)}
                  placeholder="Số điện thoại (VD: 0901234567)"
                  aria-label="Số điện thoại đặt vé"
                  className="h-12 w-full rounded-xl border border-input bg-field pr-4 pl-10 text-sm font-semibold text-foreground placeholder:font-normal placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  inputMode="email"
                  value={inputEmail}
                  onChange={(e) => setInputEmail(e.target.value)}
                  placeholder="Email nhận vé (tùy chọn lọc thêm)"
                  aria-label="Email đặt vé"
                  className="h-12 w-full rounded-xl border border-input bg-field pr-4 pl-10 text-sm font-semibold text-foreground placeholder:font-normal placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                Nhập SĐT hoặc Email (hoặc cả hai để lọc chính xác). Thông tin cá nhân luôn được che một phần.
              </span>
              <button
                type="submit"
                disabled={(!inputPhone.trim() && !inputEmail.trim()) || contactLoading}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-hn-sm transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-50"
              >
                {contactLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    <span>Đang tìm vé...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>Tìm đơn đặt vé</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Code Mode Results */}
        {mode === 'code' && submittedCode && bookingQuery.isError && codeError && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-error/25 bg-error-soft p-5 text-error-ink"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  Không tìm thấy đơn đặt vé với mã &ldquo;{submittedCode}&rdquo;
                </p>
                <p className="mt-1 text-sm opacity-90">{codeError.message}</p>
                {codeError.requestId && (
                  <p className="mt-1.5 font-mono text-xs opacity-75">
                    Mã tham chiếu: {codeError.requestId}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {mode === 'code' && codeBooking && !bookingQuery.isError && (
          <div className="mt-6">
            <LookupResultCard
              booking={codeBooking}
              savingId={savingId}
              onSaveOffline={handleSaveOffline}
            />
          </div>
        )}

        {/* Contact Mode Results */}
        {mode === 'contact' && contactError && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-error/25 bg-error-soft p-5 text-error-ink"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">Không thể tra cứu đơn đặt vé</p>
                <p className="mt-1 text-sm opacity-90">{contactError.message}</p>
                {contactError.requestId && (
                  <p className="mt-1.5 font-mono text-xs opacity-75">
                    Mã tham chiếu: {contactError.requestId}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {mode === 'contact' && !contactLoading && contactResults !== null && !contactError && (
          <div className="mt-6 space-y-4">
            {contactResults.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center">
                <p className="font-display text-lg text-foreground">
                  Không tìm thấy đơn đặt vé phù hợp
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Hãy kiểm tra lại số điện thoại/email đã đặt hoặc chuyển sang tra cứu bằng mã vé.
                </p>
              </div>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Tìm thấy {contactResults.length} đơn đặt vé
                </p>
                {contactResults.map((item) => (
                  <LookupResultCard
                    key={item.id || item.bookingId || item.bookingCode}
                    booking={item}
                    savingId={savingId}
                    onSaveOffline={handleSaveOffline}
                  />
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </FadeIn>
  );
}

export default function BookingLookupPage() {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-[60vh] items-center justify-center bg-background px-4"
          role="status"
          aria-label="Đang tải trang tra cứu vé"
        >
          <Loader2 className="h-7 w-7 animate-spin text-primary motion-reduce:animate-none" />
        </div>
      }
    >
      <BookingLookupContent />
    </Suspense>
  );
}

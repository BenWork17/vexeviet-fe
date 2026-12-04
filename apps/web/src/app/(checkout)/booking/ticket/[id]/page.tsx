'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { getBookingByCode, getBookingById } from '@/lib/api/bookings';
import { getRouteById } from '@/lib/api/routes';
import { parseApiError, type ParsedApiError } from '@/lib/api/client';
import type { Booking, Route } from '@vexeviet/types';
import { ArrowLeft, CreditCard, Loader2, LogIn, Printer, RotateCcw, Search } from 'lucide-react';
import { FadeIn } from '@/components/motion';
import { TicketCard } from '@/components/features/booking/Ticket/TicketCard';
import { TicketBoardingActions } from '@/components/features/booking/Ticket/TicketBoardingActions';
import {
  isUuid,
  SUPPORT_EMAIL,
  SUPPORT_HOTLINE,
  SUPPORT_HOTLINE_TEL,
} from '@/components/features/booking/Ticket/ticket-utils';

function TicketSkeleton() {
  return (
    <div className="booking-ticket-page" role="status" aria-live="polite">
      <div className="mx-auto w-full max-w-2xl space-y-5 py-6">
        <div className="flex items-center justify-center gap-2.5 text-sm font-medium text-muted-foreground">
          <Loader2
            className="h-4 w-4 animate-spin text-primary motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span>Đang tải thông tin vé…</span>
        </div>
        <div
          className="overflow-hidden rounded-lg border border-border bg-card p-6 shadow-hn-sm"
          aria-hidden="true"
        >
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="space-y-2">
              <div className="h-6 w-28 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-4 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            </div>
            <div className="h-6 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
          <div className="my-5 h-16 w-full animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
          <div className="grid grid-cols-2 gap-4 py-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <div className="h-3.5 w-20 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="h-5 w-32 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-center border-t border-dashed border-border pt-6">
            <div className="h-[140px] w-[140px] animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    </div>
  );
}

function BookingTicketContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [routeDetail, setRouteDetail] = useState<Route | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ParsedApiError | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [qrModalSignal, setQrModalSignal] = useState(0);
  const qrContainerRef = useRef<HTMLDivElement>(null);

  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const bookingId = (rawId ?? '').trim();
  const bookingCodeHint = (searchParams.get('code') ?? '').trim().toUpperCase();

  useEffect(() => {
    let cancelled = false;

    async function fetchBooking() {
      if (!bookingId || bookingId === 'undefined' || bookingId === 'null') {
        setError({
          code: 'VALIDATION_ERROR',
          message: 'Mã đặt vé không hợp lệ. Vui lòng tra cứu lại bằng mã vé của bạn.',
          status: 400,
        });
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      setRouteDetail(null);

      try {
        let data: Booking;
        if (isUuid(bookingId)) {
          try {
            data = await getBookingById(bookingId);
          } catch (primaryErr) {
            const parsedPrimary = parseApiError(primaryErr);
            if (parsedPrimary.status === 401 && bookingCodeHint) {
              data = await getBookingByCode(bookingCodeHint);
            } else {
              throw primaryErr;
            }
          }
        } else {
          data = await getBookingByCode(bookingId.toUpperCase());
        }

        if (cancelled) return;
        setBooking(data);
        setLoading(false);

        const resolvedRouteId = data.routeId || data.route?.id || '';
        const needsRouteEnrichment =
          Boolean(resolvedRouteId) &&
          (!data.route?.origin ||
            !data.route?.destination ||
            !data.route?.departureTime ||
            (Boolean(data.pickupPointId || data.dropoffPointId) &&
              !(data.route?.pickupPoints?.length || data.route?.dropoffPoints?.length)));

        if (needsRouteEnrichment) {
          try {
            const fetchedRoute = await getRouteById(resolvedRouteId);
            if (!cancelled && fetchedRoute) {
              setRouteDetail(fetchedRoute);
            }
          } catch {
            // Optional route enrichment must never fail a loaded ticket
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(parseApiError(err));
          setBooking(null);
          setLoading(false);
        }
      }
    }

    void fetchBooking();
    return () => {
      cancelled = true;
    };
  }, [bookingId, bookingCodeHint, retryCount]);

  const handleBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      const hasSameOriginReferrer =
        Boolean(document.referrer) &&
        document.referrer.startsWith(window.location.origin);
      if (hasSameOriginReferrer) {
        router.back();
        return;
      }
    }
    router.push('/profile/bookings');
  }, [router]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <TicketSkeleton />;
  }

  if (error || !booking) {
    const isUnauthorized = error?.status === 401;
    const redirectTarget = bookingId
      ? `/booking/ticket/${encodeURIComponent(bookingId)}${
          bookingCodeHint ? `?code=${encodeURIComponent(bookingCodeHint)}` : ''
        }`
      : '/profile/bookings';

    return (
      <div className="booking-state-page">
        <div className="booking-state-card">
          <h1 className="booking-state-title">
            {isUnauthorized ? 'Vui lòng đăng nhập để xem vé' : 'Không tải được vé'}
          </h1>
          <p className="booking-state-text">
            {isUnauthorized
              ? 'Phiên đăng nhập chưa được xác thực để mở chi tiết vé theo mã nội bộ. Bạn có thể đăng nhập hoặc tra cứu trực tiếp bằng mã đặt vé.'
              : error?.message || 'Không tìm thấy thông tin vé.'}
          </p>
          {error?.requestId ? (
            <p className="mt-2 font-mono text-xs text-muted-foreground">
              Mã tham chiếu: {error.requestId}
            </p>
          ) : null}
          <div className="booking-state-actions">
            {isUnauthorized ? (
              <Link
                href={`/login?redirect=${encodeURIComponent(redirectTarget)}`}
                className="booking-action booking-action--inline"
              >
                <LogIn size={16} aria-hidden="true" />
                Đăng nhập
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="booking-action booking-action--inline"
              >
                <RotateCcw size={16} aria-hidden="true" />
                Thử lại
              </button>
            )}
            <Link
              href={
                bookingCodeHint
                  ? `/booking/lookup?code=${encodeURIComponent(bookingCodeHint)}`
                  : '/booking/lookup'
              }
              className="booking-secondary-action gap-2"
            >
              <Search size={16} aria-hidden="true" />
              Tra cứu bằng mã vé
            </Link>
            <button
              type="button"
              onClick={() => router.push('/profile/bookings')}
              className="booking-secondary-action"
            >
              Lịch sử đặt vé
            </button>
          </div>
        </div>
      </div>
    );
  }

  const resolvedBookingId = booking.id || booking.bookingId || bookingId;

  return (
    <FadeIn className="booking-ticket-page">
      <div className="booking-ticket-actions no-print">
        <button type="button" onClick={handleBack} className="booking-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Quay lại
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {booking.status === 'PENDING' && resolvedBookingId ? (
            <Link
              href={`/booking/payment?bookingId=${encodeURIComponent(resolvedBookingId)}`}
              className="booking-action booking-action--inline"
            >
              <CreditCard size={18} aria-hidden="true" />
              Thanh toán ngay
            </Link>
          ) : null}
          <button
            type="button"
            onClick={handlePrint}
            className={
              booking.status === 'PENDING'
                ? 'booking-secondary-action gap-2'
                : 'booking-action booking-action--inline'
            }
          >
            <Printer size={18} aria-hidden="true" />
            In vé
          </button>
        </div>
      </div>

      <TicketCard
        booking={booking}
        routeDetail={routeDetail}
        qrRef={qrContainerRef}
        onExpandQr={() => setQrModalSignal((n) => n + 1)}
      />

      <TicketBoardingActions
        booking={booking}
        routeDetail={routeDetail}
        qrContainerRef={qrContainerRef}
        externalOpenQrSignal={qrModalSignal}
      />

      <p className="booking-support no-print">
        Cần hỗ trợ? Liên hệ{' '}
        <a href={`tel:${SUPPORT_HOTLINE_TEL}`}>
          <strong>{SUPPORT_HOTLINE}</strong>
        </a>{' '}
        hoặc <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      </p>

      <style jsx global>{`
        @media print {
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          @page {
            size: A4;
            margin: 10mm;
          }
        }
      `}</style>
    </FadeIn>
  );
}

export default function BookingTicketPage() {
  return (
    <Suspense fallback={<TicketSkeleton />}>
      <BookingTicketContent />
    </Suspense>
  );
}

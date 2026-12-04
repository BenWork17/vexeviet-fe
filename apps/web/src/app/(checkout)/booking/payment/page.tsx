'use client';

import { useState, useCallback, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { PaymentForm } from '@/components/features/booking/PaymentForm/PaymentForm';
import { SeatHoldExpiredModal } from '@/components/features/booking/SeatHoldExpiredModal';
import { FadeIn } from '@/components/motion';
import { initiatePayment, VIETQR_SESSION_STORAGE_KEY } from '@/lib/api/payment';
import { createBooking, generateIdempotencyKey, getBookingById } from '@/lib/api/bookings';
import { parseApiError } from '@/lib/api/client';
import { PaymentMethod } from '@/types/payment';
import { useAppSelector, useAppDispatch } from '@/lib/hooks/redux';
import { useSeatHold } from '@/lib/hooks/useSeatHold';
import {
  selectBooking,
  setBookingId,
  clearHoldInfo,
  hydrateBooking,
  loadBookingContext,
} from '@/store/slices/bookingSlice';
import type { PassengerInfo } from '@/components/features/booking/PassengerInfoForm';
import {
  composeBookingNotes,
  splitVietnameseFullName,
} from '@/components/features/booking/passenger-utils';
import { formatLocalDateYmd } from '@/components/features/booking/Ticket/ticket-utils';
import { AlertCircle, ArrowLeft, Ticket } from 'lucide-react';

function PaymentPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const booking = useAppSelector(selectBooking);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const idempotencyKeyRef = useRef(generateIdempotencyKey());
  const createdBookingRef = useRef<{
    bookingId: string;
    bookingCode?: string;
    totalAmount: number;
  } | null>(null);

  const queryBookingId = searchParams.get('bookingId') || searchParams.get('id');

  const {
    holdId,
    expiresAt,
    isExpired,
    release,
    clearHold,
  } = useSeatHold({
    onExpire: () => {
      setShowExpiredModal(true);
    },
  });

  const [passengerInfo, setPassengerInfo] = useState<PassengerInfo | null>(null);
  useEffect(() => {
    const stored = sessionStorage.getItem('vexeviet_passenger_info');
    if (stored) {
      try {
        setPassengerInfo(JSON.parse(stored));
      } catch {
        // ignore parse errors
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      if (queryBookingId) {
        try {
          setIsHydrating(true);
          setError(null);
          const existing = await getBookingById(queryBookingId);
          if (cancelled) return;

          if (existing) {
            const seatList =
              existing.seats && existing.seats.length > 0
                ? existing.seats
                : existing.passengers?.map((p) => p.seatNumber).filter(Boolean) || [];
            const totalAmount = existing.totalAmount || 0;
            const resolvedId = existing.id || existing.bookingId || queryBookingId;

            createdBookingRef.current = {
              bookingId: resolvedId,
              bookingCode: existing.bookingCode,
              totalAmount,
            };

            dispatch(
              hydrateBooking({
                bookingId: resolvedId,
                currentRoute: {
                  id: existing.routeId || existing.route?.id || '',
                  price: seatList.length > 0 ? Math.round(totalAmount / seatList.length) : totalAmount,
                  busType: existing.route?.busType || 'STANDARD',
                  from: existing.route?.origin || existing.route?.departureLocation || '',
                  to: existing.route?.destination || existing.route?.arrivalLocation || '',
                  departureTime: existing.route?.departureTime || existing.departureDate || '',
                  pickupPoints: existing.route?.pickupPoints?.map((p, i) => ({
                    id: p.id || `p-${i + 1}`,
                    time: p.time,
                    location: p.location,
                    address: p.address,
                  })),
                  dropoffPoints: existing.route?.dropoffPoints?.map((p, i) => ({
                    id: p.id || `d-${i + 1}`,
                    time: p.time,
                    location: p.location,
                    address: p.address,
                  })),
                },
                selectedSeats: seatList.length > 0 ? seatList : ['1'],
                passengerCount: seatList.length || 1,
                totalPrice: totalAmount,
                promoCode: undefined,
                discount: 0,
                pickupPointId: existing.pickupPointId || undefined,
                dropoffPointId: existing.dropoffPointId || undefined,
                step: 'payment',
              })
            );
            setIsHydrating(false);
            return;
          }
        } catch (err) {
          if (!cancelled) {
            const parsed = parseApiError(err);
            setError(
              parsed.requestId
                ? `${parsed.message} (Mã tham chiếu: ${parsed.requestId})`
                : parsed.message
            );
          }
        }
      }

      if (!booking.currentRoute || booking.selectedSeats.length === 0) {
        const persisted = loadBookingContext();
        if (persisted?.currentRoute && persisted.selectedSeats && persisted.selectedSeats.length > 0) {
          dispatch(hydrateBooking(persisted));
          if (persisted.bookingId) {
            createdBookingRef.current = {
              bookingId: persisted.bookingId,
              totalAmount: Math.max(0, persisted.totalPrice - (persisted.discount || 0)),
            };
          }
        }
      } else if (booking.bookingId && !createdBookingRef.current) {
        createdBookingRef.current = {
          bookingId: booking.bookingId,
          totalAmount: Math.max(0, booking.totalPrice - (booking.discount || 0)),
        };
      }

      if (!cancelled) {
        setIsHydrating(false);
      }
    }

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [queryBookingId, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!queryBookingId && isExpired && holdId) {
      setShowExpiredModal(true);
    }
  }, [isExpired, holdId, queryBookingId]);

  const handleReturnToSeatSelection = useCallback(async () => {
    try {
      await release();
    } catch {
      // Ignore errors - hold might already be expired
    }

    clearHold();
    dispatch(clearHoldInfo());
    router.push('/search');
  }, [release, clearHold, dispatch, router]);

  const handleHoldExpire = useCallback(() => {
    if (!isProcessing && !queryBookingId) {
      setShowExpiredModal(true);
    }
  }, [isProcessing, queryBookingId]);

  if (isHydrating) {
    return (
      <div className="booking-page-loading" role="status" aria-live="polite">
        <p>Đang tải thông tin thanh toán…</p>
      </div>
    );
  }

  if (!booking.currentRoute || booking.selectedSeats.length === 0) {
    return (
      <div className="booking-state-page">
        <div className="booking-state-card">
          <span className="booking-state-icon" aria-hidden="true">
            <Ticket size={24} />
          </span>
          <h1 className="booking-state-title">Chưa có thông tin đặt vé</h1>
          <p className="booking-state-text">
            {error || 'Vui lòng chọn ghế trước khi thanh toán.'}
          </p>
          <div className="booking-state-actions">
            <button
              type="button"
              onClick={() => router.push('/search')}
              className="booking-action booking-action--inline"
            >
              Quay lại tìm kiếm
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pickupPoints = booking.currentRoute.pickupPoints || [];
  const dropoffPoints = booking.currentRoute.dropoffPoints || [];
  const selectedPickupId = booking.pickupPointId || pickupPoints[0]?.id || 'p1';
  const selectedDropoffId = booking.dropoffPointId || dropoffPoints[0]?.id || 'd1';
  const selectedPickup = pickupPoints.find((p) => p.id === selectedPickupId);
  const selectedDropoff = dropoffPoints.find((p) => p.id === selectedDropoffId);

  const pickupSummary = selectedPickup
    ? `${selectedPickup.time ? `${selectedPickup.time} · ` : ''}${selectedPickup.location}`
    : undefined;
  const dropoffSummary = selectedDropoff
    ? `${selectedDropoff.time ? `${selectedDropoff.time} · ` : ''}${selectedDropoff.location}`
    : undefined;

  const discount = queryBookingId ? 0 : Math.min(booking.totalPrice, Math.max(0, booking.discount || 0));
  const displayedAmount = Math.max(0, booking.totalPrice - discount);

  const handlePaymentMethodSelect = async (method: PaymentMethod) => {
    if (isProcessing) return;

    if (!queryBookingId && isExpired) {
      setShowExpiredModal(true);
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      let activeBookingId = createdBookingRef.current?.bookingId || booking.bookingId;
      let activeBookingCode = createdBookingRef.current?.bookingCode;
      let payableAmount = createdBookingRef.current?.totalAmount || displayedAmount;

      if (!activeBookingId) {
        if (!passengerInfo?.email?.trim() || !passengerInfo?.phone?.trim()) {
          setIsProcessing(false);
          setError('Thiếu thông tin liên hệ hành khách. Vui lòng quay lại bước Thông tin hành khách để hoàn tất.');
          return;
        }

        const seatLabels = booking.heldSeats.length > 0 ? booking.heldSeats : booking.selectedSeats;
        const departureDate = formatLocalDateYmd(booking.currentRoute!.departureTime, true);

        const passengers = passengerInfo.passengers?.length
          ? passengerInfo.passengers.map((p) => ({
              firstName: p.firstName,
              lastName: p.lastName,
              seatNumber: p.seatNumber,
              idNumber: p.idNumber || undefined,
              dateOfBirth: p.dateOfBirth || undefined,
            }))
          : seatLabels.map((seatNumber) => {
              const { lastName, firstName } = splitVietnameseFullName(
                passengerInfo.fullName || 'Khách hàng'
              );
              return { firstName: firstName || 'Khách hàng', lastName, seatNumber };
            });

        const composedNotes =
          booking.notes ||
          composeBookingNotes(passengerInfo.notes, {
            enabled: Boolean(passengerInfo.vatInvoice),
            companyName: passengerInfo.vatCompanyName,
            taxCode: passengerInfo.vatTaxCode,
            email: passengerInfo.vatEmail,
          });

        const bookingResponse = await createBooking({
          routeId: booking.currentRoute!.id,
          departureDate,
          seats: seatLabels,
          passengers,
          pickupPointId: selectedPickupId,
          dropoffPointId: selectedDropoffId,
          contactInfo: {
            email: passengerInfo.email.trim(),
            phone: passengerInfo.phone.trim(),
            fullName: passengerInfo.fullName?.trim() || '',
          },
          ...(booking.promoCode ? { promoCode: booking.promoCode } : {}),
          idempotencyKey: idempotencyKeyRef.current,
          notes: composedNotes,
        });

        activeBookingId = bookingResponse.bookingId;
        activeBookingCode = bookingResponse.bookingCode;
        payableAmount =
          bookingResponse.totalAmount ??
          bookingResponse.totalPrice?.amount ??
          bookingResponse.totalPrice?.breakdown?.total ??
          displayedAmount;

        createdBookingRef.current = {
          bookingId: activeBookingId,
          bookingCode: activeBookingCode,
          totalAmount: payableAmount,
        };

        dispatch(setBookingId(activeBookingId));
      }

      const paymentResponse = await initiatePayment(
        activeBookingId,
        method,
        payableAmount
      );

      if (method === 'BANK_TRANSFER') {
        const paymentId = paymentResponse.paymentId || paymentResponse.transactionId;
        try {
          sessionStorage.setItem(
            VIETQR_SESSION_STORAGE_KEY,
            JSON.stringify({
              paymentId,
              transactionRef: paymentResponse.transactionId,
              bookingId: activeBookingId,
              bookingCode: activeBookingCode,
              amount: payableAmount,
              expiredAt: paymentResponse.expiredAt || paymentResponse.vietqr?.expiresAt,
              vietqr: paymentResponse.vietqr,
            })
          );
        } catch {
          // Ignore storage quota errors; VietQR page also hydrates via GET /payments/:id
        }

        const qs = new URLSearchParams();
        if (paymentId) qs.set('paymentId', paymentId);
        qs.set('bookingId', activeBookingId);
        if (paymentResponse.transactionId) {
          qs.set('transactionRef', paymentResponse.transactionId);
        }
        router.push(`/booking/payment/vietqr?${qs.toString()}`);
        return;
      }

      if (paymentResponse.success && paymentResponse.paymentUrl) {
        window.location.href = paymentResponse.paymentUrl;
      } else {
        throw new Error('Không nhận được link thanh toán từ server');
      }
    } catch (err) {
      setIsProcessing(false);
      const parsed = parseApiError(err);
      const errorMessage =
        parsed.requestId && !parsed.message.includes(parsed.requestId)
          ? `${parsed.message} (Mã tham chiếu: ${parsed.requestId})`
          : parsed.message;
      setError(errorMessage);
      if (!createdBookingRef.current?.bookingId) {
        idempotencyKeyRef.current = generateIdempotencyKey();
      }
    }
  };

  return (
    <>
      <FadeIn className="booking-container">
        {!queryBookingId && (
          <Link href="/booking/passenger-info" className="booking-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            Quay lại thông tin hành khách &amp; điểm đón trả
          </Link>
        )}

        <div className="booking-panel-head">
          <div>
            <h1 className="booking-title">Thanh toán</h1>
            <p className="booking-subtitle">
              Kiểm tra thông tin chuyến đi, điểm đón trả đã chọn và hoàn tất thanh toán an toàn.
            </p>
          </div>
        </div>

        {error ? (
          <div className="booking-inline-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <div>
              <strong>Không thể xử lý thanh toán</strong>
              <p>{error}</p>
            </div>
          </div>
        ) : null}

        <div className="booking-panel booking-panel--paper">
          <PaymentForm
            bookingId={booking.bookingId || holdId || ''}
            expiresAt={!queryBookingId ? (expiresAt || undefined) : undefined}
            onExpire={handleHoldExpire}
            tripDetails={{
              from: booking.currentRoute.from,
              to: booking.currentRoute.to,
              departureTime: booking.currentRoute.departureTime,
              busType: booking.currentRoute.busType,
            }}
            passengerCount={booking.selectedSeats.length}
            amount={displayedAmount}
            subtotal={discount > 0 ? booking.totalPrice : undefined}
            promoCode={discount > 0 ? booking.promoCode : undefined}
            discount={discount}
            pickupSummary={pickupSummary}
            dropoffSummary={dropoffSummary}
            canChangeStopPoints={!queryBookingId && !createdBookingRef.current?.bookingId}
            onMethodSelect={handlePaymentMethodSelect}
            isProcessing={isProcessing}
          />
        </div>
      </FadeIn>

      <SeatHoldExpiredModal
        isOpen={showExpiredModal}
        onReturnToSeatSelection={handleReturnToSeatSelection}
      />
    </>
  );
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="booking-page-loading" role="status" aria-live="polite">
          <p>Đang tải thông tin thanh toán…</p>
        </div>
      }
    >
      <PaymentPageContent />
    </Suspense>
  );
}

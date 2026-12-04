'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector, useAppDispatch } from '@/lib/hooks/redux';
import { useSeatHold } from '@/lib/hooks/useSeatHold';
import { useAuth } from '@/lib/hooks/useAuth';
import { getRouteById } from '@/lib/api/routes';
import {
  selectBooking,
  setStep,
  setPickupPoint,
  setDropoffPoint,
  setRouteStopPoints,
  setPromoInfo,
  clearPromoInfo,
  setNotes,
  setVatInvoice,
  clearHoldInfo,
  hydrateBooking,
  loadBookingContext,
  type BookingStopPoint,
} from '@/store/slices/bookingSlice';
import { PassengerInfoForm, type PassengerInfo } from '@/components/features/booking/PassengerInfoForm';
import { PickupDropoffSelector } from '@/components/features/booking/PickupDropoffSelector';
import { VoucherBox } from '@/components/features/booking/VoucherBox';
import { CountdownTimer } from '@/components/features/booking/CountdownTimer';
import { SeatHoldExpiredModal } from '@/components/features/booking/SeatHoldExpiredModal';
import { FadeIn } from '@/components/motion';
import { composeBookingNotes } from '@/components/features/booking/passenger-utils';
import {
  formatBusTypeLabel,
  formatCurrencyVnd,
  formatTicketDateTime,
} from '@/components/features/booking/Ticket/ticket-utils';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

const PASSENGER_INFO_STORAGE_KEY = 'vexeviet_passenger_info';

function loadSavedPassengerInfo(): Partial<PassengerInfo> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PASSENGER_INFO_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<PassengerInfo>;
  } catch {
    return null;
  }
}

export default function PassengerInfoPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const booking = useAppSelector(selectBooking);
  const { user } = useAuth();

  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoadingPoints, setIsLoadingPoints] = useState(false);
  const fetchedStopPointsRouteIdRef = useRef<string | null>(null);

  const {
    expiresAt,
    isExpired,
    release,
    clearHold,
  } = useSeatHold({
    onExpire: () => {
      setShowExpiredModal(true);
    },
  });

  // Hydrate booking context from sessionStorage on F5 / refresh before checking redirect
  useEffect(() => {
    if (!booking.currentRoute || booking.selectedSeats.length === 0) {
      const persisted = loadBookingContext();
      if (persisted?.currentRoute && persisted.selectedSeats && persisted.selectedSeats.length > 0) {
        dispatch(hydrateBooking(persisted));
      }
    }
    setIsHydrated(true);
  }, [booking.currentRoute, booking.selectedSeats.length, dispatch]);

  // Check if we have required booking data after hydration
  useEffect(() => {
    if (!isHydrated) return;

    if (!booking.currentRoute || booking.selectedSeats.length === 0) {
      router.push('/search');
      return;
    }

    if (isExpired) {
      setShowExpiredModal(true);
    }
  }, [isHydrated, booking.currentRoute, booking.selectedSeats, isExpired, router]);

  // Hydrate route pickup/dropoff points if not yet present on currentRoute
  const currentRouteId = booking.currentRoute?.id;
  const existingPickupCount = booking.currentRoute?.pickupPoints?.length ?? 0;
  const existingDropoffCount = booking.currentRoute?.dropoffPoints?.length ?? 0;

  useEffect(() => {
    if (!isHydrated || !currentRouteId) return;
    if (existingPickupCount > 0 || existingDropoffCount > 0) {
      return;
    }
    if (fetchedStopPointsRouteIdRef.current === currentRouteId) {
      return;
    }
    fetchedStopPointsRouteIdRef.current = currentRouteId;

    let cancelled = false;
    async function loadStopPoints(routeId: string) {
      setIsLoadingPoints(true);
      try {
        const fetched = await getRouteById(routeId);
        if (cancelled || !fetched) return;
        const mapPoints = (
          items: Array<{ id?: string; time?: string; location?: string; address?: string; name?: string }> | undefined,
          prefix: string
        ): BookingStopPoint[] =>
          (items || []).map((p, index) => ({
            id: p.id || `${prefix}-${index + 1}`,
            time: p.time,
            location: p.location || p.name || '',
            address: p.address,
          }));
        const mappedPickups = mapPoints(fetched.pickupPoints, 'p');
        const mappedDropoffs = mapPoints(fetched.dropoffPoints, 'd');
        if (mappedPickups.length > 0 || mappedDropoffs.length > 0) {
          dispatch(
            setRouteStopPoints({
              pickupPoints: mappedPickups,
              dropoffPoints: mappedDropoffs,
            })
          );
        }
      } catch {
        // Non-blocking: booking still proceeds with default station fallback
      } finally {
        if (!cancelled) {
          setIsLoadingPoints(false);
        }
      }
    }

    void loadStopPoints(currentRouteId);
    return () => {
      cancelled = true;
    };
  }, [isHydrated, currentRouteId, existingPickupCount, existingDropoffCount, dispatch]);

  const initialFormData = useMemo<Partial<PassengerInfo>>(() => {
    const saved = loadSavedPassengerInfo();
    const userFullName = user
      ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
      : '';
    if (saved) {
      return {
        fullName: saved.fullName || userFullName,
        phone: saved.phone || user?.phone || '',
        email: saved.email || user?.email || '',
        passengers: saved.passengers,
        acceptTerms: Boolean(saved.acceptTerms),
        notes: saved.notes ?? booking.notes,
        vatInvoice: saved.vatInvoice ?? booking.vatInvoice,
        vatCompanyName: saved.vatCompanyName,
        vatTaxCode: saved.vatTaxCode,
        vatEmail: saved.vatEmail,
      };
    }
    return {
      fullName: userFullName,
      phone: user?.phone || '',
      email: user?.email || '',
      acceptTerms: false,
      notes: booking.notes || '',
      vatInvoice: Boolean(booking.vatInvoice),
    };
  }, [user, booking.notes, booking.vatInvoice]);

  const handleBack = useCallback(() => {
    if (booking.currentRoute?.id) {
      router.push(`/booking/${encodeURIComponent(booking.currentRoute.id)}`);
      return;
    }
    router.back();
  }, [booking.currentRoute?.id, router]);

  const handleExpiredReturn = useCallback(async () => {
    try {
      await release();
    } catch {
      // Ignore errors
    }

    clearHold();
    dispatch(clearHoldInfo());
    router.push('/search');
  }, [release, clearHold, dispatch, router]);

  const handleSubmit = useCallback(
    async (data: PassengerInfo) => {
      setIsSubmitting(true);

      try {
        sessionStorage.setItem(PASSENGER_INFO_STORAGE_KEY, JSON.stringify(data));

        const composedNotes = composeBookingNotes(data.notes, {
          enabled: Boolean(data.vatInvoice),
          companyName: data.vatCompanyName,
          taxCode: data.vatTaxCode,
          email: data.vatEmail,
        });
        dispatch(setNotes(composedNotes || undefined));
        dispatch(setVatInvoice(Boolean(data.vatInvoice)));

        dispatch(setStep('payment'));
        router.push('/booking/payment');
      } catch (error) {
        console.error('Error submitting passenger info:', error);
        setIsSubmitting(false);
      }
    },
    [dispatch, router]
  );

  if (!isHydrated || !booking.currentRoute || booking.selectedSeats.length === 0) {
    return null;
  }

  const seatLabels = booking.heldSeats.length > 0 ? booking.heldSeats : booking.selectedSeats;
  const pickupPoints = booking.currentRoute.pickupPoints || [];
  const dropoffPoints = booking.currentRoute.dropoffPoints || [];
  const selectedPickupId = booking.pickupPointId || pickupPoints[0]?.id;
  const selectedDropoffId = booking.dropoffPointId || dropoffPoints[0]?.id;
  const selectedPickup = pickupPoints.find((p) => p.id === selectedPickupId);
  const selectedDropoff = dropoffPoints.find((p) => p.id === selectedDropoffId);

  const subtotal = booking.totalPrice;
  const discount = Math.min(subtotal, Math.max(0, booking.discount || 0));
  const finalTotal = Math.max(0, subtotal - discount);

  return (
    <>
      <FadeIn className="booking-container">
        <button type="button" onClick={handleBack} className="booking-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Quay lại chọn ghế
        </button>

        <div className="booking-panel-head">
          <div>
            <h1 className="booking-title">Thông tin hành khách &amp; Điểm đón trả</h1>
            <p className="booking-subtitle">
              Chọn điểm đón/trả thuận tiện và nhập thông tin chính xác để nhận vé điện tử QR.
            </p>
          </div>
        </div>

        <div className="booking-layout">
          <div>
            <PickupDropoffSelector
              pickupPoints={pickupPoints}
              dropoffPoints={dropoffPoints}
              selectedPickupId={selectedPickupId}
              selectedDropoffId={selectedDropoffId}
              onSelectPickup={(id) => dispatch(setPickupPoint(id))}
              onSelectDropoff={(id) => dispatch(setDropoffPoint(id))}
              disabled={isSubmitting}
              isLoading={isLoadingPoints}
            />

            <div className="booking-panel booking-panel--paper">
              {user ? (
                <div className="booking-info-note">
                  <strong>Thông tin tự động điền</strong>
                  <span>
                    Chúng tôi đã điền sẵn thông tin từ tài khoản của bạn. Vui lòng kiểm tra và cập nhật nếu cần.
                  </span>
                </div>
              ) : null}

              <PassengerInfoForm
                initialData={initialFormData}
                onSubmit={handleSubmit}
                isSubmitting={isSubmitting}
              />
            </div>
          </div>

          <aside className="booking-summary" aria-labelledby="trip-summary-title">
            <div className="booking-panel-head">
              <h2 id="trip-summary-title" className="booking-summary-title">
                Chuyến đi
              </h2>
              <p className="booking-panel-note">{booking.selectedSeats.length} ghế</p>
            </div>

            {expiresAt && !isExpired ? (
              <div className="booking-summary-block">
                <CountdownTimer
                  expiresAt={expiresAt}
                  onExpire={() => setShowExpiredModal(true)}
                />
              </div>
            ) : null}

            <div className="booking-summary-block">
              <div className="booking-ledger-row">
                <span>Tuyến</span>
                <strong>
                  {booking.currentRoute.from || 'Đang cập nhật'} →{' '}
                  {booking.currentRoute.to || 'Đang cập nhật'}
                </strong>
              </div>
              <div className="booking-ledger-row">
                <span>Khởi hành</span>
                <strong>{formatTicketDateTime(booking.currentRoute.departureTime)}</strong>
              </div>
              <div className="booking-ledger-row">
                <span>Loại xe</span>
                <strong>{formatBusTypeLabel(booking.currentRoute.busType)}</strong>
              </div>
              {selectedPickup ? (
                <div className="booking-ledger-row">
                  <span>Điểm đón</span>
                  <strong>
                    {selectedPickup.time ? `${selectedPickup.time} · ` : ''}
                    {selectedPickup.location}
                  </strong>
                </div>
              ) : null}
              {selectedDropoff ? (
                <div className="booking-ledger-row">
                  <span>Điểm trả</span>
                  <strong>
                    {selectedDropoff.time ? `${selectedDropoff.time} · ` : ''}
                    {selectedDropoff.location}
                  </strong>
                </div>
              ) : null}
            </div>

            <div className="booking-summary-block">
              <p className="booking-panel-note">Ghế đã chọn</p>
              <div className="booking-summary-seats">
                {seatLabels.map((seatLabel) => (
                  <span key={seatLabel} className="booking-seat-chip">
                    {seatLabel}
                  </span>
                ))}
              </div>
              <p className="booking-summary-note">
                {booking.selectedSeats.length} ghế · Tạm tính {formatCurrencyVnd(subtotal)}
              </p>
            </div>

            <div className="booking-summary-block">
              <VoucherBox
                subtotal={subtotal}
                routeId={booking.currentRoute.id}
                operatorId={booking.currentRoute.operatorId}
                appliedCode={booking.promoCode}
                appliedDiscount={discount}
                onApply={({ promoCode, discount: discountAmt }) => {
                  dispatch(setPromoInfo({ promoCode, discount: discountAmt }));
                }}
                onClear={() => dispatch(clearPromoInfo())}
                disabled={isSubmitting}
              />
            </div>

            <div className="booking-summary-total">
              <div className="w-full">
                {discount > 0 ? (
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-success-ink">
                    <span>Giảm giá ({booking.promoCode})</span>
                    <span className="font-mono">-{formatCurrencyVnd(discount)}</span>
                  </div>
                ) : null}
                <p className="booking-summary-total-label">Tổng tạm tính</p>
                <p className="booking-summary-amount">{formatCurrencyVnd(finalTotal)}</p>
                <p className="booking-summary-note">
                  Phí dịch vụ (nếu có) được tính chính xác khi tạo đơn ở bước thanh toán.
                </p>
              </div>
            </div>

            <div className="booking-secure-note">
              <ShieldCheck size={18} aria-hidden="true" />
              <span>
                <strong>Thanh toán an toàn.</strong> Thông tin của bạn được mã hóa và bảo mật.
              </span>
            </div>
          </aside>
        </div>
      </FadeIn>

      <SeatHoldExpiredModal
        isOpen={showExpiredModal}
        onReturnToSeatSelection={handleExpiredReturn}
      />
    </>
  );
}

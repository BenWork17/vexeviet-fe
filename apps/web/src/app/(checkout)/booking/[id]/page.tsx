'use client';

import React, { Suspense, useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SeatMap, SeatData } from '@/components/features/booking/SeatMap/SeatMap';
import { BusSeatLayout } from '@/components/features/booking/SeatMap/layouts';
import {
  SeatMap3D,
  SeatMapViewToggle,
  formatDepartureDateParam,
  normalizeSeatAvailabilityData,
  type SeatMapViewMode,
} from '@/components/features/booking/SeatMap/SeatMap3D';
import { SmartSeatRecommenderBar } from '@/components/features/booking/SeatMap/SmartSeatRecommenderBar';
import {
  recommendSeats,
  type SeatPreferenceId,
} from '@/components/features/booking/SeatMap/seatRecommender';
import {
  clearGuestSeatDraft,
  loadGuestSeatDraft,
  parseBookingQueryContext,
  pickQuickRecommendedSeatIds,
  saveGuestSeatDraft,
} from '@/components/features/booking/SeatMap/guestSeatDraft';
import { CountdownTimer } from '@/components/features/booking/CountdownTimer';
import { SeatConflictModal } from '@/components/features/booking/SeatConflictModal';
import { SeatHoldExpiredModal } from '@/components/features/booking/SeatHoldExpiredModal';
import { OperatorRatingChip } from '@/components/features/reviews';
import { FadeIn } from '@/components/motion';
import { useAppDispatch, useAppSelector } from '@/lib/hooks/redux';
import { useAuth } from '@/lib/hooks/useAuth';
import { useSeatHold } from '@/lib/hooks/useSeatHold';
import {
  setSeats,
  setTotalPrice,
  setStep,
  clearHoldInfo,
  initBooking,
  hydrateBooking,
  loadBookingContext,
  saveBookingContext,
} from '@/store/slices/bookingSlice';
import { getSeatAvailability } from '@/lib/api/bookings';
import { getRouteById } from '@/lib/api/routes';
import type { SeatAvailability, SeatDetail } from '@vexeviet/types';
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  LogIn,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';

export default function BookingPage({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={<BookingLoading label="Đang tải sơ đồ ghế..." />}>
      <BookingPageContent routeId={params.id} />
    </Suspense>
  );
}

function BookingPageContent({ routeId }: { routeId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const {
    currentRoute,
    selectedSeats: reduxSelectedSeats,
    totalPrice: reduxTotalPrice,
    pickupPointId,
    dropoffPointId,
  } = useAppSelector((state) => state.booking);
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const queryContext = useMemo(
    () => parseBookingQueryContext(searchParams),
    [searchParams]
  );

  const [selectedSeats, setSelectedSeats] = useState<string[]>(() =>
    currentRoute?.id === routeId ? reduxSelectedSeats : []
  );
  const [seats, setSeatsData] = useState<SeatData[]>([]);
  const [seatAvailability, setSeatAvailability] = useState<SeatAvailability | null>(null);
  const [viewMode, setViewMode] = useState<SeatMapViewMode>('2d');
  const [activePreference, setActivePreference] = useState<SeatPreferenceId | null>(null);
  const [loading, setLoading] = useState(true);
  const [isHydratingRoute, setIsHydratingRoute] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seatLimitNotice, setSeatLimitNotice] = useState<string | null>(null);
  const [guestAuthNotice, setGuestAuthNotice] = useState<string | null>(null);
  const [restoredSeatsNotice, setRestoredSeatsNotice] = useState<string | null>(null);
  const [isRedirectingToLogin, setIsRedirectingToLogin] = useState(false);
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const [conflictedSeats, setConflictedSeats] = useState<string[]>([]);

  const redirectTimerRef = useRef<number | null>(null);
  const pendingDraftRestoreRef = useRef(false);
  const selectedSeatsRef = useRef<string[]>(selectedSeats);
  selectedSeatsRef.current = selectedSeats;

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const currentBusType =
    seatAvailability?.busTemplate?.busType || currentRoute?.busType || 'STANDARD';
  const busTypeDisplay = currentBusType.toString().toUpperCase();
  const busTypeLabel =
    {
      STANDARD: 'Ghế ngồi',
      SLEEPER: 'Giường nằm',
      SLEEPER_BUS: 'Giường nằm',
      LIMOUSINE: 'Limousine',
      VIP: 'Ghế VIP',
    }[busTypeDisplay] || 'Xe khách';
  const basePrice = currentRoute?.price || 250000;
  const vipSurcharge = 50000;

  const isSleeper =
    busTypeDisplay === 'SLEEPER' ||
    busTypeDisplay === 'SLEEPER_BUS' ||
    (seatAvailability?.busTemplate?.floors ?? 1) >= 2;

  const departureDate = useMemo(
    () =>
      queryContext.departureDateParam ||
      formatDepartureDateParam(currentRoute?.departureTime),
    [currentRoute?.departureTime, queryContext.departureDateParam]
  );

  const mapSeatsToLegacy = useCallback((normalized: SeatAvailability): SeatData[] => {
    return normalized.seats.map((seat: SeatDetail) => ({
      id: seat.id || seat.seatNumber || seat.seatLabel,
      status: seat.status === 'AVAILABLE' ? 'available' : 'occupied',
      type: seat.seatType === 'VIP' ? 'vip' : 'standard',
    }));
  }, []);

  const totalPrice = useMemo(() => {
    if (selectedSeats.length === 0) return 0;

    if (seatAvailability && seatAvailability.seats.length > 0) {
      return selectedSeats.reduce((sum, seatId) => {
        const seat = seatAvailability.seats.find(
          (s) => s.id === seatId || s.seatNumber === seatId || s.seatLabel === seatId
        );
        return sum + (seat?.finalPrice || basePrice);
      }, 0);
    }

    return selectedSeats.reduce((sum, seatId) => {
      const seat = seats.find((s) => s.id === seatId);
      const price = seat?.type === 'vip' ? basePrice + vipSurcharge : basePrice;
      return sum + price;
    }, 0);
  }, [selectedSeats, seats, basePrice, vipSurcharge, seatAvailability]);

  const selectedSeatItems = useMemo(() => {
    return selectedSeats.map((id) => {
      const seat = seatAvailability?.seats.find(
        (s) => s.id === id || s.seatNumber === id || s.seatLabel === id
      );
      return {
        id,
        label: seat?.seatLabel || seat?.seatNumber || id,
        seatNumber: seat?.seatNumber || seat?.seatLabel || id,
      };
    });
  }, [seatAvailability, selectedSeats]);

  // Smart Seat Recommender computation (shared by both 2D & 3D views)
  const seatRecommendation = useMemo(() => {
    if (!activePreference || !seatAvailability?.seats?.length) return null;
    return recommendSeats(
      seatAvailability.seats,
      seatAvailability.busTemplate,
      activePreference,
      3
    );
  }, [activePreference, seatAvailability]);

  const recommendedSeatIds = useMemo(
    () => seatRecommendation?.seatIds ?? [],
    [seatRecommendation]
  );

  // Seat hold hook (invoked only when authenticated user clicks Continue)
  const {
    expiresAt,
    isHolding,
    isExpired,
    hold,
    clearHold,
    refreshAvailability: refreshSeatAvailability,
  } = useSeatHold({
    onHoldSuccess: () => {
      const labels = selectedSeatItems.map((item) => item.seatNumber);
      clearGuestSeatDraft();
      dispatch(setSeats(labels));
      dispatch(setTotalPrice(totalPrice));
      dispatch(setStep('passenger-info'));
      router.push('/booking/passenger-info');
    },
    onHoldError: (holdError) => {
      if (
        holdError.message.includes('409') ||
        holdError.message.includes('conflict') ||
        holdError.message.includes('đã có người')
      ) {
        setConflictedSeats(selectedSeatItems.map((item) => item.label));
        setShowConflictModal(true);
      } else {
        setError(holdError.message);
      }
    },
    onExpire: () => {
      setShowExpiredModal(true);
    },
  });

  // Hydrate route & any pre-login selected seats (NO forced redirect for guests!)
  useEffect(() => {
    const guestDraft = loadGuestSeatDraft(routeId);
    const persisted = loadBookingContext();

    if (guestDraft && guestDraft.selectedSeats.length > 0) {
      pendingDraftRestoreRef.current = true;
      setSelectedSeats((prev) =>
        prev.length > 0 ? prev : guestDraft.selectedSeats
      );
    }

    if (currentRoute && currentRoute.id === routeId) {
      return;
    }

    if (persisted?.currentRoute && persisted.currentRoute.id === routeId) {
      dispatch(hydrateBooking(persisted));
      const seatsToRestore =
        guestDraft?.selectedSeats?.length
          ? guestDraft.selectedSeats
          : persisted.selectedSeats || [];
      if (seatsToRestore.length > 0) {
        setSelectedSeats(seatsToRestore);
      }
      return;
    }

    let cancelled = false;
    async function hydrateRoute() {
      try {
        setIsHydratingRoute(true);
        setError(null);
        const data = await getRouteById(routeId);
        if (cancelled) return;
        if (!data) {
          setError('Không tìm thấy thông tin chuyến xe');
          setLoading(false);
          return;
        }
        const priceNum =
          typeof data.price === 'string' ? parseFloat(data.price) : data.price || 0;
        dispatch(
          initBooking({
            id: data.id,
            price: priceNum,
            busType: data.busType || 'STANDARD',
            from: data.departureLocation || data.origin || '',
            to: data.arrivalLocation || data.destination || '',
            departureTime: data.departureTime,
            operatorId: data.operator?.id || data.operatorId,
            operatorName:
              data.operator?.name ||
              [data.operator?.firstName, data.operator?.lastName].filter(Boolean).join(' ') ||
              undefined,
            operatorRating: data.operator?.rating ?? null,
            operatorReviewCount: data.operator?.reviewCount ?? 0,
            pickupPoints: (data.pickupPoints || []).map((p, i) => ({
              id: p.id || `p-${i + 1}`,
              time: p.time,
              location: p.location || '',
              address: p.address,
            })),
            dropoffPoints: (data.dropoffPoints || []).map((p, i) => ({
              id: p.id || `d-${i + 1}`,
              time: p.time,
              location: p.location || '',
              address: p.address,
            })),
          })
        );
      } catch (err: unknown) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Không thể tải thông tin chuyến xe';
          setError(message);
          setLoading(false);
        }
      } finally {
        if (!cancelled) {
          setIsHydratingRoute(false);
        }
      }
    }

    hydrateRoute();
    return () => {
      cancelled = true;
    };
  }, [routeId, currentRoute, dispatch]);

  const loadSeatMap = useCallback(
    async (isRefresh = false) => {
      if (!currentRoute || currentRoute.id !== routeId) return;

      setLoading(true);
      setError(null);

      try {
        const availability = isRefresh
          ? await refreshSeatAvailability(routeId, departureDate)
          : await getSeatAvailability(routeId, departureDate);

        if (!availability || !availability.seats || availability.seats.length === 0) {
          throw new Error('Không có dữ liệu chỗ ngồi từ server');
        }

        const normalized = normalizeSeatAvailabilityData(
          availability,
          currentRoute.busType,
          basePrice
        );
        setSeatAvailability(normalized);
        setSeatsData(mapSeatsToLegacy(normalized));

        // Reconcile persisted/guest-draft selections to valid AVAILABLE seat IDs (pure, outside state updater)
        const prevTokens = selectedSeatsRef.current;
        const validIds: string[] = [];
        const droppedLabels: string[] = [];

        prevTokens.forEach((token) => {
          const matched = normalized.seats.find(
            (s) => s.id === token || s.seatNumber === token || s.seatLabel === token
          );
          if (matched && matched.status === 'AVAILABLE' && matched.isSelectable) {
            if (!validIds.includes(matched.id)) {
              validIds.push(matched.id);
            }
          } else if (token) {
            droppedLabels.push(matched?.seatLabel || token);
          }
        });

        setSelectedSeats(validIds);
        if (pendingDraftRestoreRef.current && droppedLabels.length > 0) {
          setSeatLimitNotice(
            `Ghế ${droppedLabels.join(', ')} vừa có khách khác đặt nên đã được bỏ chọn.`
          );
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Lỗi kết nối server';
        console.error('[BookingPage] Error:', err);
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [
      basePrice,
      currentRoute,
      departureDate,
      mapSeatsToLegacy,
      refreshSeatAvailability,
      routeId,
    ]
  );

  // Load real seat availability immediately for both guests and authenticated users
  useEffect(() => {
    if (!currentRoute || currentRoute.id !== routeId) return;
    void loadSeatMap(false);
  }, [routeId, currentRoute, loadSeatMap]);

  // Show restored-seats banner & clear draft once user returns authenticated after deferred login
  useEffect(() => {
    if (isAuthLoading || !isAuthenticated || loading || !pendingDraftRestoreRef.current) {
      return;
    }
    pendingDraftRestoreRef.current = false;
    clearGuestSeatDraft();
    if (selectedSeatItems.length > 0) {
      const labels = selectedSeatItems.map((item) => item.label);
      setRestoredSeatsNotice(
        `Đã khôi phục ghế bạn chọn trước khi đăng nhập: ${labels.join(', ')}`
      );
    }
  }, [isAuthLoading, isAuthenticated, loading, selectedSeatItems]);

  // Keep Redux bookingSlice continuously synchronized with live 2D/3D seat selection
  // Always persist seatNumber labels (never raw UUIDs) so passenger-info/payment & sessionStorage stay consistent
  useEffect(() => {
    if (loading || !currentRoute || currentRoute.id !== routeId) return;

    const seatNumbers = selectedSeatItems.map((item) => item.seatNumber);
    const sameSeats =
      reduxSelectedSeats.length === seatNumbers.length &&
      reduxSelectedSeats.every((label, idx) => label === seatNumbers[idx]);

    if (!sameSeats) {
      dispatch(setSeats(seatNumbers));
    }
    if (reduxTotalPrice !== totalPrice) {
      dispatch(setTotalPrice(totalPrice));
    }
  }, [
    currentRoute,
    dispatch,
    loading,
    reduxSelectedSeats,
    reduxTotalPrice,
    routeId,
    selectedSeatItems,
    totalPrice,
  ]);

  const handleSeatSelect = useCallback((seatId: string) => {
    setGuestAuthNotice(null);
    const current = selectedSeatsRef.current;
    if (current.includes(seatId)) {
      setSeatLimitNotice(null);
      setSelectedSeats(current.filter((id) => id !== seatId));
      return;
    }
    if (current.length >= 5) {
      setSeatLimitNotice('Bạn chỉ có thể chọn tối đa 5 ghế cho mỗi lượt đặt.');
      return;
    }
    setSeatLimitNotice(null);
    setSelectedSeats([...current, seatId]);
  }, []);

  const handleQuickApplyRecommendation = useCallback(() => {
    if (!seatRecommendation || !activePreference) return;
    const picked = pickQuickRecommendedSeatIds(
      seatRecommendation.seatIds,
      activePreference,
      queryContext.targetPassengers
    );
    if (picked.length === 0) return;
    setSeatLimitNotice(null);
    setGuestAuthNotice(null);
    setSelectedSeats(picked);
  }, [activePreference, queryContext.targetPassengers, seatRecommendation]);

  const handleClearSeats = useCallback(() => {
    setSelectedSeats([]);
    setSeatLimitNotice(null);
    setGuestAuthNotice(null);
  }, []);

  const handleContinue = async () => {
    if (selectedSeats.length === 0 || isHolding || isRedirectingToLogin || isAuthLoading) {
      return;
    }

    const seatLabels = selectedSeatItems.map((item) => item.seatNumber);

    // Deferred auth: guests browse & pick freely, only sign in when locking seats for 15 minutes
    if (!isAuthenticated || !user) {
      dispatch(setSeats(seatLabels));
      dispatch(setTotalPrice(totalPrice));

      if (currentRoute) {
        saveBookingContext({
          currentRoute,
          selectedSeats: seatLabels,
          passengerCount: seatLabels.length,
          totalPrice,
          step: 'seat-selection',
          pickupPointId,
          dropoffPointId,
        });
      }

      saveGuestSeatDraft({
        routeId,
        departureDate,
        selectedSeats: seatLabels,
        totalPrice,
      });

      const queryStr = searchParams?.toString();
      const currentUrl = `/booking/${routeId}${queryStr ? `?${queryStr}` : ''}`;

      setGuestAuthNotice('Đăng nhập để giữ ghế 15 phút và tiếp tục điền thông tin');
      setIsRedirectingToLogin(true);

      redirectTimerRef.current = window.setTimeout(() => {
        router.push(`/login?redirect=${encodeURIComponent(currentUrl)}`);
      }, 450);
      return;
    }

    try {
      await hold({
        routeId,
        departureDate,
        seats: seatLabels,
        ttlSeconds: 900,
      });
    } catch {
      // Error handled in onHoldError callback
    }
  };

  const handleBack = () => {
    router.push(`/routes/${routeId}`);
  };

  const handleRefreshSeats = async () => {
    setShowConflictModal(false);
    await loadSeatMap(true);
  };

  const handleExpiredReturn = async () => {
    setShowExpiredModal(false);
    clearHold();
    dispatch(clearHoldInfo());
    router.push('/search');
  };

  if (isHydratingRoute || loading) {
    return (
      <BookingLoading
        label={
          isHydratingRoute ? 'Đang tải thông tin chuyến xe...' : 'Đang tải sơ đồ ghế...'
        }
      />
    );
  }

  if (!currentRoute) {
    return (
      <div className="booking-state-page">
        <div className="booking-state-card">
          <h1 className="booking-state-title">Không tải được chuyến xe</h1>
          <p className="booking-state-text">
            {error || 'Không tìm thấy thông tin chuyến xe.'}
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

  const baseSubtotal = basePrice * selectedSeats.length;
  const netAdjustment = totalPrice - baseSubtotal;
  const hasSeatData = Boolean(seatAvailability?.seats?.length || seats.length);
  const targetPassengers = queryContext.targetPassengers;
  const progressComplete =
    targetPassengers !== null && selectedSeats.length >= targetPassengers;
  const ctaBusy = isHolding || isRedirectingToLogin;
  const ctaDisabled = selectedSeats.length === 0 || ctaBusy || isAuthLoading;

  return (
    <div className="booking-container pb-24 lg:pb-0">
      <FadeIn>
        <button type="button" onClick={handleBack} className="booking-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Quay lại chi tiết chuyến xe
        </button>

        <h1 className="sr-only">
          Chọn ghế cho tuyến {currentRoute.from} đến {currentRoute.to}
        </h1>

        {(targetPassengers !== null ||
          queryContext.isRoundTrip ||
          restoredSeatsNotice) && (
          <div className="sm3d-context-strip" aria-label="Thông tin hành trình đang chọn">
            {targetPassengers !== null ? (
              <span
                className={`sm3d-context-pill sm3d-context-pill--progress${
                  progressComplete ? ' is-complete' : ''
                }`}
                data-testid="passenger-seat-progress"
              >
                <Users size={14} aria-hidden="true" />
                <span>
                  {selectedSeats.length <= targetPassengers
                    ? `Đã chọn ${selectedSeats.length}/${targetPassengers} ghế theo tìm kiếm`
                    : `Đã chọn ${selectedSeats.length} ghế (tìm kiếm ${targetPassengers} khách · tối đa 5)`}
                </span>
              </span>
            ) : null}

            {queryContext.isRoundTrip ? (
              <span
                className="sm3d-context-pill sm3d-context-pill--roundtrip"
                data-testid="roundtrip-badge"
              >
                <ArrowLeftRight size={14} aria-hidden="true" />
                <span>
                  Chuyến khứ hồi
                  {queryContext.returnDateDisplay
                    ? ` · Ngày về ${queryContext.returnDateDisplay}`
                    : ''}
                </span>
              </span>
            ) : null}

            {restoredSeatsNotice ? (
              <span className="sm3d-context-pill sm3d-context-pill--restored">
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>{restoredSeatsNotice}</span>
              </span>
            ) : null}
          </div>
        )}

        {error && (
          <div className="booking-inline-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <div className="flex-1">
              <strong>Thông báo</strong>
              <p>{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadSeatMap(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-current/25 bg-card px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:bg-accent"
            >
              <RefreshCw size={13} aria-hidden="true" />
              Thử lại
            </button>
          </div>
        )}

        <div className="booking-layout">
          <div>
            <div className="booking-bus-panel">
              {hasSeatData ? (
                <>
                  <SeatMapViewToggle
                    mode={viewMode}
                    onChange={setViewMode}
                    title={seatAvailability?.busTemplate?.name || busTypeLabel}
                    subtitle={
                      isSleeper
                        ? 'Chuyển đổi giữa sơ đồ phẳng 2D và mô hình Cabin 3D 2 tầng có thể xoay & tách tầng'
                        : 'Chuyển đổi giữa sơ đồ phẳng 2D và mô hình Cabin 3D tương tác trực quan'
                    }
                  />

                  {seatAvailability?.seats?.length ? (
                    <SmartSeatRecommenderBar
                      activePreference={activePreference}
                      onSelectPreference={setActivePreference}
                      recommendation={seatRecommendation}
                      selectedSeats={selectedSeats}
                      onToggleSeat={handleSeatSelect}
                      onQuickApply={handleQuickApplyRecommendation}
                    />
                  ) : null}

                  {seatAvailability?.busTemplate ? (
                    viewMode === '3d' ? (
                      <SeatMap3D
                        busTemplate={seatAvailability.busTemplate}
                        seats={seatAvailability.seats}
                        selectedSeats={selectedSeats}
                        recommendedSeatIds={recommendedSeatIds}
                        onSeatSelect={handleSeatSelect}
                        onSwitchTo2D={() => setViewMode('2d')}
                      />
                    ) : (
                      <BusSeatLayout
                        busTemplate={seatAvailability.busTemplate}
                        seats={seatAvailability.seats}
                        selectedSeats={selectedSeats}
                        recommendedSeatIds={recommendedSeatIds}
                        onSeatSelect={handleSeatSelect}
                      />
                    )
                  ) : (
                    <div className={viewMode === '3d' ? 'w-full' : 'booking-bus'}>
                      <div className="booking-bus-head">
                        <h2 className="booking-bus-name">{busTypeLabel}</h2>
                        <p className="booking-bus-meta">
                          Giá từ {basePrice.toLocaleString('vi-VN')}đ
                        </p>
                      </div>
                      <SeatMap
                        busType={busTypeDisplay === 'LIMOUSINE' ? 'Limousine' : 'Standard'}
                        seats={seats}
                        selectedSeats={selectedSeats}
                        recommendedSeatIds={recommendedSeatIds}
                        onSeatSelect={handleSeatSelect}
                        basePrice={basePrice}
                        viewMode={viewMode}
                        onViewModeChange={setViewMode}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                  <p className="text-sm text-muted-foreground">
                    Không thể hiển thị sơ đồ ghế lúc này.
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadSeatMap(true)}
                    className="booking-secondary-action"
                  >
                    <RefreshCw size={15} className="mr-2" aria-hidden="true" />
                    Tải lại sơ đồ ghế
                  </button>
                </div>
              )}

              <ul className="booking-legend" aria-label="Chú thích trạng thái ghế">
                <li>
                  <span className="booking-legend-swatch" aria-hidden="true" />
                  Còn trống
                </li>
                <li>
                  <span className="booking-legend-swatch is-booked" aria-hidden="true" />
                  Đã đặt
                </li>
                <li>
                  <span className="booking-legend-swatch is-held" aria-hidden="true" />
                  Đang giữ
                </li>
                <li>
                  <span className="booking-legend-swatch is-selected" aria-hidden="true" />
                  Đang chọn
                </li>
                {recommendedSeatIds.length > 0 ? (
                  <li>
                    <span className="sm3d-legend-swatch-rec" aria-hidden="true">
                      ★
                    </span>
                    Gợi ý cho bạn
                  </li>
                ) : null}
                {!isSleeper ? (
                  <li>
                    <span className="booking-legend-swatch is-vip" aria-hidden="true" />
                    Ghế VIP
                  </li>
                ) : null}
              </ul>

              {!isSleeper ? (
                <p className="booking-vip-note">
                  <strong>Ghế VIP</strong>
                  <span>
                    Phụ phí {vipSurcharge.toLocaleString('vi-VN')}đ mỗi ghế so với giá cơ bản.
                  </span>
                </p>
              ) : null}
            </div>
          </div>

          <section className="booking-summary" aria-labelledby="booking-summary-title">
            <div className="booking-panel-head">
              <h2 id="booking-summary-title" className="booking-summary-title">
                Chi tiết vé
              </h2>
              <p className="booking-panel-note">
                {targetPassengers !== null
                  ? `${selectedSeats.length}/${targetPassengers} (tối đa 5 ghế)`
                  : `${selectedSeats.length}/5 ghế`}
              </p>
            </div>

            {currentRoute.operatorName ? (
              <div className="booking-summary-block">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {currentRoute.operatorName}
                  </span>
                  <OperatorRatingChip
                    rating={currentRoute.operatorRating}
                    reviewCount={currentRoute.operatorReviewCount}
                  />
                </div>
              </div>
            ) : null}

            {expiresAt && !isExpired ? (
              <div className="booking-summary-block">
                <CountdownTimer
                  expiresAt={expiresAt}
                  onExpire={() => {
                    setShowExpiredModal(true);
                  }}
                />
              </div>
            ) : null}

            <div className="booking-summary-block">
              <div className="booking-summary-row">
                <span>{isSleeper ? 'Giường / cabin đã chọn' : 'Ghế đã chọn'}</span>
                {selectedSeats.length === 0 ? (
                  <strong>Chưa chọn</strong>
                ) : selectedSeats.length > 1 ? (
                  <button
                    type="button"
                    onClick={handleClearSeats}
                    className="text-xs font-bold text-primary-deep underline underline-offset-2 hover:text-primary"
                  >
                    Bỏ chọn tất cả
                  </button>
                ) : null}
              </div>
              {selectedSeatItems.length > 0 ? (
                <div className="booking-summary-seats">
                  {selectedSeatItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSeatSelect(item.id)}
                      aria-label={`Bỏ chọn ${item.label}`}
                      className="booking-seat-chip inline-flex items-center gap-1 border border-border/60 transition-colors hover:border-primary hover:bg-accent"
                    >
                      <span>{item.label}</span>
                      <X size={12} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : null}
              <p className="booking-summary-note">
                {targetPassengers !== null
                  ? `Tìm kiếm ${targetPassengers} hành khách · Có thể chọn linh hoạt 1–5 ghế.`
                  : 'Tối đa 5 ghế cho mỗi lượt đặt.'}
              </p>
              {seatLimitNotice ? (
                <p className="booking-field-error" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  {seatLimitNotice}
                </p>
              ) : null}

              {seatAvailability?.summary ? (
                <div className="booking-summary-row">
                  <span>Còn trống</span>
                  <strong>
                    {seatAvailability.summary.availableSeats}{' '}
                    {isSleeper ? 'giường' : 'ghế'}
                  </strong>
                </div>
              ) : null}
            </div>

            <div className="booking-summary-block">
              <div className="booking-summary-row">
                <span>
                  Giá vé cơ bản
                  {selectedSeats.length > 0 ? ` (${selectedSeats.length} ghế)` : ''}
                </span>
                <span>
                  {(selectedSeats.length > 0 ? baseSubtotal : basePrice).toLocaleString(
                    'vi-VN'
                  )}
                  đ
                </span>
              </div>
              {selectedSeats.length > 0 && netAdjustment !== 0 ? (
                <div className="booking-summary-row">
                  <span>Phụ phí / giảm giá</span>
                  <span>
                    {netAdjustment > 0 ? '+' : ''}
                    {netAdjustment.toLocaleString('vi-VN')}đ
                  </span>
                </div>
              ) : null}
            </div>

            <div className="booking-summary-total">
              <div>
                <p className="booking-summary-total-label">Tổng cộng</p>
                <p className="booking-summary-amount">
                  {totalPrice.toLocaleString('vi-VN')}đ
                </p>
                <p className="booking-summary-note">Đã bao gồm thuế và phí.</p>
              </div>
            </div>

            <div className="booking-summary-block">
              {guestAuthNotice ? (
                <div
                  className="sm3d-guest-notice sm3d-guest-notice--redirect mb-3"
                  role="status"
                  aria-live="polite"
                  data-testid="guest-auth-redirect-notice"
                >
                  <LogIn size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{guestAuthNotice}</span>
                </div>
              ) : !isAuthLoading && !isAuthenticated ? (
                <div className="sm3d-guest-notice mb-3" data-testid="guest-browse-hint">
                  <LogIn size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    Xem &amp; chọn ghế tự do không cần tài khoản. Chỉ đăng nhập khi bấm tiếp tục để giữ ghế 15 phút.
                  </span>
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleContinue}
                disabled={ctaDisabled}
                aria-busy={ctaBusy}
                className="booking-action"
              >
                {ctaBusy ? (
                  <span className="inline-flex items-center justify-center gap-2">
                    <Loader2
                      size={16}
                      className="animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                    {isRedirectingToLogin
                      ? 'Đang chuyển tới đăng nhập…'
                      : 'Đang giữ chỗ…'}
                  </span>
                ) : (
                  'Tiếp tục đặt vé'
                )}
              </button>
              <p className="booking-action-note">
                {!isAuthLoading && !isAuthenticated
                  ? 'Ghế bạn chọn sẽ được tự động giữ lại sau khi đăng nhập.'
                  : 'Ghế được giữ trong 15 phút sau khi bạn tiếp tục.'}
              </p>
            </div>
          </section>
        </div>
      </FadeIn>

      {/* Sticky Mobile CTA Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card px-4 py-3 shadow-hn-md lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-muted-foreground">
              {selectedSeatItems.length > 0
                ? `${selectedSeatItems.length}${
                    targetPassengers !== null ? `/${targetPassengers}` : ''
                  } ghế: ${selectedSeatItems.map((item) => item.label).join(', ')}`
                : targetPassengers !== null
                  ? `Chưa chọn (tìm ${targetPassengers} ghế)`
                  : 'Chưa chọn ghế'}
            </p>
            <p className="font-mono text-lg font-semibold text-foreground">
              {totalPrice.toLocaleString('vi-VN')}đ
            </p>
          </div>
          <button
            type="button"
            onClick={handleContinue}
            disabled={ctaDisabled}
            aria-busy={ctaBusy}
            className="inline-flex h-[44px] shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {ctaBusy ? (
              <>
                <Loader2
                  size={16}
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span>{isRedirectingToLogin ? 'Đăng nhập…' : 'Đang giữ chỗ…'}</span>
              </>
            ) : (
              <span>Tiếp tục</span>
            )}
          </button>
        </div>
      </div>

      <SeatConflictModal
        isOpen={showConflictModal}
        conflictedSeats={conflictedSeats}
        onRefreshSeats={handleRefreshSeats}
        onClose={() => setShowConflictModal(false)}
      />

      <SeatHoldExpiredModal
        isOpen={showExpiredModal}
        onReturnToSeatSelection={handleExpiredReturn}
      />
    </div>
  );
}

function BookingLoading({ label }: { label: string }) {
  return (
    <div className="booking-loading" role="status" aria-live="polite">
      <div className="booking-skeleton-grid" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, index) => (
          <span key={index} className="booking-skeleton-seat" />
        ))}
      </div>
      <span>{label}</span>
    </div>
  );
}

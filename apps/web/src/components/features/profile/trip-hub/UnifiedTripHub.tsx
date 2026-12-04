'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { cancelBooking } from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';
import { useReviewEligibility } from '@/lib/hooks/useReviews';
import { useOfflineTickets } from '@/lib/hooks/useOfflineTickets';
import { useToast } from '@/components/error/ToastProvider';
import { ReviewModal } from '@/components/features/reviews';
import { OfflineTicketsModal } from '@/components/pwa';
import {
  AlertCircle,
  CalendarCheck2,
  Clock,
  Download,
  QrCode,
  RefreshCw,
  Search,
  Ticket,
  WifiOff,
  X,
} from 'lucide-react';
import {
  classifyTripTab,
  formatTripDate,
  formatTripTime,
  matchesTripSearch,
  normalizeTripBooking,
  tripBookingToOfflineTickets,
  type TripBookingRecord,
  type TripHubTabId,
} from './tripHubUtils';
import { TripBookingCard } from './TripBookingCard';

export interface UnifiedTripHubProps {
  rawBookings: unknown[];
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void | Promise<unknown>;
  initialTab?: TripHubTabId;
}

const TABS: Array<{ id: TripHubTabId; label: string }> = [
  { id: 'upcoming', label: 'Sắp đi' },
  { id: 'pending', label: 'Chờ thanh toán' },
  { id: 'completed', label: 'Đã đi' },
  { id: 'cancelled', label: 'Đã hủy' },
  { id: 'offline', label: 'Vé Offline' },
];

export function UnifiedTripHub({
  rawBookings,
  isLoading = false,
  isError = false,
  error,
  onRetry,
  initialTab = 'upcoming',
}: UnifiedTripHubProps) {
  const { showSuccess, showError } = useToast();
  const {
    tickets: offlineTickets,
    isLoading: isOfflineLoading,
    isOnline,
    saveTicketsOffline,
  } = useOfflineTickets();
  const autoCachedIdsRef = useRef<Set<string>>(new Set());

  const [activeTab, setActiveTab] = useState<TripHubTabId>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [reviewTarget, setReviewTarget] = useState<TripBookingRecord | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrModalTicketId, setQrModalTicketId] = useState<string | null>(null);
  const [isSyncingOffline, setIsSyncingOffline] = useState(false);

  const bookings = useMemo(
    () => (Array.isArray(rawBookings) ? rawBookings.map(normalizeTripBooking) : []),
    [rawBookings]
  );

  const bookingIds = useMemo(
    () => bookings.map((b) => b.id).filter(Boolean),
    [bookings]
  );

  const { data: eligibilityMap } = useReviewEligibility(
    bookingIds,
    !isLoading && bookingIds.length > 0
  );

  const offlineBookingIds = useMemo(
    () => new Set(offlineTickets.map((t) => t.bookingId)),
    [offlineTickets]
  );

  const categorized = useMemo(() => {
    const groups: Record<Exclude<TripHubTabId, 'offline'>, TripBookingRecord[]> = {
      upcoming: [],
      pending: [],
      completed: [],
      cancelled: [],
    };

    for (const booking of bookings) {
      const bucket = classifyTripTab(booking);
      groups[bucket].push(booking);
    }

    return groups;
  }, [bookings]);

  // Auto-cache upcoming CONFIRMED bookings into IndexedDB once storage is ready
  useEffect(() => {
    if (isLoading || isOfflineLoading || categorized.upcoming.length === 0) return;
    const uncachedUpcoming = categorized.upcoming.filter(
      (b) =>
        b.status === 'CONFIRMED' &&
        b.id &&
        !offlineBookingIds.has(b.id) &&
        !autoCachedIdsRef.current.has(b.id)
    );
    if (uncachedUpcoming.length === 0) return;

    uncachedUpcoming.forEach((b) => autoCachedIdsRef.current.add(b.id));
    const toSave = uncachedUpcoming.flatMap(tripBookingToOfflineTickets);
    if (toSave.length > 0) {
      saveTicketsOffline(toSave).catch(() => {
        // Ignore gracefully if IndexedDB is unavailable in browser context
      });
    }
  }, [categorized.upcoming, isLoading, isOfflineLoading, offlineBookingIds, saveTicketsOffline]);

  const filteredBookings = useMemo(() => {
    if (activeTab === 'offline') return [];
    return categorized[activeTab].filter((booking) => matchesTripSearch(booking, searchQuery));
  }, [activeTab, categorized, searchQuery]);

  const filteredOfflineTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return offlineTickets;
    return offlineTickets.filter((ticket) => {
      const haystack = [
        ticket.bookingCode,
        ticket.bookingId,
        ticket.route.from,
        ticket.route.to,
        ticket.operator.name,
        ticket.passenger.fullName,
        ticket.passenger.seatNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [offlineTickets, searchQuery]);

  const tabCounts: Record<TripHubTabId, number> = {
    upcoming: categorized.upcoming.length,
    pending: categorized.pending.length,
    completed: categorized.completed.length,
    cancelled: categorized.cancelled.length,
    offline: offlineTickets.length,
  };

  const handleCancelBooking = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      await cancelBooking(bookingId, {
        reason: 'Khách hàng yêu cầu hủy vé',
      });
      showSuccess('Đã hủy vé thành công.');
      if (onRetry) {
        await onRetry();
      }
    } catch (err) {
      showError('Không thể hủy vé', getErrorMessage(err) || 'Vui lòng thử lại.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleSaveBookingOffline = async (booking: TripBookingRecord) => {
    try {
      const tickets = tripBookingToOfflineTickets(booking);
      await saveTicketsOffline(tickets);
      showSuccess(`Đã lưu ${tickets.length} vé (${booking.bookingCode}) để xem ngoại tuyến.`);
    } catch {
      showError('Không thể lưu Offline', 'Trình duyệt hiện không hỗ trợ bộ nhớ ngoại tuyến.');
    }
  };

  const handleSyncAllUpcomingOffline = async () => {
    const confirmedList = bookings.filter((b) => b.status === 'CONFIRMED');
    if (confirmedList.length === 0) {
      showError('Chưa có vé xác nhận', 'Bạn chưa có vé đã xác nhận nào để lưu xuống thiết bị.');
      return;
    }
    setIsSyncingOffline(true);
    try {
      const allTickets = confirmedList.flatMap(tripBookingToOfflineTickets);
      await saveTicketsOffline(allTickets);
      showSuccess(`Đã đồng bộ ${allTickets.length} thẻ vé QR vào kho Offline trên thiết bị.`);
    } catch {
      showError('Đồng bộ thất bại', 'Không thể lưu dữ liệu vào bộ nhớ ngoại tuyến.');
    } finally {
      setIsSyncingOffline(false);
    }
  };

  const handleOpenOfflineByBookingId = (bookingId: string) => {
    const firstMatch = offlineTickets.find((t) => t.bookingId === bookingId);
    setQrModalTicketId(firstMatch?.id ?? null);
    setQrModalOpen(true);
  };

  const handleOpenOfflineByTicketId = (ticketId: string) => {
    setQrModalTicketId(ticketId);
    setQrModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Offline alert ribbon when browsing while offline */}
      {!isOnline && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Bạn đang ngoại tuyến. Chuyển sang tab Vé Offline để xuất trình mã QR lên xe.</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('offline');
              if (offlineTickets.length > 0) {
                setQrModalTicketId(offlineTickets[0]?.id ?? null);
                setQrModalOpen(true);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-bold text-background"
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mở vé QR Offline ({offlineTickets.length})</span>
          </button>
        </div>
      )}

      {/* Search Bar & Tabs */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Phân loại đơn vé"
          className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 shadow-hn-sm [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count = tabCounts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-2xs'
                    : 'text-foreground hover:bg-muted'
                }`}
              >
                {tab.id === 'offline' && <QrCode className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{tab.label}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-card text-accent-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Booking code / route search */}
        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm mã vé (VXV...), tuyến, nhà xe..."
            aria-label="Tìm kiếm mã đặt vé, tuyến đường hoặc nhà xe"
            className="h-10 w-full rounded-xl border border-input bg-field pr-9 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa từ khóa tìm kiếm vé"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'offline' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
            <div className="text-xs text-muted-foreground">
              <strong className="text-foreground">Kho vé QR ngoại tuyến:</strong> Vé đã lưu trên thiết bị có thể mở và quét mã tại bến xe ngay cả khi mất sóng 4G/Wi-Fi.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {offlineTickets.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQrModalTicketId(offlineTickets[0]?.id ?? null);
                    setQrModalOpen(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-deep"
                >
                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mở thẻ QR toàn màn hình</span>
                </button>
              )}
              {isOnline && bookings.some((b) => b.status === 'CONFIRMED') && (
                <button
                  type="button"
                  disabled={isSyncingOffline}
                  onClick={() => void handleSyncAllUpcomingOffline()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isSyncingOffline ? 'Đang lưu...' : 'Đồng bộ vé đã xác nhận'}</span>
                </button>
              )}
            </div>
          </div>

          {filteredOfflineTickets.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-card px-6 py-14 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <QrCode className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg text-foreground">
                {searchQuery ? 'Không tìm thấy vé Offline phù hợp' : 'Chưa có vé nào được lưu Offline'}
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
                {searchQuery
                  ? 'Thử xóa từ khóa tìm kiếm hoặc kiểm tra lại mã vé.'
                  : 'Các vé đã xác nhận sẽ tự động được lưu xuống thiết bị này, hoặc bạn có thể bấm nút "Lưu Offline" trên từng thẻ vé.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredOfflineTickets.map((ticket) => (
                <article
                  key={ticket.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-primary/45"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                          <CalendarCheck2 className="h-3 w-3" aria-hidden="true" />
                          Sẵn sàng ngoại tuyến
                        </span>
                        <h4 className="mt-1.5 font-display text-base text-foreground">
                          {ticket.route.from} → {ticket.route.to}
                        </h4>
                      </div>
                      <span className="rounded-md bg-muted px-2 py-1 font-mono text-xs font-bold text-foreground">
                        {ticket.bookingCode}
                      </span>
                    </div>

                    <div className="mt-2.5 space-y-1 text-xs text-muted-foreground">
                      <p className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span>
                          {formatTripDate(ticket.route.departureTime)}
                          {formatTripTime(ticket.route.departureTime)
                            ? ` · ${formatTripTime(ticket.route.departureTime)}`
                            : ''}
                        </span>
                      </p>
                      <p>
                        Hành khách: <strong className="text-foreground">{ticket.passenger.fullName}</strong>
                        {ticket.passenger.seatNumber ? (
                          <>
                            {' '}· Ghế <strong className="font-mono text-foreground">{ticket.passenger.seatNumber}</strong>
                          </>
                        ) : null}
                      </p>
                      <p>
                        Nhà xe: <strong className="text-foreground">{ticket.operator.name}</strong>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenOfflineByTicketId(ticket.id)}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-deep"
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                    <span>Mở thẻ QR Offline (Độ tương phản cao)</span>
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : isLoading ? (
        <div className="grid gap-4">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-40 animate-pulse rounded-lg bg-muted motion-reduce:animate-none"
            />
          ))}
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-lg border border-error/25 bg-card px-6 py-12 text-center shadow-hn-sm"
        >
          <AlertCircle className="mx-auto mb-3 h-8 w-8 text-error-ink" aria-hidden="true" />
          <h3 className="font-display text-xl text-foreground">Không thể tải danh sách vé</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {getErrorMessage(error)}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {onRetry && (
              <button
                type="button"
                onClick={() => void onRetry()}
                className="inline-flex h-[42px] items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Thử tải lại
              </button>
            )}
            {offlineTickets.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('offline')}
                className="inline-flex h-[42px] items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <QrCode className="h-4 w-4 text-primary" aria-hidden="true" />
                Xem {offlineTickets.length} vé Offline
              </button>
            )}
          </div>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card px-6 py-14 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Ticket className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="font-display text-xl text-foreground">
            {searchQuery
              ? 'Không tìm thấy đơn vé phù hợp'
              : activeTab === 'upcoming'
                ? 'Bạn chưa có chuyến đi sắp tới'
                : activeTab === 'pending'
                  ? 'Không có đơn vé chờ thanh toán'
                  : activeTab === 'completed'
                    ? 'Chưa có chuyến đi đã hoàn thành'
                    : 'Chưa có đơn vé đã hủy'}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {searchQuery
              ? 'Thử xóa từ khóa tìm kiếm hoặc chuyển sang tab trạng thái khác.'
              : 'Đặt vé trực tuyến dễ dàng và theo dõi toàn bộ hành trình của bạn ngay tại đây.'}
          </p>
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-5 inline-flex h-[40px] items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Xóa tìm kiếm
            </button>
          ) : (
            <Link
              href="/search"
              className="mt-5 inline-flex h-[42px] items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-deep"
            >
              Tìm chuyến xe ngay
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-hn-sm">
          {filteredBookings.map((booking) => (
            <TripBookingCard
              key={booking.id || booking.bookingCode}
              booking={booking}
              onCancel={handleCancelBooking}
              isCancelling={cancellingId === booking.id}
              eligibility={eligibilityMap?.[booking.id]}
              onReview={() => setReviewTarget(booking)}
              isSavedOffline={offlineBookingIds.has(booking.id)}
              onSaveOffline={handleSaveBookingOffline}
              onOpenOfflineQr={handleOpenOfflineByBookingId}
            />
          ))}
        </div>
      )}

      <ReviewModal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        bookingId={reviewTarget?.id ?? ''}
        bookingCode={reviewTarget?.bookingCode}
        routeLabel={
          reviewTarget
            ? `${reviewTarget.route.from} → ${reviewTarget.route.to}`
            : undefined
        }
        operatorName={reviewTarget?.operator.name}
        onSubmitted={() => {
          showSuccess('Cảm ơn bạn đã đánh giá nhà xe!');
        }}
      />

      <OfflineTicketsModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        tickets={offlineTickets}
        initialTicketId={qrModalTicketId}
        isOffline={!isOnline}
      />
    </div>
  );
}

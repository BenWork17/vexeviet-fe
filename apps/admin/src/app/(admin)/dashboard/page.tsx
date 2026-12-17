'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Bus,
  CheckCircle2,
  Landmark,
  RefreshCw,
  Ticket,
} from 'lucide-react';
import { Button, Card, ErrorState } from '@/components/ui';
import { KpiStrip, type KpiCell } from '@/components/kpi-strip';
import { ChartToggle, computeTrendDeltaPercent } from '@/components/charts';
import {
  HorizonBookingsCheckTable,
  HorizonDailyTrafficCard,
  HorizonMiniCalendarCard,
  HorizonOpsChecklistCard,
  HorizonPaymentPieCard,
  HorizonRevenueCard,
  HorizonRoutesComplexTable,
  HorizonWeeklyBarCard,
  type HorizonDaysOption,
  type HorizonRouteMetric,
} from '@/components/dashboard';
import { BookingDetailDrawer } from '@/components/drawers/booking-detail-drawer';
import { useAdminSession } from '@/components/session';
import { useApi } from '@/lib/api';
import {
  aggregateBookingsAnalytics,
  mapBookingStatusSummary,
  mapPaymentStatusSummary,
  mapProviderSummary,
} from '@/lib/analytics';
import { formatVnd } from '@/lib/format';
import type {
  AdminBooking,
  AdminDashboardStats,
  AdminPaymentSummary,
  AdminRoute,
  ItemResponse,
  ListResponse,
} from '@/lib/types';

const DAY_OPTIONS: Array<{ id: HorizonDaysOption; label: string }> = [
  { id: '7', label: '7 ngày' },
  { id: '14', label: '14 ngày' },
  { id: '30', label: '30 ngày' },
];

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Đang tải dữ liệu tổng quan">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="flex min-h-[97px] items-center gap-3 rounded-[20px] border border-border/50 bg-sheet px-4 py-4 shadow-[var(--shadow-card)]"
          >
            <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-raised motion-reduce:animate-none" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3 w-20 animate-pulse rounded bg-raised motion-reduce:animate-none" />
              <div className="h-6 w-24 animate-pulse rounded bg-raised motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-[340px] animate-pulse rounded-[20px] border border-border/50 bg-sheet shadow-[var(--shadow-card)] motion-reduce:animate-none" />
        <div className="h-[340px] animate-pulse rounded-[20px] border border-border/50 bg-sheet shadow-[var(--shadow-card)] motion-reduce:animate-none" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="h-[320px] animate-pulse rounded-[20px] border border-border/50 bg-sheet shadow-[var(--shadow-card)] motion-reduce:animate-none lg:col-span-6" />
        <div className="h-[320px] animate-pulse rounded-[20px] border border-border/50 bg-sheet shadow-[var(--shadow-card)] motion-reduce:animate-none lg:col-span-3" />
        <div className="h-[320px] animate-pulse rounded-[20px] border border-border/50 bg-sheet shadow-[var(--shadow-card)] motion-reduce:animate-none lg:col-span-3" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { session, ready } = useAdminSession();
  const [days, setDays] = useState<HorizonDaysOption>('7');
  const [routeMetric, setRouteMetric] = useState<HorizonRouteMetric>('revenue');
  const [selectedBooking, setSelectedBooking] = useState<AdminBooking | null>(null);

  const isOperator = session?.role === 'OPERATOR';
  const enabled = ready && Boolean(session);

  const dashboardQuery = useMemo(() => ({ days: Number(days) }), [days]);
  const bookingsQuery = useMemo(() => ({ limit: 100, page: 1, sort: '-createdAt' }), []);
  const routesQuery = useMemo(() => ({ limit: 100, page: 1 }), []);

  const dashboardApi = useApi<ItemResponse<AdminDashboardStats>>(
    enabled ? '/bookings/admin/dashboard' : null,
    dashboardQuery
  );
  const paymentSummaryApi = useApi<ItemResponse<AdminPaymentSummary>>(
    enabled ? '/payments/admin/summary' : null,
    dashboardQuery
  );
  const recentBookingsApi = useApi<ListResponse<AdminBooking>>(
    enabled ? '/bookings/admin/all' : null,
    bookingsQuery
  );
  const routesApi = useApi<ListResponse<AdminRoute>>(
    enabled ? (isOperator ? '/routes/my/routes' : '/routes/admin/all') : null,
    routesQuery
  );

  const stats = dashboardApi.data?.data;
  const paymentSummary = paymentSummaryApi.data?.data;
  const recentBookings = useMemo(
    () => recentBookingsApi.data?.data ?? [],
    [recentBookingsApi.data]
  );
  const routes = useMemo(() => routesApi.data?.data ?? [], [routesApi.data]);

  const bookingStatusSlices = useMemo(
    () => (stats ? mapBookingStatusSummary(stats.bookingStatusSummary) : []),
    [stats]
  );

  const paymentStatusSlices = useMemo(
    () => (paymentSummary ? mapPaymentStatusSummary(paymentSummary.countByStatus) : []),
    [paymentSummary]
  );

  const providerSlices = useMemo(
    () => (paymentSummary ? mapProviderSummary(paymentSummary.providerTrend) : []),
    [paymentSummary]
  );

  const bookingsAnalytics = useMemo(
    () => aggregateBookingsAnalytics(recentBookings),
    [recentBookings]
  );

  const totalPeriodBookings = useMemo(() => {
    if (!stats) return 0;
    return stats.bookingStatusSummary.reduce((sum, item) => sum + item.value, 0);
  }, [stats]);

  const pendingBookingsCount = useMemo(() => {
    if (stats) {
      const fromSummary = stats.bookingStatusSummary.find(
        (item) => item.label.toUpperCase() === 'PENDING'
      );
      if (fromSummary) return fromSummary.value;
    }
    return recentBookings.filter((b) => b.status === 'PENDING').length;
  }, [stats, recentBookings]);

  const revenueDelta = useMemo(() => {
    if (!stats || stats.revenueTrend.length < 2) return null;
    return computeTrendDeltaPercent(stats.revenueTrend.map((p) => p.value));
  }, [stats]);

  const bookingDelta = useMemo(() => {
    if (bookingsAnalytics.dailyBookingCount.length < 2) return null;
    return computeTrendDeltaPercent(bookingsAnalytics.dailyBookingCount.map((p) => p.value));
  }, [bookingsAnalytics.dailyBookingCount]);

  const handleRefreshAll = () => {
    dashboardApi.reload();
    paymentSummaryApi.reload();
    recentBookingsApi.reload();
    routesApi.reload();
  };

  const kpiCells = useMemo<KpiCell[]>(() => {
    if (!stats || !session) return [];

    const revenueDeltaStr =
      revenueDelta !== null ? `${revenueDelta >= 0 ? '+' : ''}${revenueDelta}%` : undefined;
    const bookingDeltaStr =
      bookingDelta !== null ? `${bookingDelta >= 0 ? '+' : ''}${bookingDelta}%` : undefined;

    return [
      {
        label: 'Doanh thu hoàn tất',
        value: formatVnd(stats.revenueCompleted),
        icon: <BarChart3 />,
        iconTone: 'orange',
        delta: revenueDeltaStr,
        deltaCaption: revenueDeltaStr ? `kỳ ${days} ngày` : undefined,
        deltaTone: revenueDelta !== null && revenueDelta < 0 ? 'negative' : 'positive',
        hint: revenueDeltaStr ? undefined : `Kỳ ${days} ngày gần nhất`,
      },
      {
        label: 'Booking hôm nay',
        value: stats.todayBookings.toLocaleString('vi-VN'),
        icon: <Ticket />,
        iconTone: 'orange',
        hint: 'Đơn phát sinh trong ngày',
        href: '/bookings',
      },
      {
        label: `Tổng đơn (${days} ngày)`,
        value: totalPeriodBookings.toLocaleString('vi-VN'),
        icon: <CheckCircle2 />,
        iconTone: 'emerald',
        delta: bookingDeltaStr,
        deltaCaption: bookingDeltaStr ? 'xu hướng đặt' : undefined,
        deltaTone: bookingDelta !== null && bookingDelta < 0 ? 'negative' : 'positive',
        hint: bookingDeltaStr ? undefined : `${pendingBookingsCount} đơn chờ xử lý`,
        href: '/bookings',
      },
      {
        label: 'Đã thu thanh toán',
        value: paymentSummary
          ? formatVnd(paymentSummary.totalCompleted)
          : paymentSummaryApi.loading
            ? '…'
            : '—',
        icon: <Landmark />,
        iconTone: 'sky',
        hint: paymentSummary
          ? `${paymentSummary.expiredCount.toLocaleString('vi-VN')} lệnh hết hạn`
          : `Tổng hợp ${days} ngày`,
        href: '/payments',
      },
      {
        label: 'Cần xử lý',
        value: stats.paymentsNeedingAction.toLocaleString('vi-VN'),
        tone: stats.paymentsNeedingAction > 0 ? 'negative' : 'ink',
        icon: <AlertCircle />,
        iconTone: 'gradient',
        hint:
          stats.paymentsNeedingAction > 0
            ? 'Cần kiểm tra & đối soát'
            : 'Mọi giao dịch ổn định',
        href: '/payments',
      },
      {
        label: 'Tuyến đang mở',
        value: stats.activeRoutes.toLocaleString('vi-VN'),
        icon: <Bus />,
        iconTone: 'amber',
        hint:
          session.role === 'ADMIN'
            ? `${stats.operatorCount.toLocaleString('vi-VN')} nhà xe đối tác`
            : 'Nhà xe của bạn',
        href: '/routes',
      },
    ];
  }, [
    stats,
    session,
    revenueDelta,
    bookingDelta,
    days,
    totalPeriodBookings,
    pendingBookingsCount,
    paymentSummary,
    paymentSummaryApi.loading,
  ]);

  const scopeBadge =
    session?.role === 'ADMIN' && stats
      ? `Toàn hệ thống · ${stats.operatorCount.toLocaleString('vi-VN')} nhà xe đối tác`
      : session?.role === 'OPERATOR'
        ? 'Phạm vi nhà xe của bạn'
        : `Dữ liệu vận hành ${days} ngày gần nhất`;

  const actionStrip = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-sheet px-3 py-1 text-[12px] font-semibold text-ink shadow-xs">
          <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
          {scopeBadge}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ChartToggle
          options={DAY_OPTIONS}
          value={days}
          onChange={setDays}
          ariaLabel="Khoảng thời gian thống kê tổng quan"
        />
        <Button
          tone="secondary"
          size="sm"
          onClick={handleRefreshAll}
          isLoading={dashboardApi.loading}
          aria-label="Làm mới dữ liệu tổng quan"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Làm mới
        </Button>
      </div>
    </div>
  );

  if (!ready || !session) {
    return (
      <div className="space-y-5">
        <DashboardSkeleton />
      </div>
    );
  }

  if (dashboardApi.error) {
    return (
      <div className="space-y-5">
        {actionStrip}
        <Card className="px-6 pb-6 pt-2">
          <ErrorState
            message={dashboardApi.error.message}
            code={dashboardApi.error.code}
            status={dashboardApi.status}
            details={dashboardApi.error.details}
            onRetry={handleRefreshAll}
          />
        </Card>
      </div>
    );
  }

  if (dashboardApi.loading) {
    return (
      <div className="space-y-5">
        {actionStrip}
        <DashboardSkeleton />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="space-y-5">
        {actionStrip}
        <Card className="px-6 pb-6 pt-2">
          <ErrorState
            message="Máy chủ trả về dữ liệu không đúng định dạng (thiếu phần data)."
            code="UNEXPECTED_RESPONSE"
            status={dashboardApi.status}
            details={[]}
            onRetry={handleRefreshAll}
          />
        </Card>
      </div>
    );
  }

  const routeWidgetLoading =
    routeMetric === 'occupancy' ? routesApi.loading : recentBookingsApi.loading;
  const routeWidgetError =
    routeMetric === 'occupancy' ? routesApi.error : recentBookingsApi.error;
  const routeWidgetStatus =
    routeMetric === 'occupancy' ? routesApi.status : recentBookingsApi.status;
  const routeWidgetRetry =
    routeMetric === 'occupancy' ? routesApi.reload : recentBookingsApi.reload;

  return (
    <div className="space-y-5">
      {/* Scope pill + Period switcher + Refresh */}
      {actionStrip}

      {/* Row 1: Horizon UI 6-card KPI Strip */}
      <KpiStrip
        cells={kpiCells}
        className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      />

      {/* Row 2: 50/50 Primary Analytics — Smooth Revenue/Booking Trend + Weekly Stacked Pill Bars */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <HorizonRevenueCard
          revenueCompleted={stats.revenueCompleted}
          paymentsNeedingAction={stats.paymentsNeedingAction}
          revenueTrend={stats.revenueTrend}
          dailyBookingTrend={bookingsAnalytics.dailyBookingCount}
          days={days}
          onDaysChange={setDays}
          loading={dashboardApi.loading}
        />

        <HorizonWeeklyBarCard
          revenueTrend={stats.revenueTrend}
          recentBookings={recentBookings}
          loading={recentBookingsApi.loading && stats.revenueTrend.length === 0}
          error={stats.revenueTrend.length === 0 ? recentBookingsApi.error : null}
          status={recentBookingsApi.status}
          onRetry={recentBookingsApi.reload}
        />
      </div>

      {/* Row 3: 6 + 3 + 3 — Recent Bookings Check Table + Daily Traffic Bars + Payment Pie Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <HorizonBookingsCheckTable
          bookings={recentBookings}
          onSelectBooking={setSelectedBooking}
          loading={recentBookingsApi.loading}
          error={recentBookingsApi.error}
          status={recentBookingsApi.status}
          onRetry={recentBookingsApi.reload}
          className="lg:col-span-6"
        />

        <HorizonDailyTrafficCard
          totalBookingsInSample={bookingsAnalytics.totalCount}
          dailyBookingTrend={bookingsAnalytics.dailyBookingCount}
          loading={recentBookingsApi.loading}
          error={recentBookingsApi.error}
          status={recentBookingsApi.status}
          onRetry={recentBookingsApi.reload}
          className="lg:col-span-3"
        />

        <HorizonPaymentPieCard
          providerSlices={providerSlices}
          bookingStatusSlices={bookingStatusSlices}
          paymentStatusSlices={paymentStatusSlices}
          loading={paymentSummaryApi.loading}
          error={paymentSummaryApi.error}
          status={paymentSummaryApi.status}
          onRetry={paymentSummaryApi.reload}
          className="lg:col-span-3"
        />
      </div>

      {/* Row 4: 6 + 3 + 3 — Top Routes Complex Table + Operational Checklist + Mini Booking Calendar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <HorizonRoutesComplexTable
          routes={routes}
          bookings={recentBookings}
          metric={routeMetric}
          onMetricChange={setRouteMetric}
          loading={routeWidgetLoading}
          error={routeWidgetError}
          status={routeWidgetStatus}
          onRetry={routeWidgetRetry}
          className="lg:col-span-6"
        />

        <HorizonOpsChecklistCard
          paymentsNeedingAction={stats.paymentsNeedingAction}
          pendingBookingsCount={pendingBookingsCount}
          activeRoutes={stats.activeRoutes}
          operatorCount={stats.operatorCount}
          role={session.role}
          className="lg:col-span-3"
        />

        <HorizonMiniCalendarCard
          bookings={recentBookings}
          className="lg:col-span-3"
        />
      </div>

      {/* Slide-over operational drawer when clicking any booking row in Check Table */}
      <BookingDetailDrawer
        booking={selectedBooking}
        role={session.role}
        onClose={() => setSelectedBooking(null)}
        onChanged={handleRefreshAll}
      />
    </div>
  );
}

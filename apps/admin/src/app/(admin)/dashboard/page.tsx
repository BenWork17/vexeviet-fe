'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { Button, Card, ErrorState, PageHeader } from '@/components/ui';
import { KpiStrip } from '@/components/kpi-strip';
import { ChartTabs, ComparisonTable } from '@/components/dashboard-tabs';
import {
  ChartCard,
  ChartToggle,
  DonutChart,
  HorizontalBarChart,
} from '@/components/charts';
import { useAdminSession } from '@/components/session';
import { useApi } from '@/lib/api';
import {
  aggregateBookingsAnalytics,
  aggregateRoutesAnalytics,
  mapBookingStatusSummary,
  mapProviderSummary,
} from '@/lib/analytics';
import type {
  AdminBooking,
  AdminDashboardStats,
  AdminPaymentSummary,
  AdminRoute,
  ItemResponse,
  ListResponse,
} from '@/lib/types';
import { formatVnd } from '@/lib/format';

type DaysOption = '7' | '14' | '30';

const DAY_OPTIONS: Array<{ id: DaysOption; label: string }> = [
  { id: '7', label: '7 ngày' },
  { id: '14', label: '14 ngày' },
  { id: '30', label: '30 ngày' },
];

type RouteMetric = 'revenue' | 'seats' | 'occupancy';

const ROUTE_METRICS: Array<{ id: RouteMetric; label: string }> = [
  { id: 'revenue', label: 'Doanh thu' },
  { id: 'seats', label: 'Ghế đặt' },
  { id: 'occupancy', label: 'Lấp đầy' },
];

export default function DashboardPage() {
  const { session, ready } = useAdminSession();
  const [days, setDays] = useState<DaysOption>('7');
  const [routeMetric, setRouteMetric] = useState<RouteMetric>('revenue');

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
  const recentBookings = recentBookingsApi.data?.data ?? [];
  const routes = routesApi.data?.data ?? [];

  const bookingStatusSlices = useMemo(
    () => (stats ? mapBookingStatusSummary(stats.bookingStatusSummary) : []),
    [stats]
  );

  const bookingsAnalytics = useMemo(
    () => aggregateBookingsAnalytics(recentBookings),
    [recentBookings]
  );

  const routesAnalytics = useMemo(
    () => aggregateRoutesAnalytics(routes),
    [routes]
  );

  const providerSlices = useMemo(
    () => (paymentSummary ? mapProviderSummary(paymentSummary.providerTrend) : []),
    [paymentSummary]
  );

  const handleRefreshAll = () => {
    dashboardApi.reload();
    paymentSummaryApi.reload();
    recentBookingsApi.reload();
    routesApi.reload();
  };

  const meta =
    session?.role === 'ADMIN' && stats
      ? `Toàn hệ thống · ${stats.operatorCount} nhà xe`
      : session?.role === 'OPERATOR'
        ? 'Phạm vi nhà xe của bạn'
        : undefined;

  const headerAction = (
    <div className="flex flex-wrap items-center gap-2">
      <ChartToggle
        options={DAY_OPTIONS}
        value={days}
        onChange={setDays}
        ariaLabel="Khoảng thời gian thống kê"
      />
      <Button
        tone="secondary"
        size="sm"
        onClick={handleRefreshAll}
        isLoading={dashboardApi.loading}
        aria-label="Làm mới dữ liệu dashboard"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Làm mới
      </Button>
    </div>
  );

  if (!ready || !session) {
    return (
      <>
        <PageHeader
          title="Dashboard vận hành"
          description={`Booking, doanh thu, thanh toán và tuyến đang mở trong kỳ ${days} ngày gần nhất.`}
        />
        <div className="mt-6 h-[86px] rounded-card border border-border bg-sheet" />
        <div className="mt-6 h-[420px] rounded-card border border-border bg-sheet" />
      </>
    );
  }

  if (dashboardApi.error) {
    return (
      <>
        <PageHeader
          title="Dashboard vận hành"
          description={`Booking, doanh thu, thanh toán và tuyến đang mở trong kỳ ${days} ngày gần nhất.`}
          action={headerAction}
        />
        <Card className="mt-6 px-6 pb-6 pt-1">
          <ErrorState
            message={dashboardApi.error.message}
            code={dashboardApi.error.code}
            status={dashboardApi.status}
            details={dashboardApi.error.details}
            onRetry={handleRefreshAll}
          />
        </Card>
      </>
    );
  }

  if (dashboardApi.loading) {
    return (
      <>
        <PageHeader
          title="Dashboard vận hành"
          description={`Booking, doanh thu, thanh toán và tuyến đang mở trong kỳ ${days} ngày gần nhất.`}
          action={headerAction}
        />
        <div className="mt-6 h-[86px] animate-pulse rounded-card border border-border bg-raised motion-reduce:animate-none" aria-busy="true" />
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="h-[360px] animate-pulse rounded-card border border-border bg-raised motion-reduce:animate-none" aria-busy="true" />
          <div className="h-[360px] animate-pulse rounded-card border border-border bg-raised motion-reduce:animate-none" aria-busy="true" />
        </div>
      </>
    );
  }

  if (!stats) {
    return (
      <>
        <PageHeader
          title="Dashboard vận hành"
          description={`Booking, doanh thu, thanh toán và tuyến đang mở trong kỳ ${days} ngày gần nhất.`}
          action={headerAction}
        />
        <Card className="mt-6 px-6 pb-6 pt-1">
          <ErrorState
            message="Máy chủ trả về dữ liệu không đúng định dạng (thiếu phần data)."
            code="UNEXPECTED_RESPONSE"
            status={dashboardApi.status}
            details={[]}
            onRetry={handleRefreshAll}
          />
        </Card>
      </>
    );
  }

  const routeRankingData =
    routeMetric === 'revenue'
      ? bookingsAnalytics.topRoutesByRevenue
      : routeMetric === 'seats'
        ? bookingsAnalytics.topRoutesBySeats
        : routesAnalytics.topRoutesByOccupancy;

  const routeCardLoading =
    routeMetric === 'occupancy' ? routesApi.loading : recentBookingsApi.loading;
  const routeCardError =
    routeMetric === 'occupancy' ? routesApi.error : recentBookingsApi.error;

  return (
    <>
      <PageHeader
        title="Dashboard vận hành"
        description={`Booking, doanh thu, thanh toán và tuyến đang mở trong kỳ ${days} ngày gần nhất.`}
        meta={meta}
        action={headerAction}
      />

      <div className="mt-6">
        <KpiStrip
          className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          cells={[
            { label: 'Booking hôm nay', value: stats.todayBookings.toLocaleString('vi-VN') },
            { label: 'Doanh thu hoàn tất', value: formatVnd(stats.revenueCompleted) },
            {
              label: 'Payment cần xử lý',
              value: stats.paymentsNeedingAction.toLocaleString('vi-VN'),
              tone: stats.paymentsNeedingAction > 0 ? 'negative' : 'ink',
            },
            { label: 'Tuyến đang mở', value: stats.activeRoutes.toLocaleString('vi-VN') },
          ]}
        />
      </div>

      {/* Primary analytical row: Revenue/Booking Trend + Booking Status Donut */}
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="p-5 sm:p-6">
          <ChartTabs
            revenueTrend={stats.revenueTrend}
            bookingStatusSummary={stats.bookingStatusSummary}
            dailyBookingTrend={bookingsAnalytics.dailyBookingCount}
          />
          <div className="mt-6">
            <ComparisonTable data={stats.revenueTrend} />
          </div>
        </Card>

        <ChartCard
          title="Tỷ trọng trạng thái booking"
          subtitle={`Tổng hợp toàn bộ đơn đặt vé trong ${days} ngày gần nhất.`}
          footer={
            <div className="flex items-center justify-between text-small">
              <span className="text-muted">Phạm vi: {days} ngày gần nhất</span>
              <Link
                href="/bookings"
                className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
              >
                Xem danh sách
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          }
        >
          <DonutChart
            data={bookingStatusSlices}
            centerLabel="Booking"
            ariaLabel="Biểu đồ phân bố trạng thái booking"
            emptyMessage="Chưa có dữ liệu phân tích"
            emptyDescription="Chưa phát sinh đơn đặt vé nào trong khoảng thời gian đã chọn."
          />
        </ChartCard>
      </div>

      {/* Secondary analytical row: Top Routes + Payment Method Breakdown */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Top tuyến nổi bật"
          subtitle={
            routeMetric === 'occupancy'
              ? `Tỷ lệ lấp đầy ghế dựa trên ${routes.length} tuyến hiện có.`
              : `Tổng hợp từ ${recentBookings.length} booking gần nhất.`
          }
          loading={routeCardLoading}
          skeletonVariant="list"
          action={
            <ChartToggle
              options={ROUTE_METRICS}
              value={routeMetric}
              onChange={setRouteMetric}
              ariaLabel="Chỉ số xếp hạng tuyến"
            />
          }
          footer={
            <div className="flex items-center justify-between text-small">
              <span className="text-muted">
                {routeMetric === 'occupancy' && routesAnalytics.averageOccupancy !== null
                  ? `Tỷ lệ lấp đầy trung bình: ${routesAnalytics.averageOccupancy}%`
                  : `${bookingsAnalytics.totalSeats.toLocaleString('vi-VN')} ghế đã đặt trong mẫu`}
              </span>
              <Link
                href="/routes"
                className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
              >
                Quản lý tuyến
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          }
        >
          {routeCardError ? (
            <ErrorState
              message={routeCardError.message}
              code={routeCardError.code}
              status={routeMetric === 'occupancy' ? routesApi.status : recentBookingsApi.status}
              onRetry={routeMetric === 'occupancy' ? routesApi.reload : recentBookingsApi.reload}
            />
          ) : (
            <HorizontalBarChart
              data={routeRankingData}
              valueFormat={routeMetric === 'revenue' ? 'vnd' : routeMetric === 'occupancy' ? 'percent' : 'number'}
              unit={routeMetric === 'seats' ? 'ghế' : undefined}
              showRank
              emptyMessage="Chưa có dữ liệu phân tích"
              emptyDescription={
                routeMetric === 'occupancy'
                  ? 'Các tuyến chưa có thông tin cấu hình tổng ghế để tính tỷ lệ lấp đầy.'
                  : 'Chưa có đơn đặt vé nào để xếp hạng tuyến.'
              }
            />
          )}
        </ChartCard>

        <ChartCard
          title="Cơ cấu kênh thanh toán"
          subtitle={`Tỷ trọng giao dịch theo cổng thanh toán trong ${days} ngày gần nhất.`}
          loading={paymentSummaryApi.loading}
          skeletonVariant="donut"
          footer={
            paymentSummary ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-small">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-muted">
                    Đã thu:{' '}
                    <strong className="font-semibold tabular text-ink">
                      {formatVnd(paymentSummary.totalCompleted)}
                    </strong>
                  </span>
                  <span className="text-muted">
                    Hết hạn:{' '}
                    <strong className="font-semibold tabular text-ink">
                      {paymentSummary.expiredCount.toLocaleString('vi-VN')}
                    </strong>
                  </span>
                </div>
                <Link
                  href="/payments"
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                >
                  Giám sát thanh toán
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : undefined
          }
        >
          {paymentSummaryApi.error ? (
            <ErrorState
              message={paymentSummaryApi.error.message}
              code={paymentSummaryApi.error.code}
              status={paymentSummaryApi.status}
              onRetry={paymentSummaryApi.reload}
            />
          ) : (
            <DonutChart
              data={providerSlices}
              centerLabel="Giao dịch"
              ariaLabel="Biểu đồ tỷ trọng cổng thanh toán"
              emptyMessage="Chưa có dữ liệu phân tích"
              emptyDescription="Chưa có giao dịch thanh toán nào trong kỳ đã chọn."
            />
          )}
        </ChartCard>
      </div>
    </>
  );
}

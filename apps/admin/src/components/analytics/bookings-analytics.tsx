'use client';

import { useMemo, useState } from 'react';
import { ErrorState } from '@/components/ui';
import { AnalyticsSection } from '@/components/analytics-section';
import {
  AreaLineChart,
  ChartCard,
  ChartToggle,
  DonutChart,
  HorizontalBarChart,
  SEMANTIC_COLORS,
} from '@/components/charts';
import type { ApiFailure } from '@/lib/api';
import { aggregateBookingsAnalytics } from '@/lib/analytics';
import type { AdminBooking, BookingStatus } from '@/lib/types';

export function BookingsAnalyticsPanel({
  bookings,
  totalBookings,
  loading,
  error,
  status,
  onRetry,
  selectedStatus,
  onSelectStatus,
}: {
  bookings: AdminBooking[];
  totalBookings?: number;
  loading: boolean;
  error: ApiFailure | null;
  status: number | null;
  onRetry: () => void;
  selectedStatus: 'all' | BookingStatus;
  onSelectStatus: (next: 'all' | BookingStatus) => void;
}) {
  const [trendMode, setTrendMode] = useState<'revenue' | 'count'>('revenue');
  const [routeMode, setRouteMode] = useState<'revenue' | 'seats'>('revenue');
  const analytics = useMemo(() => aggregateBookingsAnalytics(bookings), [bookings]);

  return (
    <AnalyticsSection
      title="Phân tích đặt vé"
      scopeLabel={
        typeof totalBookings === 'number'
          ? `Mẫu ${bookings.length}/${totalBookings} booking gần nhất`
          : undefined
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Phân bố trạng thái booking"
          subtitle="Nhấn một trạng thái để lọc bảng bên dưới."
          loading={loading}
          skeletonVariant="donut"
        >
          {error ? (
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          ) : (
            <DonutChart
              data={analytics.statusSlices}
              centerLabel="Booking"
              selectedId={selectedStatus === 'all' ? null : selectedStatus}
              onSelect={(slice) => {
                const id = slice.id as BookingStatus;
                onSelectStatus(selectedStatus === id ? 'all' : id);
              }}
              ariaLabel="Biểu đồ trạng thái booking"
            />
          )}
        </ChartCard>

        <ChartCard
          title="Xu hướng đặt vé theo ngày"
          subtitle={
            trendMode === 'revenue'
              ? 'Doanh thu các đơn hợp lệ (không tính huỷ/hết hạn).'
              : 'Số lượng đơn đặt vé phát sinh mỗi ngày.'
          }
          loading={loading}
          skeletonVariant="area"
          action={
            <ChartToggle
              options={[
                { id: 'revenue', label: 'Doanh thu' },
                { id: 'count', label: 'Số đơn' },
              ]}
              value={trendMode}
              onChange={setTrendMode}
              ariaLabel="Chế độ biểu đồ xu hướng booking"
            />
          }
        >
          {error ? (
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          ) : (
            <AreaLineChart
              data={
                trendMode === 'revenue'
                  ? analytics.dailyRevenueAndCount
                  : analytics.dailyBookingCount
              }
              valueFormat={trendMode === 'revenue' ? 'vnd' : 'number'}
              seriesLabel={trendMode === 'revenue' ? 'Doanh thu' : 'Số booking'}
              secondarySeriesLabel={trendMode === 'revenue' ? 'Số booking' : undefined}
              color={trendMode === 'revenue' ? SEMANTIC_COLORS.accent : SEMANTIC_COLORS.info}
              height={196}
              ariaLabel="Biểu đồ xu hướng đặt vé theo ngày"
            />
          )}
        </ChartCard>

        <ChartCard
          title="Top tuyến theo sản lượng"
          subtitle="Xếp hạng các tuyến có doanh thu hoặc số ghế đặt cao nhất."
          loading={loading}
          skeletonVariant="list"
          action={
            <ChartToggle
              options={[
                { id: 'revenue', label: 'Doanh thu' },
                { id: 'seats', label: 'Số ghế' },
              ]}
              value={routeMode}
              onChange={setRouteMode}
              ariaLabel="Chỉ số xếp hạng tuyến"
            />
          }
        >
          {error ? (
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          ) : (
            <HorizontalBarChart
              data={
                routeMode === 'revenue'
                  ? analytics.topRoutesByRevenue
                  : analytics.topRoutesBySeats
              }
              valueFormat={routeMode === 'revenue' ? 'vnd' : 'number'}
              unit={routeMode === 'seats' ? 'ghế' : undefined}
              showRank
            />
          )}
        </ChartCard>
      </div>
    </AnalyticsSection>
  );
}

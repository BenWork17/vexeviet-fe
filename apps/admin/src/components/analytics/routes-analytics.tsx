'use client';

import { useMemo, useState } from 'react';
import { ErrorState } from '@/components/ui';
import { AnalyticsSection } from '@/components/analytics-section';
import {
  ChartCard,
  ChartToggle,
  DonutChart,
  HorizontalBarChart,
  SEMANTIC_COLORS,
  SegmentedProgressBar,
  VerticalBarChart,
} from '@/components/charts';
import type { ApiFailure } from '@/lib/api';
import { aggregateRoutesAnalytics } from '@/lib/analytics';
import { formatVnd } from '@/lib/format';
import type { AdminRoute } from '@/lib/types';

export function RoutesAnalyticsPanel({
  routes,
  totalRoutes,
  loading,
  error,
  status,
  onRetry,
}: {
  routes: AdminRoute[];
  totalRoutes?: number;
  loading: boolean;
  error: ApiFailure | null;
  status: number | null;
  onRetry: () => void;
}) {
  const [compareMode, setCompareMode] = useState<'avgByBus' | 'topPrice' | 'occupancy'>('avgByBus');
  const analytics = useMemo(() => aggregateRoutesAnalytics(routes), [routes]);

  return (
    <AnalyticsSection
      title="Phân tích đội xe & tuyến"
      scopeLabel={
        typeof totalRoutes === 'number'
          ? `Mẫu ${routes.length}/${totalRoutes} tuyến`
          : undefined
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Phân bố loại xe"
          subtitle="Tỷ trọng các dòng xe (Tiêu chuẩn, Giường nằm, Limousine, VIP)."
          loading={loading}
          skeletonVariant="donut"
        >
          {error ? (
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          ) : (
            <DonutChart
              data={analytics.busTypeSlices}
              centerLabel="Tuyến"
              ariaLabel="Biểu đồ phân bố loại xe"
            />
          )}
        </ChartCard>

        <ChartCard
          title="So sánh giá vé & sức chứa"
          subtitle={
            compareMode === 'avgByBus'
              ? 'Giá vé trung bình theo từng phân khúc xe.'
              : compareMode === 'topPrice'
                ? 'Top tuyến có mức giá vé cao nhất.'
                : 'Top tuyến có tỷ lệ lấp đầy ghế cao nhất.'
          }
          loading={loading}
          skeletonVariant={compareMode === 'avgByBus' ? 'bars' : 'list'}
          action={
            <ChartToggle
              options={[
                { id: 'avgByBus', label: 'Giá TB' },
                { id: 'topPrice', label: 'Top giá' },
                { id: 'occupancy', label: 'Lấp đầy' },
              ]}
              value={compareMode}
              onChange={setCompareMode}
              ariaLabel="Chế độ so sánh tuyến"
            />
          }
        >
          {error ? (
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          ) : compareMode === 'avgByBus' ? (
            <VerticalBarChart
              data={analytics.avgPriceByBusType}
              series={[{ key: 'avgPrice', label: 'Giá TB', color: SEMANTIC_COLORS.accent }]}
              valueFormat="vnd"
              height={196}
              showTopValues
              ariaLabel="Biểu đồ giá vé trung bình theo loại xe"
            />
          ) : compareMode === 'topPrice' ? (
            <HorizontalBarChart data={analytics.topRoutesByPrice} valueFormat="vnd" showRank />
          ) : (
            <HorizontalBarChart
              data={analytics.topRoutesByOccupancy}
              valueFormat="percent"
              showRank
              emptyDescription="Chưa có tuyến nào có dữ liệu ghế tổng và ghế còn lại."
            />
          )}
        </ChartCard>

        <ChartCard
          title="Trạng thái vận hành & tồn ghế"
          subtitle="Tỷ lệ tuyến đang mở, tạm dừng và chỉ số năng lực vận chuyển."
          loading={loading}
          skeletonVariant="list"
          footer={
            <div className="grid grid-cols-2 gap-3 text-small">
              <div>
                <p className="text-muted">Giá vé trung bình</p>
                <p className="mt-0.5 text-[14px] font-semibold tabular text-ink">
                  {routes.length > 0 ? formatVnd(analytics.averagePrice) : '—'}
                </p>
              </div>
              <div>
                <p className="text-muted">Tổng ghế khai thác</p>
                <p className="mt-0.5 text-[14px] font-semibold tabular text-ink">
                  {analytics.totalCapacity > 0
                    ? `${analytics.totalCapacity.toLocaleString('vi-VN')} ghế`
                    : '—'}
                </p>
              </div>
            </div>
          }
        >
          {error ? (
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          ) : (
            <SegmentedProgressBar items={analytics.statusSegments} unit="tuyến" />
          )}
        </ChartCard>
      </div>
    </AnalyticsSection>
  );
}

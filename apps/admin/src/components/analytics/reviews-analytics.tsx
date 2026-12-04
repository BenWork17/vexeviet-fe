'use client';

import { useMemo } from 'react';
import { Star } from 'lucide-react';
import { ErrorState } from '@/components/ui';
import { AnalyticsSection } from '@/components/analytics-section';
import {
  AreaLineChart,
  ChartCard,
  DonutChart,
  RatingGauge,
  SEMANTIC_COLORS,
  SegmentedProgressBar,
} from '@/components/charts';
import type { ApiFailure } from '@/lib/api';
import { aggregateReviewsAnalytics } from '@/lib/analytics';
import type { AdminReview, AdminReviewStats } from '@/lib/types';

const STAR_LEVELS = [5, 4, 3, 2, 1] as const;

export function ReviewsAnalyticsPanel({
  stats,
  statsLoading,
  analyticsRows,
  analyticsLoading,
  analyticsError,
  analyticsStatus,
  onRetryAnalytics,
  ratingFilter,
  onRatingFilterChange,
  repliedFilter,
  onRepliedFilterChange,
}: {
  stats?: AdminReviewStats;
  statsLoading: boolean;
  analyticsRows: AdminReview[];
  analyticsLoading: boolean;
  analyticsError: ApiFailure | null;
  analyticsStatus: number | null;
  onRetryAnalytics: () => void;
  ratingFilter: string;
  onRatingFilterChange: (next: string) => void;
  repliedFilter: 'all' | 'unreplied' | 'replied';
  onRepliedFilterChange: (next: 'all' | 'unreplied' | 'replied') => void;
}) {
  const reviewAnalytics = useMemo(
    () => aggregateReviewsAnalytics(analyticsRows, stats),
    [analyticsRows, stats]
  );

  return (
    <AnalyticsSection
      title="Phân tích chất lượng dịch vụ"
      scopeLabel={
        stats ? `Tổng ${stats.totalReviews.toLocaleString('vi-VN')} đánh giá` : undefined
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Điểm trung bình & phân bố sao"
          subtitle="Nhấn một mức sao để lọc danh sách bên dưới."
          loading={statsLoading}
          skeletonVariant="list"
          action={
            ratingFilter ? (
              <button
                type="button"
                onClick={() => onRatingFilterChange('')}
                className="text-small font-semibold text-accent hover:underline"
              >
                Bỏ lọc {ratingFilter}★
              </button>
            ) : null
          }
        >
          <div className="flex flex-col gap-4">
            <RatingGauge
              value={stats?.averageRating ?? 0}
              totalCount={stats?.totalReviews ?? 0}
            />
            <div className="space-y-1">
              {STAR_LEVELS.map((star) => {
                const count =
                  stats?.distribution?.[String(star) as keyof typeof stats.distribution] ?? 0;
                const total = stats?.totalReviews ?? 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                const selected = ratingFilter === String(star);

                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onRatingFilterChange(selected ? '' : String(star))}
                    className={`flex w-full items-center gap-2 rounded-control px-2 py-1 text-left transition-colors ${
                      selected ? 'bg-active font-semibold ring-1 ring-accent/30' : 'hover:bg-raised'
                    }`}
                  >
                    <span className="flex w-9 shrink-0 items-center gap-1 text-small tabular text-ink">
                      {star}
                      <Star className="h-3 w-3 fill-amber-400 text-amber-500" aria-hidden="true" />
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            star >= 4
                              ? SEMANTIC_COLORS.positive
                              : star === 3
                                ? SEMANTIC_COLORS.warning
                                : SEMANTIC_COLORS.negative,
                        }}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right text-small tabular text-muted">
                      <strong className="font-semibold text-ink">{count}</strong> ({pct}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="Tiến độ phản hồi & kiểm duyệt"
          subtitle="Nhấn lát biểu đồ để lọc đánh giá đã hoặc chờ phản hồi."
          loading={statsLoading}
          skeletonVariant="donut"
          footer={
            reviewAnalytics.moderationSegments.length > 0 ? (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Trạng thái hiển thị ({analyticsRows.length} mẫu gần nhất)
                </p>
                <SegmentedProgressBar items={reviewAnalytics.moderationSegments} unit="đánh giá" />
              </div>
            ) : undefined
          }
        >
          <DonutChart
            data={reviewAnalytics.replySlices}
            centerLabel="Đánh giá"
            selectedId={repliedFilter === 'all' ? null : repliedFilter}
            onSelect={(slice) => {
              const next = slice.id as 'replied' | 'unreplied';
              onRepliedFilterChange(repliedFilter === next ? 'all' : next);
            }}
            ariaLabel="Biểu đồ tỷ lệ phản hồi đánh giá"
          />
        </ChartCard>

        <ChartCard
          title="Xu hướng đánh giá gần đây"
          subtitle="Số lượt đánh giá và điểm sao trung bình theo ngày."
          loading={analyticsLoading}
          skeletonVariant="area"
        >
          {analyticsError ? (
            <ErrorState
              message={analyticsError.message}
              code={analyticsError.code}
              status={analyticsStatus}
              onRetry={onRetryAnalytics}
            />
          ) : (
            <AreaLineChart
              data={reviewAnalytics.reviewTrend}
              seriesLabel="Số đánh giá"
              secondarySeriesLabel="Sao TB"
              color={SEMANTIC_COLORS.accent}
              secondaryColor={SEMANTIC_COLORS.positive}
              height={208}
              ariaLabel="Biểu đồ xu hướng đánh giá theo ngày"
            />
          )}
        </ChartCard>
      </div>
    </AnalyticsSection>
  );
}

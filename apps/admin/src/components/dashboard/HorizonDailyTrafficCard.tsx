'use client';

import { useMemo } from 'react';
import { clsx } from 'clsx';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { ErrorState } from '@/components/ui';
import {
  ChartSkeleton,
  SEMANTIC_COLORS,
  VerticalBarChart,
  computeTrendDeltaPercent,
  type VerticalBarDatum,
} from '@/components/charts';
import type { ApiFailure } from '@/lib/api';
import { formatDeltaLabel, normalizeDayLabel } from './utils';

export type HorizonDailyTrafficCardProps = {
  totalBookingsInSample: number;
  dailyBookingTrend: Array<{ label: string; value: number; sublabel?: string }>;
  loading?: boolean;
  error?: ApiFailure | null;
  status?: number | null;
  onRetry?: () => void;
  className?: string;
};

export function HorizonDailyTrafficCard({
  totalBookingsInSample,
  dailyBookingTrend,
  loading = false,
  error = null,
  status = null,
  onRetry,
  className,
}: HorizonDailyTrafficCardProps) {
  const { bars, deltaPct } = useMemo(() => {
    const sliced = dailyBookingTrend.slice(-7);
    const barItems: VerticalBarDatum[] = sliced.map((point) => ({
      id: point.label,
      label: normalizeDayLabel(point.label),
      sublabel: point.sublabel,
      values: { count: Math.max(0, point.value) },
    }));
    const delta = computeTrendDeltaPercent(sliced.map((p) => p.value));
    return { bars: barItems, deltaPct: delta };
  }, [dailyBookingTrend]);

  const isPositive = deltaPct !== null && deltaPct > 0;
  const isNegative = deltaPct !== null && deltaPct < 0;

  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col justify-between rounded-[20px] border border-border/50 bg-white p-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)] sm:p-6',
        className
      )}
    >
      {/* Top metric header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-[#64748b]">Lưu lượng đặt vé</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
            <span className="text-[30px] font-extrabold leading-none tracking-[-0.03em] tabular text-[#1e293b]">
              {totalBookingsInSample.toLocaleString('vi-VN')}
            </span>
            <span className="text-[12.5px] font-medium text-[#64748b]">đơn / mẫu</span>
          </div>
        </div>

        {deltaPct !== null ? (
          <span
            className={clsx(
              'inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11.5px] font-bold tabular',
              isPositive
                ? 'bg-[#dcfce7] text-[#16a34a]'
                : isNegative
                  ? 'bg-[#fee2e2] text-[#dc2626]'
                  : 'bg-[#f5f3f0] text-[#64748b]'
            )}
          >
            {isPositive ? (
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
            ) : isNegative ? (
              <TrendingDown className="h-3 w-3" aria-hidden="true" />
            ) : null}
            {formatDeltaLabel(deltaPct)}
          </span>
        ) : null}
      </div>

      {/* Gradient pill vertical bars */}
      <div className="mt-4 min-w-0 flex-1">
        {loading ? (
          <ChartSkeleton variant="bars" heightClass="h-[196px]" />
        ) : error ? (
          <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
        ) : (
          <VerticalBarChart
            data={bars}
            series={[{ key: 'count', label: 'Số đơn đặt', color: SEMANTIC_COLORS.accent }]}
            variant="horizon-pill"
            minimalGrid
            barWidth={14}
            height={196}
            valueFormat="number"
            ariaLabel="Biểu đồ lưu lượng đặt vé theo ngày"
            emptyMessage="Chưa có lưu lượng đặt vé"
            emptyDescription="Số lượng đơn theo ngày sẽ xuất hiện khi phát sinh booking."
          />
        )}
      </div>
    </section>
  );
}

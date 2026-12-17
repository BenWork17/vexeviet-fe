'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { clsx } from 'clsx';
import { AlertTriangle, BarChart2, Calendar, Check, TrendingDown, TrendingUp } from 'lucide-react';
import {
  AreaLineChart,
  ChartSkeleton,
  SEMANTIC_COLORS,
  computeTrendDeltaPercent,
  type AreaSeriesPoint,
} from '@/components/charts';
import { formatVnd } from '@/lib/format';
import type { DashboardPoint } from '@/lib/types';
import { formatDeltaLabel, normalizeDayLabel } from './utils';

export type HorizonDaysOption = '7' | '14' | '30';

const DAY_OPTIONS: Array<{ id: HorizonDaysOption; label: string }> = [
  { id: '7', label: '7 ngày' },
  { id: '14', label: '14 ngày' },
  { id: '30', label: '30 ngày' },
];

export type HorizonRevenueCardProps = {
  revenueCompleted: number;
  paymentsNeedingAction: number;
  revenueTrend: DashboardPoint[];
  dailyBookingTrend?: Array<{ label: string; value: number; sublabel?: string }>;
  days: HorizonDaysOption;
  onDaysChange: (next: HorizonDaysOption) => void;
  loading?: boolean;
  className?: string;
};

export function HorizonRevenueCard({
  revenueCompleted,
  paymentsNeedingAction,
  revenueTrend,
  dailyBookingTrend = [],
  days,
  onDaysChange,
  loading = false,
  className,
}: HorizonRevenueCardProps) {
  const { mergedSeries, hasBookingSeries, deltaPct, peakIndex } = useMemo(() => {
    const bookingByDay = new Map<string, { count: number; sublabel?: string }>();
    for (const pt of dailyBookingTrend) {
      bookingByDay.set(normalizeDayLabel(pt.label), { count: pt.value, sublabel: pt.sublabel });
    }

    let matchedBookings = 0;
    const series: AreaSeriesPoint[] = revenueTrend.map((point) => {
      const key = normalizeDayLabel(point.label);
      const match = bookingByDay.get(key);
      if (match) matchedBookings += 1;
      return {
        label: key,
        value: point.value,
        secondaryValue: bookingByDay.size > 0 ? (match?.count ?? 0) : undefined,
        sublabel: match?.sublabel,
      };
    });

    const delta = computeTrendDeltaPercent(revenueTrend.map((p) => p.value));

    let bestIdx: number | null = null;
    let bestVal = -1;
    series.forEach((pt, idx) => {
      if (pt.value >= bestVal) {
        bestVal = pt.value;
        bestIdx = idx;
      }
    });

    return {
      mergedSeries: series,
      hasBookingSeries: matchedBookings > 0,
      deltaPct: delta,
      peakIndex: series.length > 0 ? bestIdx : null,
    };
  }, [revenueTrend, dailyBookingTrend]);

  const isPositiveDelta = deltaPct !== null && deltaPct > 0;
  const isNegativeDelta = deltaPct !== null && deltaPct < 0;

  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col justify-between rounded-[20px] border border-border/50 bg-white p-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)] sm:p-6',
        className
      )}
    >
      {/* Top bar: Horizon period pill + right icon button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="group"
          aria-label="Chọn kỳ doanh thu"
          className="inline-flex flex-wrap items-center gap-0.5 rounded-xl bg-[#f5f3f0] p-1"
        >
          <span className="inline-flex items-center pl-2 pr-1 text-[#64748b]" aria-hidden="true">
            <Calendar className="h-3.5 w-3.5" />
          </span>
          {DAY_OPTIONS.map((opt) => {
            const active = opt.id === days;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onDaysChange(opt.id)}
                className={clsx(
                  'rounded-[8px] px-2.5 py-1 text-[12px] leading-none transition-all duration-[120ms]',
                  active
                    ? 'bg-white font-bold text-[#1e293b] shadow-[0_2px_8px_rgba(15,23,42,0.07)]'
                    : 'font-medium text-[#64748b] hover:text-[#1e293b]'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <Link
          href="/payments"
          aria-label="Mở trang giám sát thanh toán"
          title="Xem chi tiết dòng tiền"
          className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-[#f5f3f0] text-[#f97316] transition-colors duration-[120ms] hover:bg-[#fff7ed] hover:text-[#ea580c]"
        >
          <BarChart2 className="h-[18px] w-[18px]" aria-hidden="true" />
        </Link>
      </div>

      {/* Main body: Left KPI block + Right smooth dual-curve chart */}
      <div className="mt-5 grid min-w-0 flex-1 items-center gap-5 sm:grid-cols-[minmax(168px,0.4fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="break-words text-[24px] font-extrabold leading-tight tracking-[-0.03em] tabular text-[#1e293b] xl:text-[26px]">
            {formatVnd(revenueCompleted)}
          </p>

          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-[#64748b]">Tổng doanh thu</span>
            {deltaPct !== null ? (
              <span
                className={clsx(
                  'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11.5px] font-bold tabular',
                  isPositiveDelta
                    ? 'bg-[#dcfce7] text-[#16a34a]'
                    : isNegativeDelta
                      ? 'bg-[#fee2e2] text-[#dc2626]'
                      : 'bg-[#f5f3f0] text-[#64748b]'
                )}
              >
                {isPositiveDelta ? (
                  <TrendingUp className="h-3 w-3" aria-hidden="true" />
                ) : isNegativeDelta ? (
                  <TrendingDown className="h-3 w-3" aria-hidden="true" />
                ) : null}
                {formatDeltaLabel(deltaPct)}
              </span>
            ) : null}
          </div>

          <div className="mt-4">
            {paymentsNeedingAction > 0 ? (
              <Link
                href="/payments"
                className="inline-flex items-center gap-2 rounded-full bg-[#fffbeb] px-2.5 py-1 text-[12.5px] font-bold text-[#d97706] transition-colors hover:bg-[#fef3c7]"
              >
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#d97706] text-white">
                  <AlertTriangle className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
                </span>
                <span>{paymentsNeedingAction} GD cần xử lý</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2 text-[13.5px] font-bold text-[#16a34a]">
                <span className="inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#16a34a] text-white">
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                </span>
                <span>Hoạt động ổn định</span>
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-[#f1f5f9] pt-3 text-[11.5px] font-medium text-[#64748b]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#f97316]" aria-hidden="true" />
              Doanh thu
            </span>
            {hasBookingSeries ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#0284c7]" aria-hidden="true" />
                Số đơn đặt
              </span>
            ) : null}
          </div>
        </div>

        <div className="min-w-0">
          {loading ? (
            <ChartSkeleton variant="area" heightClass="h-[214px]" />
          ) : (
            <AreaLineChart
              data={mergedSeries}
              height={214}
              color={SEMANTIC_COLORS.accent}
              secondaryColor={SEMANTIC_COLORS.info}
              seriesLabel="Doanh thu"
              secondarySeriesLabel={hasBookingSeries ? 'Số đơn đặt' : undefined}
              valueFormat="vnd"
              secondaryFormat="number"
              showArea={false}
              showDots={false}
              smooth
              minimalGrid
              secondarySolid
              calloutBadge
              defaultActiveIndex={peakIndex}
              ariaLabel="Biểu đồ đường cong doanh thu và sản lượng đơn đặt vé"
              emptyMessage="Chưa có dữ liệu doanh thu"
              emptyDescription={`Chưa ghi nhận giao dịch hoàn tất trong ${days} ngày gần nhất.`}
            />
          )}
        </div>
      </div>
    </section>
  );
}

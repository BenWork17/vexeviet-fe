'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { BarChart2 } from 'lucide-react';
import { ErrorState } from '@/components/ui';
import {
  ChartSkeleton,
  ChartToggle,
  SEMANTIC_COLORS,
  VerticalBarChart,
  type VerticalBarDatum,
} from '@/components/charts';
import type { ApiFailure } from '@/lib/api';
import type { AdminBooking, DashboardPoint } from '@/lib/types';
import { normalizeDayLabel } from './utils';

type WeeklyMetric = 'revenue' | 'orders';

const METRIC_OPTIONS: Array<{ id: WeeklyMetric; label: string }> = [
  { id: 'revenue', label: 'Doanh thu' },
  { id: 'orders', label: 'Số đơn' },
];

export type HorizonWeeklyBarCardProps = {
  revenueTrend: DashboardPoint[];
  recentBookings: AdminBooking[];
  loading?: boolean;
  error?: ApiFailure | null;
  status?: number | null;
  onRetry?: () => void;
  className?: string;
};

export function HorizonWeeklyBarCard({
  revenueTrend,
  recentBookings,
  loading = false,
  error = null,
  status = null,
  onRetry,
  className,
}: HorizonWeeklyBarCardProps) {
  const [metric, setMetric] = useState<WeeklyMetric>('revenue');

  const { revenueBars, orderBars } = useMemo(() => {
    const bookingsByDay = new Map<
      string,
      { confirmedOrders: number; pendingOrders: number; pendingAmount: number; totalSeats: number }
    >();

    for (const booking of recentBookings) {
      const key = normalizeDayLabel(booking.createdAt);
      const current = bookingsByDay.get(key) ?? {
        confirmedOrders: 0,
        pendingOrders: 0,
        pendingAmount: 0,
        totalSeats: 0,
      };
      current.totalSeats += booking.seats.length;
      if (booking.status === 'COMPLETED' || booking.status === 'CONFIRMED') {
        current.confirmedOrders += 1;
      } else {
        current.pendingOrders += 1;
        if (booking.status === 'PENDING') {
          current.pendingAmount += booking.totalAmount;
        }
      }
      bookingsByDay.set(key, current);
    }

    const recentSlice = revenueTrend.slice(-9);
    const revData: VerticalBarDatum[] = recentSlice.map((point) => {
      const label = normalizeDayLabel(point.label);
      const extra = bookingsByDay.get(label);
      return {
        id: label,
        label,
        sublabel: extra && extra.totalSeats > 0 ? `${extra.totalSeats} ghế` : undefined,
        values: {
          completed: Math.max(0, point.value),
          pending: Math.max(0, extra?.pendingAmount ?? 0),
        },
      };
    });

    const dayOrderKeys =
      recentSlice.length > 0
        ? recentSlice.map((p) => normalizeDayLabel(p.label))
        : Array.from(bookingsByDay.keys()).slice(-9);

    const ordData: VerticalBarDatum[] = dayOrderKeys
      .map((label) => {
        const entry = bookingsByDay.get(label);
        return {
          id: label,
          label,
          sublabel: entry && entry.totalSeats > 0 ? `${entry.totalSeats} ghế` : undefined,
          values: {
            confirmed: entry?.confirmedOrders ?? 0,
            other: entry?.pendingOrders ?? 0,
          },
        };
      })
      .filter(() => recentBookings.length > 0);

    return { revenueBars: revData, orderBars: ordData };
  }, [revenueTrend, recentBookings]);

  const series =
    metric === 'revenue'
      ? [
          { key: 'completed', label: 'Doanh thu hoàn tất', color: SEMANTIC_COLORS.accent },
          { key: 'pending', label: 'Đơn chờ thanh toán', color: SEMANTIC_COLORS.accentApricot },
        ]
      : [
          { key: 'confirmed', label: 'Xác nhận / Hoàn tất', color: SEMANTIC_COLORS.accent },
          { key: 'other', label: 'Chờ xử lý / Khác', color: SEMANTIC_COLORS.accentApricot },
        ];

  const activeData = metric === 'revenue' ? revenueBars : orderBars;

  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col justify-between rounded-[20px] border border-border/50 bg-white p-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)] sm:p-6',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h3 className="font-sans text-[18px] font-bold tracking-[-0.02em] text-[#1e293b] sm:text-[19px]">
            Doanh thu &amp; Đơn theo ngày
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] font-medium text-[#64748b]">
            {series.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                <span>{s.label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <ChartToggle
            options={METRIC_OPTIONS}
            value={metric}
            onChange={setMetric}
            ariaLabel="Chọn chỉ số cột theo ngày"
          />
          <Link
            href="/bookings"
            aria-label="Mở danh sách đặt vé"
            title="Xem danh sách đặt vé"
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-[#f5f3f0] text-[#f97316] transition-colors duration-[120ms] hover:bg-[#fff7ed] hover:text-[#ea580c]"
          >
            <BarChart2 className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="mt-4 min-w-0 flex-1">
        {loading ? (
          <ChartSkeleton variant="bars" heightClass="h-[222px]" />
        ) : error && metric === 'orders' ? (
          <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
        ) : (
          <VerticalBarChart
            data={activeData}
            series={series}
            variant="horizon-stacked"
            mode="stacked"
            showTracks
            minimalGrid
            barWidth={14}
            height={222}
            valueFormat={metric === 'revenue' ? 'vnd' : 'number'}
            ariaLabel={
              metric === 'revenue'
                ? 'Biểu đồ cột xếp chồng doanh thu theo ngày'
                : 'Biểu đồ cột xếp chồng số đơn đặt vé theo ngày'
            }
            emptyMessage="Chưa có dữ liệu theo ngày"
            emptyDescription={
              metric === 'revenue'
                ? 'Doanh thu hoàn tất từng ngày sẽ hiển thị tại đây.'
                : 'Chưa có đơn đặt vé nào trong mẫu gần nhất.'
            }
          />
        )}
      </div>
    </section>
  );
}

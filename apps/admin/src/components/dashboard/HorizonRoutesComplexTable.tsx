'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { AlertTriangle, CheckCircle2, MoreHorizontal, Route, XCircle } from 'lucide-react';
import { ErrorState } from '@/components/ui';
import { ChartToggle } from '@/components/charts';
import { formatVnd } from '@/lib/format';
import type { ApiFailure } from '@/lib/api';
import type { AdminBooking, AdminRoute, RouteStatus } from '@/lib/types';

export type HorizonRouteMetric = 'revenue' | 'seats' | 'occupancy';

const METRIC_OPTIONS: Array<{ id: HorizonRouteMetric; label: string }> = [
  { id: 'revenue', label: 'Doanh thu' },
  { id: 'seats', label: 'Ghế đặt' },
  { id: 'occupancy', label: 'Lấp đầy' },
];

type RankedRouteRow = {
  id: string;
  name: string;
  operatorName: string;
  status: RouteStatus;
  value: number;
  displayValue: string;
  progressPct: number;
};

export type HorizonRoutesComplexTableProps = {
  routes: AdminRoute[];
  bookings: AdminBooking[];
  metric?: HorizonRouteMetric;
  onMetricChange?: (next: HorizonRouteMetric) => void;
  loading?: boolean;
  error?: ApiFailure | null;
  status?: number | null;
  onRetry?: () => void;
  maxRows?: number;
  className?: string;
};

function renderStatusCell(status: RouteStatus) {
  if (status === 'DELETED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1e293b]">
        <XCircle className="h-[18px] w-[18px] shrink-0 text-[#dc2626]" aria-hidden="true" />
        Đã xoá
      </span>
    );
  }
  if (status === 'INACTIVE') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1e293b]">
        <AlertTriangle className="h-[18px] w-[18px] shrink-0 text-[#d97706]" aria-hidden="true" />
        Tạm dừng
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1e293b]">
      <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-[#16a34a]" aria-hidden="true" />
      Đang mở
    </span>
  );
}

export function HorizonRoutesComplexTable({
  routes,
  bookings,
  metric: controlledMetric,
  onMetricChange,
  loading = false,
  error = null,
  status = null,
  onRetry,
  maxRows = 5,
  className,
}: HorizonRoutesComplexTableProps) {
  const [internalMetric, setInternalMetric] = useState<HorizonRouteMetric>('revenue');
  const activeMetric = controlledMetric ?? internalMetric;
  const handleMetricChange = (next: HorizonRouteMetric) => {
    if (onMetricChange) onMetricChange(next);
    else setInternalMetric(next);
  };

  const rows = useMemo<RankedRouteRow[]>(() => {
    const routeById = new Map<string, AdminRoute>();
    const routeByName = new Map<string, AdminRoute>();
    for (const r of routes) {
      routeById.set(r.id, r);
      const label = (r.name || `${r.origin} – ${r.destination}`).trim().toLowerCase();
      routeByName.set(label, r);
    }

    if (activeMetric === 'occupancy') {
      return routes
        .filter((r) => r.totalSeats !== null && r.totalSeats > 0 && r.availableSeats !== null)
        .map((r) => {
          const total = r.totalSeats ?? 1;
          const booked = Math.max(0, total - (r.availableSeats ?? 0));
          const pct = Math.min(100, Math.round((booked / total) * 100));
          return {
            id: r.id,
            name: r.name || `${r.origin} – ${r.destination}`,
            operatorName: `${r.operatorName} · ${booked}/${total} ghế`,
            status: r.status,
            value: pct,
            displayValue: `${pct}%`,
            progressPct: pct,
          };
        })
        .sort((a, b) => b.value - a.value)
        .slice(0, maxRows);
    }

    const agg = new Map<
      string,
      { id: string; name: string; operatorName: string; revenue: number; seats: number; status: RouteStatus }
    >();

    for (const b of bookings) {
      const key = b.routeId || b.routeName;
      const matchedRoute =
        routeById.get(b.routeId) ?? routeByName.get((b.routeName || '').trim().toLowerCase());
      const cur = agg.get(key) ?? {
        id: key,
        name: b.routeName || matchedRoute?.name || 'Chưa rõ tuyến',
        operatorName: b.operatorName || matchedRoute?.operatorName || '',
        revenue: 0,
        seats: 0,
        status: matchedRoute?.status ?? 'ACTIVE',
      };
      cur.seats += b.seats.length;
      if (b.status !== 'CANCELLED' && b.status !== 'EXPIRED') {
        cur.revenue += b.totalAmount;
      }
      agg.set(key, cur);
    }

    const sorted = Array.from(agg.values())
      .sort((a, b) => (activeMetric === 'revenue' ? b.revenue - a.revenue : b.seats - a.seats))
      .slice(0, maxRows);

    const maxVal = Math.max(...sorted.map((item) => (activeMetric === 'revenue' ? item.revenue : item.seats)), 1);

    return sorted.map((item) => {
      const val = activeMetric === 'revenue' ? item.revenue : item.seats;
      const pct = val <= 0 ? 0 : Math.max(8, Math.round((val / maxVal) * 100));
      return {
        id: item.id,
        name: item.name,
        operatorName: item.operatorName,
        status: item.status,
        value: val,
        displayValue: activeMetric === 'revenue' ? formatVnd(val) : `${val.toLocaleString('vi-VN')} ghế`,
        progressPct: pct,
      };
    });
  }, [routes, bookings, activeMetric, maxRows]);

  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col rounded-[20px] border border-border/50 bg-white p-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)] sm:p-6',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h3 className="font-sans text-[18px] font-bold tracking-[-0.02em] text-[#1e293b] sm:text-[19px]">
          Top tuyến nổi bật
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <ChartToggle
            options={METRIC_OPTIONS}
            value={activeMetric}
            onChange={handleMetricChange}
            ariaLabel="Chỉ số xếp hạng top tuyến nổi bật"
          />
          <Link
            href="/routes"
            aria-label="Quản lý tuyến xe"
            title="Đi tới trang quản lý tuyến"
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-[#f5f3f0] text-[#f97316] transition-colors duration-[120ms] hover:bg-[#fff7ed] hover:text-[#ea580c]"
          >
            <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Table body */}
      <div className="mt-4 min-w-0 flex-1">
        {loading ? (
          <div className="space-y-3 pt-2" aria-busy="true">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 py-1.5">
                <div className="h-3.5 w-[34%] animate-pulse rounded bg-[#f5f3f0]" />
                <div className="h-4 w-[18%] animate-pulse rounded-full bg-[#f5f3f0]" />
                <div className="h-3.5 w-[18%] animate-pulse rounded bg-[#f5f3f0]" />
                <div className="ml-auto h-2 w-[22%] animate-pulse rounded-full bg-[#f5f3f0]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
        ) : rows.length === 0 ? (
          <div className="flex min-h-[210px] flex-col items-center justify-center rounded-[14px] border border-dashed border-[#e2e8f0] bg-[#faf9f7] px-4 py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff7ed] text-[#f97316]">
              <Route className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <p className="mt-2.5 text-[13.5px] font-semibold text-[#1e293b]">Chưa có dữ liệu tuyến</p>
            <p className="mt-1 max-w-xs text-[12px] text-[#64748b]">
              {activeMetric === 'occupancy'
                ? 'Các tuyến chưa có thông tin tổng ghế để tính tỷ lệ lấp đầy.'
                : 'Dữ liệu xếp hạng tuyến sẽ hiển thị khi có đơn đặt vé.'}
            </p>
          </div>
        ) : (
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-[440px] border-collapse">
              <thead>
                <tr className="border-b border-[#e2e8f0]/80">
                  <th className="pb-2.5 pr-3 text-left text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
                    TUYẾN XE
                  </th>
                  <th className="pb-2.5 px-2 text-left text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
                    TRẠNG THÁI
                  </th>
                  <th className="pb-2.5 px-2 text-right text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
                    CHỈ SỐ
                  </th>
                  <th className="pb-2.5 pl-3 text-left text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
                    HIỆU SUẤT
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-[#f8fafc] last:border-b-0">
                    <td className="py-3 pr-3 align-middle">
                      <p className="max-w-[165px] truncate text-[13.5px] font-bold leading-tight text-[#1e293b] xl:max-w-[185px]" title={row.name}>
                        {row.name}
                      </p>
                      {row.operatorName ? (
                        <p className="mt-0.5 max-w-[165px] truncate text-[11.5px] text-[#64748b] xl:max-w-[185px]">
                          {row.operatorName}
                        </p>
                      ) : null}
                    </td>

                    <td className="whitespace-nowrap px-2 py-3 align-middle">
                      {renderStatusCell(row.status)}
                    </td>

                    <td className="whitespace-nowrap px-2 py-3 text-right align-middle text-[13px] font-bold tabular text-[#1e293b]">
                      {row.displayValue}
                    </td>

                    <td className="py-3 pl-3 align-middle">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-2 w-[88px] overflow-hidden rounded-full bg-[#f5f3f0] xl:w-[100px]"
                          title={`${row.progressPct}%`}
                        >
                          <div
                            className="h-full rounded-full bg-[#f97316] transition-all duration-300"
                            style={{ width: `${row.progressPct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

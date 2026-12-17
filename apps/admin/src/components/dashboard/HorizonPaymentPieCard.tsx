'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { ErrorState } from '@/components/ui';
import { ChartEmpty, ChartSkeleton, formatPercent, type DonutSlice } from '@/components/charts';
import type { ApiFailure } from '@/lib/api';

type PieMode = 'provider' | 'status';

const PIE_PALETTE = ['#f97316', '#fb923c', '#0284c7', '#16a34a', '#cbd5e1'] as const;

export type HorizonPaymentPieCardProps = {
  providerSlices: DonutSlice[];
  bookingStatusSlices: DonutSlice[];
  paymentStatusSlices?: DonutSlice[];
  loading?: boolean;
  error?: ApiFailure | null;
  status?: number | null;
  onRetry?: () => void;
  className?: string;
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function wedgePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

export function HorizonPaymentPieCard({
  providerSlices,
  bookingStatusSlices,
  paymentStatusSlices = [],
  loading = false,
  error = null,
  status = null,
  onRetry,
  className,
}: HorizonPaymentPieCardProps) {
  const [mode, setMode] = useState<PieMode>('provider');
  const [hoverId, setHoverId] = useState<string | null>(null);

  const rawSlices = useMemo(() => {
    if (mode === 'provider') return providerSlices;
    return paymentStatusSlices.length > 0 ? paymentStatusSlices : bookingStatusSlices;
  }, [mode, providerSlices, paymentStatusSlices, bookingStatusSlices]);

  const { segments, total, summarySlices } = useMemo(() => {
    const nonZero = rawSlices.filter((s) => s.value > 0);
    const sum = nonZero.reduce((acc, s) => acc + s.value, 0);
    let cursor = 0;
    const mapped = nonZero.map((slice, idx) => {
      const fraction = sum > 0 ? slice.value / sum : 0;
      const startAngle = cursor;
      const sweep = fraction * 360;
      cursor += sweep;
      return {
        ...slice,
        color: PIE_PALETTE[idx % PIE_PALETTE.length]!,
        startAngle,
        endAngle: cursor,
        pct: formatPercent(slice.value, sum),
      };
    });

    const topCount = mapped.length >= 3 ? 3 : 2;
    return {
      segments: mapped,
      total: sum,
      summarySlices: mapped.slice(0, topCount),
    };
  }, [rawSlices]);

  const hovered = segments.find((s) => s.id === hoverId) ?? null;

  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col justify-between rounded-[20px] border border-border/50 bg-white p-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)] sm:p-6',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-sans text-[16px] font-bold tracking-[-0.02em] text-[#1e293b] sm:text-[17px]">
          Cơ cấu thanh toán
        </h3>

        <div
          role="group"
          aria-label="Chế độ biểu đồ cơ cấu thanh toán"
          className="inline-flex rounded-lg bg-[#f5f3f0] p-0.5"
        >
          {(
            [
              { id: 'provider', label: 'Kênh TT' },
              { id: 'status', label: 'Trạng thái' },
            ] as const
          ).map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setMode(opt.id);
                  setHoverId(null);
                }}
                className={clsx(
                  'rounded-[6px] px-2 py-1 text-[11px] leading-none transition-all duration-[120ms]',
                  active
                    ? 'bg-white font-bold text-[#1e293b] shadow-[0_2px_6px_rgba(15,23,42,0.07)]'
                    : 'font-medium text-[#64748b] hover:text-[#1e293b]'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pie & Signature Floating Summary Card */}
      <div className="mt-3 flex min-w-0 flex-1 flex-col items-center justify-between gap-4">
        {loading ? (
          <ChartSkeleton variant="donut" heightClass="h-[220px]" />
        ) : error ? (
          <div className="w-full">
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          </div>
        ) : total <= 0 ? (
          <div className="w-full">
            <ChartEmpty
              message="Chưa có dữ liệu thanh toán"
              description="Tỷ trọng kênh thanh toán sẽ hiển thị khi có giao dịch phát sinh."
              heightClass="min-h-[210px]"
            />
          </div>
        ) : (
          <>
            <div className="relative flex flex-col items-center justify-center pt-1">
              <svg
                width={148}
                height={148}
                viewBox="0 0 148 148"
                role="img"
                aria-label={
                  mode === 'provider'
                    ? 'Biểu đồ tròn cơ cấu kênh thanh toán'
                    : 'Biểu đồ tròn cơ cấu trạng thái thanh toán'
                }
                className="overflow-visible"
              >
                {segments.length === 1 ? (
                  <circle
                    cx={74}
                    cy={74}
                    r={68}
                    fill={segments[0]!.color}
                    onPointerEnter={() => setHoverId(segments[0]!.id)}
                    onPointerLeave={() => setHoverId(null)}
                    className="cursor-pointer transition-opacity duration-150"
                  />
                ) : (
                  segments.map((seg) => {
                    const isActive = hoverId === seg.id;
                    const dimmed = hoverId !== null && !isActive;
                    return (
                      <path
                        key={seg.id}
                        d={wedgePath(74, 74, isActive ? 71 : 68, seg.startAngle, seg.endAngle)}
                        fill={seg.color}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        opacity={dimmed ? 0.48 : 1}
                        onPointerEnter={() => setHoverId(seg.id)}
                        onPointerLeave={() => setHoverId(null)}
                        className="cursor-pointer transition-all duration-150"
                      />
                    );
                  })
                )}
                {/* Subtle crisp inner center badge when hovering */}
                {hovered ? (
                  <g className="pointer-events-none">
                    <circle cx={74} cy={74} r={30} fill="#ffffff" />
                    <text
                      x={74}
                      y={71}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="800"
                      fill="#1e293b"
                      className="tabular"
                    >
                      {hovered.pct}
                    </text>
                    <text
                      x={74}
                      y={85}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#64748b"
                      className="tabular"
                    >
                      {hovered.value.toLocaleString('vi-VN')} GD
                    </text>
                  </g>
                ) : null}
              </svg>
            </div>

            {/* Horizon signature floating inner summary card */}
            <div className="w-full rounded-[15px] border border-border/40 bg-white px-3 py-3 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
              <div
                className={clsx(
                  'grid divide-x divide-[#e2e8f0]/80',
                  summarySlices.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
                )}
              >
                {summarySlices.map((slice) => {
                  const isActive = hoverId === slice.id;
                  return (
                    <div
                      key={slice.id}
                      onPointerEnter={() => setHoverId(slice.id)}
                      onPointerLeave={() => setHoverId(null)}
                      className={clsx(
                        'flex min-w-0 flex-col items-center px-2 text-center transition-opacity duration-150',
                        hoverId !== null && !isActive ? 'opacity-50' : 'opacity-100'
                      )}
                    >
                      <span className="flex max-w-full items-center gap-1.5">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: slice.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-[11px] font-medium text-[#64748b]" title={slice.label}>
                          {slice.label}
                        </span>
                      </span>
                      <span className="mt-1 text-[17px] font-extrabold leading-tight tabular text-[#1e293b]">
                        {slice.pct}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

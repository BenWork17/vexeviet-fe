'use client';

import { useState } from 'react';
import { clsx } from 'clsx';
import {
  CHART_PALETTE,
  ChartEmpty,
  formatCompactVnd,
  formatFullVnd,
  formatPercent,
} from './chart-utils';

export type DonutSlice = {
  id: string;
  label: string;
  value: number;
  color?: string;
};

export function DonutChart({
  data,
  centerLabel = 'Tổng',
  valueFormat = 'number',
  size = 156,
  strokeWidth = 22,
  selectedId,
  onSelect,
  ariaLabel = 'Biểu đồ tỷ trọng',
  emptyMessage,
  emptyDescription,
}: {
  data: DonutSlice[];
  centerLabel?: string;
  valueFormat?: 'number' | 'vnd';
  size?: number;
  strokeWidth?: number;
  selectedId?: string | null;
  onSelect?: (slice: DonutSlice) => void;
  ariaLabel?: string;
  emptyMessage?: string;
  emptyDescription?: string;
}) {
  const [hoverId, setHoverId] = useState<string | null>(null);

  const nonZero = data.filter((item) => item.value > 0);
  const total = nonZero.reduce((sum, item) => sum + item.value, 0);

  if (total <= 0) {
    return <ChartEmpty message={emptyMessage} description={emptyDescription} />;
  }

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let cumulative = 0;
  const segments = nonZero.map((item, idx) => {
    const fraction = item.value / total;
    const length = fraction * circumference;
    const offset = -cumulative * circumference;
    cumulative += fraction;
    return {
      ...item,
      color: item.color ?? CHART_PALETTE[idx % CHART_PALETTE.length],
      length,
      offset,
      pct: formatPercent(item.value, total),
    };
  });

  const activeSlice =
    segments.find((s) => s.id === hoverId) ??
    segments.find((s) => s.id === selectedId) ??
    null;

  const formatVal = (val: number) =>
    valueFormat === 'vnd' ? formatFullVnd(val) : val.toLocaleString('vi-VN');

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={ariaLabel}
          className="-rotate-90"
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#f5f3f0"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => {
            const isHighlighted = hoverId === seg.id || selectedId === seg.id;
            const dimmed = hoverId !== null && hoverId !== seg.id;
            // Small visual gap between slices when more than one slice exists
            const dashLength = segments.length > 1 ? Math.max(0, seg.length - 1.5) : seg.length;

            return (
              <circle
                key={seg.id}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHighlighted ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={seg.offset}
                className={clsx(
                  'transition-all duration-200',
                  onSelect ? 'cursor-pointer' : undefined
                )}
                opacity={dimmed ? 0.4 : 1}
                onPointerEnter={() => setHoverId(seg.id)}
                onPointerLeave={() => setHoverId(null)}
                onClick={() => onSelect?.(seg)}
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <span className="max-w-full truncate text-[11px] font-medium text-[#64748b]">
            {activeSlice ? activeSlice.label : centerLabel}
          </span>
          <span className="mt-0.5 text-[18px] font-bold leading-tight tabular text-[#1e293b]">
            {activeSlice
              ? valueFormat === 'vnd'
                ? activeSlice.pct
                : activeSlice.value.toLocaleString('vi-VN')
              : valueFormat === 'vnd'
                ? formatCompactVnd(total)
                : total.toLocaleString('vi-VN')}
          </span>
          {activeSlice ? (
            <span className="text-[11px] tabular text-muted">
              {valueFormat === 'vnd' ? formatVal(activeSlice.value) : activeSlice.pct}
            </span>
          ) : null}
        </div>
      </div>

      <ul className="min-w-0 flex-1 space-y-1.5 self-stretch sm:self-center" role="list">
        {segments.map((seg) => {
          const isHighlighted = hoverId === seg.id || selectedId === seg.id;
          const interactive = Boolean(onSelect);
          const rowInner = (
            <>
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span className="truncate text-[13px] text-ink">{seg.label}</span>
              </span>
              <span className="shrink-0 text-right text-[12px] tabular">
                <span className="font-semibold text-ink">{formatVal(seg.value)}</span>
                <span className="ml-1.5 text-muted">{seg.pct}</span>
              </span>
            </>
          );

          return (
            <li
              key={seg.id}
              onPointerEnter={() => setHoverId(seg.id)}
              onPointerLeave={() => setHoverId(null)}
            >
              {interactive ? (
                <button
                  type="button"
                  onClick={() => onSelect?.(seg)}
                  className={clsx(
                    'flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-1.5 text-left transition-colors duration-[120ms]',
                    isHighlighted ? 'bg-[#fff7ed] font-semibold' : 'hover:bg-[#f5f3f0]'
                  )}
                >
                  {rowInner}
                </button>
              ) : (
                <div
                  className={clsx(
                    'flex items-center justify-between gap-3 rounded-xl px-2.5 py-1.5 transition-colors duration-[120ms]',
                    isHighlighted ? 'bg-[#fff7ed]' : 'hover:bg-[#f5f3f0]/70'
                  )}
                >
                  {rowInner}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

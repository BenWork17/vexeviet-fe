'use client';

import { useState } from 'react';
import { clsx } from 'clsx';
import { CHART_PALETTE, ChartEmpty, SEMANTIC_COLORS, formatPercent } from './chart-utils';

/** Semi-circle radial gauge ideal for average ratings (e.g. 0..5★) or completion rates. */
export function RatingGauge({
  value,
  max = 5,
  totalCount,
  label = 'Điểm trung bình',
  unit = '★',
}: {
  value: number;
  max?: number;
  totalCount?: number;
  label?: string;
  unit?: string;
}) {
  const clamped = Math.max(0, Math.min(max, Number.isFinite(value) ? value : 0));
  const ratio = max > 0 ? clamped / max : 0;
  const radius = 60;
  const strokeWidth = 14;
  const halfCircumference = Math.PI * radius;
  const filled = halfCircumference * ratio;

  const toneColor =
    ratio >= 0.8
      ? SEMANTIC_COLORS.positive
      : ratio >= 0.6
        ? SEMANTIC_COLORS.warning
        : ratio > 0
          ? SEMANTIC_COLORS.negative
          : SEMANTIC_COLORS.neutral;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative h-[92px] w-[156px]">
        <svg viewBox="0 0 156 92" className="h-full w-full" role="img" aria-label={`${label}: ${clamped.toFixed(1)}/${max}`}>
          <path
            d="M 18 78 A 60 60 0 0 1 138 78"
            fill="none"
            stroke="var(--raised)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <path
            d="M 18 78 A 60 60 0 0 1 138 78"
            fill="none"
            stroke={toneColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${halfCircumference}`}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center text-center">
          <span className="text-[24px] font-semibold leading-none tabular text-ink">
            {clamped.toFixed(1)}
            <span className="ml-0.5 text-[15px] text-warning">{unit}</span>
          </span>
          <span className="mt-1 text-[11px] text-muted">
            {typeof totalCount === 'number' ? `${totalCount.toLocaleString('vi-VN')} lượt đánh giá` : label}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Proportional segmented bar with hover breakdown (great for ratios, funnels, occupancy). */
export type SegmentedBarItem = {
  id: string;
  label: string;
  value: number;
  color?: string;
};

export function SegmentedProgressBar({
  items,
  unit,
  emptyMessage,
}: {
  items: SegmentedBarItem[];
  unit?: string;
  emptyMessage?: string;
}) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0);

  if (total <= 0) {
    return <ChartEmpty message={emptyMessage} heightClass="min-h-[110px]" />;
  }

  return (
    <div className="space-y-3">
      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-raised"
        role="img"
        aria-label="Thanh phân bổ tỷ lệ"
      >
        {items
          .filter((item) => item.value > 0)
          .map((item, idx) => {
            const pct = (item.value / total) * 100;
            const color = item.color ?? CHART_PALETTE[idx % CHART_PALETTE.length];
            const dimmed = hoverId !== null && hoverId !== item.id;
            return (
              <div
                key={item.id}
                onPointerEnter={() => setHoverId(item.id)}
                onPointerLeave={() => setHoverId(null)}
                className="h-full transition-opacity duration-150 first:rounded-l-full last:rounded-r-full"
                style={{
                  width: `${Math.max(pct, 2)}%`,
                  backgroundColor: color,
                  opacity: dimmed ? 0.35 : 1,
                }}
                title={`${item.label}: ${item.value.toLocaleString('vi-VN')} (${formatPercent(item.value, total)})`}
              />
            );
          })}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((item, idx) => {
          const color = item.color ?? CHART_PALETTE[idx % CHART_PALETTE.length];
          const isHovered = hoverId === item.id;
          return (
            <div
              key={item.id}
              onPointerEnter={() => setHoverId(item.id)}
              onPointerLeave={() => setHoverId(null)}
              className={clsx(
                'rounded-control border border-rule px-2.5 py-2 transition-colors duration-[120ms]',
                isHovered ? 'bg-active' : 'bg-raised/40'
              )}
            >
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                <span className="truncate text-[12px] text-muted">{item.label}</span>
              </div>
              <p className="mt-1 text-[14px] font-semibold tabular text-ink">
                {item.value.toLocaleString('vi-VN')}
                {unit ? <span className="ml-1 text-[11px] font-normal text-muted">{unit}</span> : null}
                <span className="ml-1.5 text-[11px] font-normal text-muted">{formatPercent(item.value, total)}</span>
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Compact inline SVG sparkline for dense metric callouts. */
export function MiniSparkline({
  values,
  color = SEMANTIC_COLORS.accent,
  width = 88,
  height = 28,
}: {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(max - min, 1);
  const pad = 2;

  const points = values
    .map((val, idx) => {
      const x = pad + (idx / (values.length - 1)) * (width - pad * 2);
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="shrink-0">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

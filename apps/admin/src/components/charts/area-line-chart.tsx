'use client';

import { useId, useState } from 'react';
import type { DashboardPoint } from '@/lib/types';
import {
  CHART_PALETTE,
  ChartEmpty,
  clampTooltipPercent,
  computeNiceTicks,
  formatCompactNumber,
  formatCompactVnd,
  formatFullVnd,
  useChartWidth,
} from './chart-utils';

export type AreaSeriesPoint = {
  label: string;
  value: number;
  secondaryValue?: number;
  sublabel?: string;
};

export type AreaLineChartProps = {
  data: AreaSeriesPoint[];
  height?: number;
  color?: string;
  secondaryColor?: string;
  seriesLabel?: string;
  secondarySeriesLabel?: string;
  valueFormat?: 'number' | 'vnd' | 'percent';
  secondaryFormat?: 'number' | 'vnd' | 'percent';
  showArea?: boolean;
  showDots?: boolean;
  ariaLabel?: string;
  emptyMessage?: string;
  emptyDescription?: string;
};

function formatAxisValue(value: number, mode: 'number' | 'vnd' | 'percent'): string {
  if (mode === 'vnd') return formatCompactVnd(value);
  if (mode === 'percent') return `${Math.round(value)}%`;
  return formatCompactNumber(value);
}

function formatTooltipValue(value: number, mode: 'number' | 'vnd' | 'percent'): string {
  if (mode === 'vnd') return formatFullVnd(value);
  if (mode === 'percent') return `${Math.round(value * 10) / 10}%`;
  return value.toLocaleString('vi-VN');
}

export function AreaLineChart({
  data,
  height = 228,
  color = CHART_PALETTE[0],
  secondaryColor = CHART_PALETTE[1],
  seriesLabel = 'Giá trị',
  secondarySeriesLabel,
  valueFormat = 'number',
  secondaryFormat = 'number',
  showArea = true,
  showDots = true,
  ariaLabel = 'Biểu đồ xu hướng',
  emptyMessage,
  emptyDescription,
}: AreaLineChartProps) {
  const gradientId = useId().replace(/:/g, '');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const { ref, width } = useChartWidth(640, 240);

  if (data.length === 0) {
    return <ChartEmpty message={emptyMessage} description={emptyDescription} />;
  }

  const hasSecondary = Boolean(secondarySeriesLabel) && data.some((d) => typeof d.secondaryValue === 'number');
  const padTop = 18;
  const padBottom = 30;
  const padLeft = valueFormat === 'vnd' ? 58 : 44;
  const padRight = hasSecondary ? 44 : 16;

  const plotW = Math.max(40, width - padLeft - padRight);
  const plotH = Math.max(60, height - padTop - padBottom);

  const primaryMax = Math.max(...data.map((d) => d.value), 0);
  const { ceiling, ticks } = computeNiceTicks(primaryMax, 4);

  const secondaryMax = hasSecondary
    ? Math.max(...data.map((d) => d.secondaryValue ?? 0), 0)
    : 1;
  const secondaryScale = computeNiceTicks(secondaryMax, 4);

  const count = data.length;
  const xAt = (index: number) =>
    padLeft + (count === 1 ? plotW / 2 : (index / (count - 1)) * plotW);
  const yPrimary = (value: number) => padTop + plotH - (value / ceiling) * plotH;
  const ySecondary = (value: number) =>
    padTop + plotH - (value / secondaryScale.ceiling) * plotH;

  const linePath = data
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${xAt(index).toFixed(1)} ${yPrimary(point.value).toFixed(1)}`)
    .join(' ');

  const areaPath =
    count > 1
      ? `${linePath} L${xAt(count - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} L${xAt(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const secondaryPath = hasSecondary
    ? data
        .map(
          (point, index) =>
            `${index === 0 ? 'M' : 'L'}${xAt(index).toFixed(1)} ${ySecondary(point.secondaryValue ?? 0).toFixed(1)}`
        )
        .join(' ')
    : '';

  // Keep X labels crisp without overlap even on 14-day or 30-day series
  const maxVisibleLabels = Math.max(3, Math.floor(plotW / 62));
  const labelStride = count > maxVisibleLabels ? Math.ceil(count / maxVisibleLabels) : 1;

  const hovered = hoverIndex !== null ? data[hoverIndex] : null;
  const hoverX = hoverIndex !== null ? xAt(hoverIndex) : 0;
  const tooltipLeftPct = clampTooltipPercent((hoverX / width) * 100, 16, 84);

  return (
    <div className="relative min-w-0 overflow-x-clip select-none" ref={ref}>
      {hasSecondary ? (
        <div className="mb-2 flex flex-wrap items-center gap-4 text-small text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span>{seriesLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: secondaryColor }} />
            <span>{secondarySeriesLabel}</span>
          </span>
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ height }}
        className="w-full overflow-visible"
        role="img"
        aria-label={ariaLabel}
        onPointerLeave={() => setHoverIndex(null)}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || plotW <= 0) return;
          const svgX = ((event.clientX - rect.left) / rect.width) * width;
          if (count === 1) {
            setHoverIndex(0);
            return;
          }
          const ratio = (svgX - padLeft) / plotW;
          const next = Math.max(0, Math.min(count - 1, Math.round(ratio * (count - 1))));
          setHoverIndex(next);
        }}
      >
        <defs>
          <linearGradient id={`area-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((tick, idx) => {
          const yPos = yPrimary(tick);
          return (
            <g key={`y-${idx}-${tick}`}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={yPos}
                y2={yPos}
                stroke="var(--rule)"
                strokeWidth="1"
                strokeDasharray={tick === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={yPos + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--muted)"
                className="tabular"
              >
                {formatAxisValue(tick, valueFormat)}
              </text>
            </g>
          );
        })}

        {hasSecondary
          ? secondaryScale.ticks.map((tick, idx) => {
              const yPos = ySecondary(tick);
              return (
                <text
                  key={`yr-${idx}-${tick}`}
                  x={width - padRight + 8}
                  y={yPos + 4}
                  textAnchor="start"
                  fontSize="11"
                  fill={secondaryColor}
                  opacity={0.8}
                  className="tabular"
                >
                  {formatAxisValue(tick, secondaryFormat)}
                </text>
              );
            })
          : null}

        {data.map((point, index) => {
          const showLabel = index === 0 || index === count - 1 || index % labelStride === 0;
          if (!showLabel) return null;
          return (
            <text
              key={`x-${index}-${point.label}`}
              x={xAt(index)}
              y={height - 8}
              textAnchor={index === 0 ? 'start' : index === count - 1 ? 'end' : 'middle'}
              fontSize="11"
              fill="var(--muted)"
              className="tabular"
            >
              {point.label}
            </text>
          );
        })}

        {showArea && areaPath ? <path d={areaPath} fill={`url(#area-${gradientId})`} /> : null}

        {count > 1 ? (
          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}

        {hasSecondary && count > 1 ? (
          <path
            d={secondaryPath}
            fill="none"
            stroke={secondaryColor}
            strokeWidth="2"
            strokeDasharray="4 3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}

        {showDots && count <= 20
          ? data.map((point, index) => (
              <circle
                key={`dot-${index}`}
                cx={xAt(index)}
                cy={yPrimary(point.value)}
                r={hoverIndex === index ? 4.5 : count === 1 ? 5 : 2.75}
                fill={hoverIndex === index ? color : 'var(--sheet)'}
                stroke={color}
                strokeWidth="2"
              />
            ))
          : null}

        {hoverIndex !== null && hovered ? (
          <g>
            <line
              x1={hoverX}
              x2={hoverX}
              y1={padTop}
              y2={padTop + plotH}
              stroke="var(--control)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={hoverX}
              cy={yPrimary(hovered.value)}
              r="5"
              fill={color}
              stroke="var(--sheet)"
              strokeWidth="2"
            />
            {hasSecondary && typeof hovered.secondaryValue === 'number' ? (
              <circle
                cx={hoverX}
                cy={ySecondary(hovered.secondaryValue)}
                r="4.5"
                fill={secondaryColor}
                stroke="var(--sheet)"
                strokeWidth="2"
              />
            ) : null}
          </g>
        ) : null}
      </svg>

      {hoverIndex !== null && hovered ? (
        <div
          className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded-control border border-border bg-sheet px-2.5 py-1.5 text-small shadow-sm"
          style={{ left: `${tooltipLeftPct}%` }}
        >
          <p className="font-semibold text-ink">
            {hovered.label}
            {hovered.sublabel ? <span className="ml-1 font-normal text-muted">· {hovered.sublabel}</span> : null}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-ink">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-muted">{seriesLabel}:</span>
            <span className="font-semibold tabular">{formatTooltipValue(hovered.value, valueFormat)}</span>
          </p>
          {hasSecondary && typeof hovered.secondaryValue === 'number' ? (
            <p className="mt-0.5 flex items-center gap-1.5 text-ink">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: secondaryColor }} />
              <span className="text-muted">{secondarySeriesLabel}:</span>
              <span className="font-semibold tabular">
                {formatTooltipValue(hovered.secondaryValue, secondaryFormat)}
              </span>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Backward-compatible wrapper preserving the original `LineChart` signature. */
export function LineChart({
  data,
  valueFormat = 'vnd',
  seriesLabel = 'Doanh thu',
}: {
  data: DashboardPoint[];
  valueFormat?: 'number' | 'vnd' | 'percent';
  seriesLabel?: string;
}) {
  return (
    <AreaLineChart
      data={data}
      valueFormat={valueFormat}
      seriesLabel={seriesLabel}
      ariaLabel="Biểu đồ doanh thu theo ngày"
    />
  );
}

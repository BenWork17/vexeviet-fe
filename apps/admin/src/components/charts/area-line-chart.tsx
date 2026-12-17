'use client';

import { useId, useState } from 'react';
import type { DashboardPoint } from '@/lib/types';
import {
  CHART_PALETTE,
  ChartEmpty,
  clampTooltipPercent,
  computeNiceTicks,
  computeSmoothPath,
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
  smooth?: boolean;
  minimalGrid?: boolean;
  secondarySolid?: boolean;
  calloutBadge?: boolean;
  defaultActiveIndex?: number | null;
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

function formatBadgeValue(value: number, mode: 'number' | 'vnd' | 'percent'): string {
  if (mode === 'vnd') return formatCompactVnd(value);
  if (mode === 'percent') return `${Math.round(value * 10) / 10}%`;
  return value.toLocaleString('vi-VN');
}

export function AreaLineChart({
  data,
  height = 228,
  color = CHART_PALETTE[0],
  secondaryColor = CHART_PALETTE[2],
  seriesLabel = 'Giá trị',
  secondarySeriesLabel,
  valueFormat = 'number',
  secondaryFormat = 'number',
  showArea = true,
  showDots = true,
  smooth = true,
  minimalGrid = false,
  secondarySolid = false,
  calloutBadge = true,
  defaultActiveIndex = null,
  ariaLabel = 'Biểu đồ xu hướng',
  emptyMessage,
  emptyDescription,
}: AreaLineChartProps) {
  const gradientId = useId().replace(/:/g, '');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const { ref, width } = useChartWidth(640, 220);

  if (data.length === 0) {
    return <ChartEmpty message={emptyMessage} description={emptyDescription} />;
  }

  const hasSecondary = Boolean(secondarySeriesLabel) && data.some((d) => typeof d.secondaryValue === 'number');
  const padTop = calloutBadge ? 34 : 18;
  const padBottom = 28;
  const padLeft = minimalGrid ? 14 : valueFormat === 'vnd' ? 56 : 42;
  const padRight = minimalGrid ? 14 : hasSecondary ? 42 : 16;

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

  const primaryPoints = data.map((point, index) => ({
    x: xAt(index),
    y: yPrimary(point.value),
  }));

  const secondaryPoints = hasSecondary
    ? data.map((point, index) => ({
        x: xAt(index),
        y: ySecondary(point.secondaryValue ?? 0),
      }))
    : [];

  const linePath = smooth
    ? computeSmoothPath(primaryPoints, padTop, padTop + plotH)
    : primaryPoints
        .map((pt, index) => `${index === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' ');

  const areaPath =
    count > 1
      ? `${linePath} L${xAt(count - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} L${xAt(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const secondaryPath = hasSecondary
    ? smooth
      ? computeSmoothPath(secondaryPoints, padTop, padTop + plotH)
      : secondaryPoints
          .map((pt, index) => `${index === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
          .join(' ')
    : '';

  const maxVisibleLabels = Math.max(3, Math.floor(plotW / 58));
  const labelStride = count > maxVisibleLabels ? Math.ceil(count / maxVisibleLabels) : 1;

  const safeDefaultIndex =
    defaultActiveIndex !== null && defaultActiveIndex >= 0 && defaultActiveIndex < count
      ? defaultActiveIndex
      : null;
  const activeIndex = hoverIndex !== null ? hoverIndex : safeDefaultIndex;
  const activePoint = activeIndex !== null ? data[activeIndex] : null;
  const activeX = activeIndex !== null ? xAt(activeIndex) : 0;
  const activeY = activePoint ? yPrimary(activePoint.value) : 0;
  const tooltipLeftPct = clampTooltipPercent((activeX / width) * 100, 14, 86);
  const isPointerHovering = hoverIndex !== null;

  return (
    <div className="relative min-w-0 overflow-x-clip select-none" ref={ref}>
      {hasSecondary && !minimalGrid ? (
        <div className="mb-2 flex flex-wrap items-center gap-4 text-[12px] text-[#64748b]">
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
          <filter id={`glow-${gradientId}`} x="-10%" y="-25%" width="120%" height="170%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor={color} floodOpacity="0.22" />
          </filter>
        </defs>

        {!minimalGrid
          ? ticks.map((tick, idx) => {
              const yPos = yPrimary(tick);
              return (
                <g key={`y-${idx}-${tick}`}>
                  <line
                    x1={padLeft}
                    x2={width - padRight}
                    y1={yPos}
                    y2={yPos}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                    strokeDasharray={tick === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 8}
                    y={yPos + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#64748b"
                    className="tabular"
                  >
                    {formatAxisValue(tick, valueFormat)}
                  </text>
                </g>
              );
            })
          : null}

        {hasSecondary && !minimalGrid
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
                  opacity={0.85}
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
          const isCurrent = activeIndex === index;
          return (
            <text
              key={`x-${index}-${point.label}`}
              x={xAt(index)}
              y={height - 6}
              textAnchor={index === 0 ? 'start' : index === count - 1 ? 'end' : 'middle'}
              fontSize="11"
              fontWeight={isCurrent ? 700 : 500}
              fill={isCurrent ? '#1e293b' : '#94a3b8'}
              className="tabular"
            >
              {point.label}
            </text>
          );
        })}

        {showArea && areaPath ? <path d={areaPath} fill={`url(#area-${gradientId})`} /> : null}

        {hasSecondary && count > 1 ? (
          <path
            d={secondaryPath}
            fill="none"
            stroke={secondaryColor}
            strokeWidth={secondarySolid ? 2.5 : 2}
            strokeDasharray={secondarySolid ? undefined : '4 3'}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={secondarySolid ? 0.85 : 0.9}
          />
        ) : null}

        {count > 1 ? (
          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth={minimalGrid ? 3 : 2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            filter={minimalGrid ? `url(#glow-${gradientId})` : undefined}
          />
        ) : null}

        {showDots && !minimalGrid && count <= 20
          ? data.map((point, index) => (
              <circle
                key={`dot-${index}`}
                cx={xAt(index)}
                cy={yPrimary(point.value)}
                r={activeIndex === index ? 5 : count === 1 ? 5 : 2.75}
                fill="#ffffff"
                stroke={color}
                strokeWidth={activeIndex === index ? 3 : 2}
              />
            ))
          : null}

        {activeIndex !== null && activePoint ? (
          <g>
            {isPointerHovering ? (
              <line
                x1={activeX}
                x2={activeX}
                y1={padTop}
                y2={padTop + plotH}
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            ) : null}
            {hasSecondary && typeof activePoint.secondaryValue === 'number' ? (
              <circle
                cx={activeX}
                cy={ySecondary(activePoint.secondaryValue)}
                r="4.5"
                fill="#ffffff"
                stroke={secondaryColor}
                strokeWidth="2.75"
              />
            ) : null}
            <circle
              cx={activeX}
              cy={activeY}
              r="6"
              fill="#ffffff"
              stroke={color}
              strokeWidth="3.5"
            />
          </g>
        ) : null}
      </svg>

      {activeIndex !== null && activePoint ? (
        calloutBadge && !isPointerHovering ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2"
            style={{
              left: `${tooltipLeftPct}%`,
              top: `${Math.max(0, activeY - 34)}px`,
            }}
          >
            <div className="relative rounded-lg bg-[#f97316] px-2.5 py-1 text-[11px] font-bold leading-none text-white tabular shadow-[0_6px_16px_rgba(249,115,22,0.32)]">
              {formatBadgeValue(activePoint.value, valueFormat)}
              <span
                aria-hidden="true"
                className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#f97316]"
              />
            </div>
          </div>
        ) : calloutBadge && isPointerHovering && !hasSecondary && !activePoint.sublabel ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2"
            style={{
              left: `${tooltipLeftPct}%`,
              top: `${Math.max(0, activeY - 38)}px`,
            }}
          >
            <div className="relative rounded-lg bg-[#f97316] px-2.5 py-1 text-[11px] font-bold leading-tight text-white tabular shadow-[0_8px_18px_rgba(249,115,22,0.35)] whitespace-nowrap">
              <span className="opacity-85">{activePoint.label} · </span>
              {formatTooltipValue(activePoint.value, valueFormat)}
              <span
                aria-hidden="true"
                className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#f97316]"
              />
            </div>
          </div>
        ) : (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] shadow-[0_12px_28px_rgba(15,23,42,0.12)]"
            style={{ left: `${tooltipLeftPct}%` }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#1e293b]">{activePoint.label}</span>
              <span className="rounded-md bg-[#f97316] px-1.5 py-0.5 text-[10.5px] font-bold leading-none text-white tabular">
                {formatBadgeValue(activePoint.value, valueFormat)}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[#1e293b]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-[#64748b]">{seriesLabel}:</span>
              <span className="font-semibold tabular">{formatTooltipValue(activePoint.value, valueFormat)}</span>
            </p>
            {hasSecondary && typeof activePoint.secondaryValue === 'number' ? (
              <p className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[#1e293b]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: secondaryColor }} />
                <span className="text-[#64748b]">{secondarySeriesLabel}:</span>
                <span className="font-semibold tabular">
                  {formatTooltipValue(activePoint.secondaryValue, secondaryFormat)}
                </span>
              </p>
            ) : null}
            {activePoint.sublabel ? (
              <p className="mt-0.5 text-[11px] text-[#64748b]">{activePoint.sublabel}</p>
            ) : null}
          </div>
        )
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

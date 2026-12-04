'use client';

import { useState } from 'react';
import {
  ChartEmpty,
  clampTooltipPercent,
  computeNiceTicks,
  formatCompactNumber,
  formatCompactVnd,
  formatFullVnd,
  useChartWidth,
} from './chart-utils';

export type VerticalBarDatum = {
  id?: string;
  label: string;
  sublabel?: string;
  values: Record<string, number>;
  color?: string;
};

export type VerticalBarSeries = {
  key: string;
  label: string;
  color: string;
};

export function VerticalBarChart({
  data,
  series,
  mode = 'grouped',
  height = 220,
  valueFormat = 'number',
  showTopValues = false,
  onSelect,
  ariaLabel = 'Biểu đồ cột',
  emptyMessage,
  emptyDescription,
}: {
  data: VerticalBarDatum[];
  series: VerticalBarSeries[];
  mode?: 'grouped' | 'stacked';
  height?: number;
  valueFormat?: 'number' | 'vnd' | 'percent';
  showTopValues?: boolean;
  onSelect?: (datum: VerticalBarDatum) => void;
  ariaLabel?: string;
  emptyMessage?: string;
  emptyDescription?: string;
}) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const { ref, width } = useChartWidth(560, 240);

  if (data.length === 0 || series.length === 0) {
    return <ChartEmpty message={emptyMessage} description={emptyDescription} />;
  }

  const padTop = showTopValues ? 24 : 16;
  const padBottom = 34;
  const padLeft = valueFormat === 'vnd' ? 58 : 42;
  const padRight = 12;

  const plotW = Math.max(40, width - padLeft - padRight);
  const plotH = Math.max(60, height - padTop - padBottom);

  const rawMax = Math.max(
    ...data.map((row) =>
      mode === 'stacked'
        ? series.reduce((sum, s) => sum + Math.max(0, row.values[s.key] ?? 0), 0)
        : Math.max(...series.map((s) => Math.max(0, row.values[s.key] ?? 0)), 0)
    ),
    0
  );

  const { ceiling, ticks } = computeNiceTicks(rawMax, 4);
  const yAt = (value: number) => padTop + plotH - (value / ceiling) * plotH;

  const slotW = plotW / data.length;
  const maxGroupW = Math.min(48, Math.max(12, slotW * 0.68));
  const innerGap = mode === 'grouped' && series.length > 1 ? 3 : 0;
  const barW =
    mode === 'grouped'
      ? Math.max(6, (maxGroupW - innerGap * (series.length - 1)) / series.length)
      : maxGroupW;

  const formatAxis = (val: number) => {
    if (valueFormat === 'vnd') return formatCompactVnd(val);
    if (valueFormat === 'percent') return `${Math.round(val)}%`;
    return formatCompactNumber(val);
  };

  const formatTip = (val: number) => {
    if (valueFormat === 'vnd') return formatFullVnd(val);
    if (valueFormat === 'percent') return `${Math.round(val)}%`;
    return val.toLocaleString('vi-VN');
  };

  const maxVisibleLabels = Math.max(3, Math.floor(plotW / 56));
  const labelStride = data.length > maxVisibleLabels ? Math.ceil(data.length / maxVisibleLabels) : 1;

  const hovered = hoverIndex !== null ? data[hoverIndex] : null;
  const hoverCenterX = hoverIndex !== null ? padLeft + slotW * (hoverIndex + 0.5) : 0;
  const tooltipLeftPct = clampTooltipPercent((hoverCenterX / width) * 100, 16, 84);

  return (
    <div className="relative min-w-0 overflow-x-clip select-none" ref={ref}>
      {series.length > 1 ? (
        <div className="mb-2 flex flex-wrap items-center gap-3.5 text-small text-muted">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: s.color }} />
              <span>{s.label}</span>
            </span>
          ))}
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ height }}
        className="w-full overflow-visible"
        role="img"
        aria-label={ariaLabel}
        onPointerLeave={() => setHoverIndex(null)}
      >
        {ticks.map((tick, idx) => {
          const yPos = yAt(tick);
          return (
            <g key={`yt-${idx}-${tick}`}>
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
                {formatAxis(tick)}
              </text>
            </g>
          );
        })}

        {data.map((datum, idx) => {
          const slotLeft = padLeft + idx * slotW;
          const centerX = slotLeft + slotW / 2;
          const groupLeft =
            centerX -
            (mode === 'grouped'
              ? (barW * series.length + innerGap * (series.length - 1)) / 2
              : barW / 2);
          const isHovered = hoverIndex === idx;
          const showLabel = idx === 0 || idx === data.length - 1 || idx % labelStride === 0;
          const shortLabel =
            datum.label.length > 12 && data.length > 5 ? `${datum.label.slice(0, 10)}…` : datum.label;

          let stackedCursor = 0;

          return (
            <g
              key={datum.id ?? `${idx}-${datum.label}`}
              className={onSelect ? 'cursor-pointer' : undefined}
              onPointerEnter={() => setHoverIndex(idx)}
              onClick={() => onSelect?.(datum)}
            >
              <rect
                x={slotLeft}
                y={padTop}
                width={slotW}
                height={plotH}
                fill={isHovered ? 'var(--active)' : 'transparent'}
                opacity={isHovered ? 0.55 : 0}
                rx="4"
              />

              {mode === 'grouped'
                ? series.map((s, sIdx) => {
                    const value = Math.max(0, datum.values[s.key] ?? 0);
                    const yTop = yAt(value);
                    const h = Math.max(value > 0 ? 2 : 0, padTop + plotH - yTop);
                    const xPos = groupLeft + sIdx * (barW + innerGap);
                    const fill = series.length === 1 && datum.color ? datum.color : s.color;

                    return (
                      <g key={s.key}>
                        <rect
                          x={xPos}
                          y={padTop + plotH - h}
                          width={barW}
                          height={h}
                          fill={fill}
                          rx="3"
                          opacity={hoverIndex !== null && !isHovered ? 0.65 : 1}
                        />
                        {showTopValues && series.length === 1 && value > 0 ? (
                          <text
                            x={xPos + barW / 2}
                            y={padTop + plotH - h - 5}
                            textAnchor="middle"
                            fontSize="10.5"
                            fill="var(--muted)"
                            className="tabular"
                          >
                            {formatAxis(value)}
                          </text>
                        ) : null}
                      </g>
                    );
                  })
                : series.map((s) => {
                    const value = Math.max(0, datum.values[s.key] ?? 0);
                    const yBottom = yAt(stackedCursor);
                    stackedCursor += value;
                    const yTop = yAt(stackedCursor);
                    const h = Math.max(value > 0 ? 1.5 : 0, yBottom - yTop);

                    return (
                      <rect
                        key={s.key}
                        x={groupLeft}
                        y={yTop}
                        width={barW}
                        height={h}
                        fill={s.color}
                        rx="2"
                        opacity={hoverIndex !== null && !isHovered ? 0.65 : 1}
                      />
                    );
                  })}

              {showLabel ? (
                <text
                  x={centerX}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fill={isHovered ? 'var(--ink)' : 'var(--muted)'}
                  fontWeight={isHovered ? 600 : 400}
                >
                  {shortLabel}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>

      {hoverIndex !== null && hovered ? (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-control border border-border bg-sheet px-2.5 py-1.5 text-small shadow-sm"
          style={{ left: `${tooltipLeftPct}%` }}
        >
          <p className="font-semibold text-ink">
            {hovered.label}
            {hovered.sublabel ? <span className="ml-1 font-normal text-muted">· {hovered.sublabel}</span> : null}
          </p>
          <div className="mt-1 space-y-0.5">
            {series.map((s) => {
              const fill = series.length === 1 && hovered.color ? hovered.color : s.color;
              return (
                <p key={s.key} className="flex items-center gap-1.5 text-ink">
                  <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: fill }} />
                  <span className="text-muted">{s.label}:</span>
                  <span className="font-semibold tabular">{formatTip(hovered.values[s.key] ?? 0)}</span>
                </p>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

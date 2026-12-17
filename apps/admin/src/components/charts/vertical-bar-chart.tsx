'use client';

import { useId, useState } from 'react';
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

export type VerticalBarVariant = 'default' | 'horizon-pill' | 'horizon-stacked';

export function VerticalBarChart({
  data,
  series,
  mode = 'grouped',
  variant = 'default',
  showTracks = false,
  minimalGrid = false,
  barWidth,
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
  variant?: VerticalBarVariant;
  showTracks?: boolean;
  minimalGrid?: boolean;
  barWidth?: number;
  height?: number;
  valueFormat?: 'number' | 'vnd' | 'percent';
  showTopValues?: boolean;
  onSelect?: (datum: VerticalBarDatum) => void;
  ariaLabel?: string;
  emptyMessage?: string;
  emptyDescription?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const { ref, width } = useChartWidth(560, 200);

  if (data.length === 0 || series.length === 0) {
    return <ChartEmpty message={emptyMessage} description={emptyDescription} />;
  }

  const effectiveMode = variant === 'horizon-stacked' ? 'stacked' : mode;
  const isHorizon = variant === 'horizon-pill' || variant === 'horizon-stacked';
  const renderTracks = showTracks || variant === 'horizon-stacked';

  const padTop = showTopValues ? 24 : 14;
  const padBottom = 30;
  const padLeft = minimalGrid ? 8 : valueFormat === 'vnd' ? 56 : 40;
  const padRight = minimalGrid ? 8 : 12;

  const plotW = Math.max(40, width - padLeft - padRight);
  const plotH = Math.max(60, height - padTop - padBottom);

  const rawMax = Math.max(
    ...data.map((row) =>
      effectiveMode === 'stacked'
        ? series.reduce((sum, s) => sum + Math.max(0, row.values[s.key] ?? 0), 0)
        : Math.max(...series.map((s) => Math.max(0, row.values[s.key] ?? 0)), 0)
    ),
    0
  );

  const { ceiling, ticks } = computeNiceTicks(rawMax, 4);
  const yAt = (value: number) => padTop + plotH - (value / ceiling) * plotH;

  const slotW = plotW / data.length;
  const defaultGroupW = isHorizon
    ? Math.min(barWidth ?? 14, Math.max(8, slotW * 0.5))
    : Math.min(barWidth ?? 44, Math.max(12, slotW * 0.64));
  const innerGap = effectiveMode === 'grouped' && series.length > 1 ? 3 : 0;
  const computedBarW =
    effectiveMode === 'grouped'
      ? Math.max(6, (defaultGroupW - innerGap * (series.length - 1)) / series.length)
      : defaultGroupW;
  const capRadius = isHorizon ? Math.min(7, computedBarW / 2) : Math.min(6, computedBarW / 3);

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

  const maxVisibleLabels = Math.max(4, Math.floor(plotW / 44));
  const labelStride = data.length > maxVisibleLabels ? Math.ceil(data.length / maxVisibleLabels) : 1;

  const hovered = hoverIndex !== null ? data[hoverIndex] : null;
  const hoverCenterX = hoverIndex !== null ? padLeft + slotW * (hoverIndex + 0.5) : 0;
  const tooltipLeftPct = clampTooltipPercent((hoverCenterX / width) * 100, 16, 84);

  const topCapPath = (x: number, y: number, w: number, h: number, r: number) => {
    if (h <= 0) return '';
    const rad = Math.min(r, w / 2, h);
    return [
      `M${x.toFixed(1)} ${(y + h).toFixed(1)}`,
      `L${x.toFixed(1)} ${(y + rad).toFixed(1)}`,
      `Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + rad).toFixed(1)} ${y.toFixed(1)}`,
      `L${(x + w - rad).toFixed(1)} ${y.toFixed(1)}`,
      `Q${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + rad).toFixed(1)}`,
      `L${(x + w).toFixed(1)} ${(y + h).toFixed(1)}`,
      'Z',
    ].join(' ');
  };

  return (
    <div className="relative min-w-0 overflow-x-clip select-none" ref={ref}>
      {series.length > 1 && !minimalGrid ? (
        <div className="mb-2 flex flex-wrap items-center gap-3.5 text-[12px] text-[#64748b]">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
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
        <defs>
          <linearGradient id={`hpill-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f97316" stopOpacity="1" />
            <stop offset="72%" stopColor="#fb923c" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#fdba74" stopOpacity="0.28" />
          </linearGradient>
          {variant === 'horizon-stacked'
            ? data.map((_, idx) => {
                const centerX = padLeft + idx * slotW + slotW / 2;
                const barLeft = centerX - computedBarW / 2;
                return (
                  <clipPath key={`clip-${idx}`} id={`hstack-${uid}-${idx}`}>
                    <rect
                      x={barLeft}
                      y={padTop}
                      width={computedBarW}
                      height={plotH}
                      rx={capRadius}
                      ry={capRadius}
                    />
                  </clipPath>
                );
              })
            : null}
        </defs>

        {!minimalGrid
          ? ticks.map((tick, idx) => {
              const yPos = yAt(tick);
              return (
                <g key={`yt-${idx}-${tick}`}>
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
                    {formatAxis(tick)}
                  </text>
                </g>
              );
            })
          : null}

        {data.map((datum, idx) => {
          const slotLeft = padLeft + idx * slotW;
          const centerX = slotLeft + slotW / 2;
          const groupLeft =
            centerX -
            (effectiveMode === 'grouped'
              ? (computedBarW * series.length + innerGap * (series.length - 1)) / 2
              : computedBarW / 2);
          const isHovered = hoverIndex === idx;
          const showLabel = idx === 0 || idx === data.length - 1 || idx % labelStride === 0;
          const shortLabel =
            datum.label.length > 10 && data.length > 5 ? `${datum.label.slice(0, 8)}…` : datum.label;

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
                fill={isHovered ? '#fff7ed' : 'transparent'}
                opacity={isHovered ? 0.65 : 0}
                rx="8"
              />

              {renderTracks ? (
                <rect
                  x={groupLeft}
                  y={padTop}
                  width={computedBarW}
                  height={plotH}
                  fill="#f5f3f0"
                  rx={capRadius}
                  ry={capRadius}
                />
              ) : null}

              {effectiveMode === 'grouped' ? (
                series.map((s, sIdx) => {
                  const value = Math.max(0, datum.values[s.key] ?? 0);
                  const yTop = yAt(value);
                  const h = Math.max(value > 0 ? 4 : 0, padTop + plotH - yTop);
                  const xPos = groupLeft + sIdx * (computedBarW + innerGap);
                  const fill =
                    variant === 'horizon-pill' && !datum.color
                      ? `url(#hpill-${uid})`
                      : series.length === 1 && datum.color
                        ? datum.color
                        : s.color;

                  return (
                    <g key={s.key}>
                      {h > 0 ? (
                        <path
                          d={topCapPath(xPos, padTop + plotH - h, computedBarW, h, capRadius)}
                          fill={fill}
                          opacity={hoverIndex !== null && !isHovered ? 0.55 : 1}
                        />
                      ) : null}
                      {showTopValues && series.length === 1 && value > 0 ? (
                        <text
                          x={xPos + computedBarW / 2}
                          y={padTop + plotH - h - 5}
                          textAnchor="middle"
                          fontSize="10.5"
                          fill="#64748b"
                          className="tabular"
                        >
                          {formatAxis(value)}
                        </text>
                      ) : null}
                    </g>
                  );
                })
              ) : (
                <g clipPath={variant === 'horizon-stacked' ? `url(#hstack-${uid}-${idx})` : undefined}>
                  {series.map((s, sIdx) => {
                    const value = Math.max(0, datum.values[s.key] ?? 0);
                    const yBottom = yAt(stackedCursor);
                    stackedCursor += value;
                    const yTop = yAt(stackedCursor);
                    const h = Math.max(value > 0 ? 2 : 0, yBottom - yTop);
                    if (h <= 0) return null;

                    const isTopSegment =
                      sIdx === series.length - 1 ||
                      series.slice(sIdx + 1).every((next) => (datum.values[next.key] ?? 0) <= 0);

                    return isTopSegment ? (
                      <path
                        key={s.key}
                        d={topCapPath(groupLeft, yTop, computedBarW, h, capRadius)}
                        fill={s.color}
                        opacity={hoverIndex !== null && !isHovered ? 0.55 : 1}
                      />
                    ) : (
                      <rect
                        key={s.key}
                        x={groupLeft}
                        y={yTop}
                        width={computedBarW}
                        height={h}
                        fill={s.color}
                        opacity={hoverIndex !== null && !isHovered ? 0.55 : 1}
                      />
                    );
                  })}
                </g>
              )}

              {showLabel ? (
                <text
                  x={centerX}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fill={isHovered ? '#1e293b' : '#94a3b8'}
                  fontWeight={isHovered ? 700 : 600}
                  className="tabular"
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
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] shadow-[0_12px_28px_rgba(15,23,42,0.12)]"
          style={{ left: `${tooltipLeftPct}%` }}
        >
          <p className="whitespace-nowrap font-bold text-[#1e293b]">
            {hovered.label}
            {hovered.sublabel ? <span className="ml-1 font-normal text-[#64748b]">· {hovered.sublabel}</span> : null}
          </p>
          <div className="mt-1 space-y-0.5">
            {series.map((s) => {
              const fill = series.length === 1 && hovered.color ? hovered.color : s.color;
              return (
                <p key={s.key} className="flex items-center gap-1.5 whitespace-nowrap text-[#1e293b]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: fill }} />
                  <span className="text-[#64748b]">{s.label}:</span>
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

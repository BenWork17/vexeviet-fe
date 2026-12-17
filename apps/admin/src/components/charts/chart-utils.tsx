'use client';

import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { BarChart3 } from 'lucide-react';

/**
 * VeXeViet main-web harmonized chart palette for Horizon UI cards on `#ffffff`.
 * High-contrast warm/cool separation without purple or muted brown tones.
 */
export const CHART_PALETTE = [
  '#f97316', // VeXeViet orange primary
  '#fb923c', // soft orange
  '#0284c7', // info sky
  '#16a34a', // positive emerald
  '#d97706', // warning amber
  '#dc2626', // error crimson
  '#ea580c', // deep orange
  '#0d9488', // crisp teal
  '#64748b', // slate muted
] as const;

export const SEMANTIC_COLORS = {
  positive: '#16a34a',
  warning: '#d97706',
  negative: '#dc2626',
  info: '#0284c7',
  accent: '#f97316',
  accentDeep: '#ea580c',
  accentSoft: '#fb923c',
  accentApricot: '#fdba74',
  neutral: '#64748b',
  olive: '#16a34a',
  teal: '#0d9488',
  plum: '#ea580c',
} as const;

export function useChartWidth(fallback = 520, minWidth = 220) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const next = Math.round(node.getBoundingClientRect().width);
      if (next > 0) setWidth(Math.max(minWidth, next));
    };
    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        const next = Math.round(entry.contentRect.width);
        if (next > 0) setWidth(Math.max(minWidth, next));
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [minWidth]);

  return { ref, width };
}

/**
 * Generates clean, deduplicated Y-axis tick values from 0 to a rounded ceiling.
 * Avoids duplicate React keys when `max` is small (e.g., 1 or 2).
 */
export function computeNiceTicks(max: number, targetCount = 4): { ceiling: number; ticks: number[] } {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 1;
  const intervals = Math.max(1, targetCount - 1);
  const rawStep = safeMax / intervals;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const residual = rawStep / magnitude;

  let niceFraction = 1;
  if (residual <= 1) niceFraction = 1;
  else if (residual <= 2) niceFraction = 2;
  else if (residual <= 2.5) niceFraction = 2.5;
  else if (residual <= 5) niceFraction = 5;
  else niceFraction = 10;

  const step = Math.max(1, niceFraction * magnitude);
  const ceiling = Math.max(step, Math.ceil(safeMax / step) * step);
  const count = Math.min(6, Math.max(2, Math.round(ceiling / step) + 1));

  const ticks: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const val = Math.round((ceiling / (count - 1)) * index);
    if (ticks.length === 0 || ticks[ticks.length - 1] !== val) {
      ticks.push(val);
    }
  }
  return { ceiling, ticks };
}

/**
 * Monotone cubic Hermite spline (Fritsch-Carlson) converted to SVG cubic Bezier commands.
 * Passes smoothly through every data point without overshooting below baseline.
 */
export function computeSmoothPath(
  points: Array<{ x: number; y: number }>,
  minY?: number,
  maxY?: number
): string {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) return `M${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`;
  if (n === 2) {
    return `M${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)} L${points[1]!.x.toFixed(1)} ${points[1]!.y.toFixed(1)}`;
  }

  const clampY = (val: number) => {
    let next = val;
    if (typeof minY === 'number') next = Math.max(minY, next);
    if (typeof maxY === 'number') next = Math.min(maxY, next);
    return next;
  };

  const dx: number[] = [];
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const stepX = points[i + 1]!.x - points[i]!.x;
    dx.push(stepX);
    slopes.push(stepX === 0 ? 0 : (points[i + 1]!.y - points[i]!.y) / stepX);
  }

  const tangents: number[] = new Array(n).fill(0);
  tangents[0] = slopes[0] ?? 0;
  tangents[n - 1] = slopes[n - 2] ?? 0;

  for (let i = 1; i < n - 1; i += 1) {
    const prev = slopes[i - 1] ?? 0;
    const next = slopes[i] ?? 0;
    tangents[i] = prev * next <= 0 ? 0 : (prev + next) / 2;
  }

  for (let i = 0; i < n - 1; i += 1) {
    const delta = slopes[i] ?? 0;
    if (delta === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = (tangents[i] ?? 0) / delta;
      const b = (tangents[i + 1] ?? 0) / delta;
      const sumSq = a * a + b * b;
      if (sumSq > 9) {
        const tau = 3 / Math.sqrt(sumSq);
        tangents[i] = tau * a * delta;
        tangents[i + 1] = tau * b * delta;
      }
    }
  }

  const parts: string[] = [`M${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`];
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = points[i]!;
    const p1 = points[i + 1]!;
    const h = dx[i] ?? 0;
    const cp1x = p0.x + h / 3;
    const cp1y = clampY(p0.y + ((tangents[i] ?? 0) * h) / 3);
    const cp2x = p1.x - h / 3;
    const cp2y = clampY(p1.y - ((tangents[i + 1] ?? 0) * h) / 3);
    parts.push(
      `C${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
    );
  }
  return parts.join(' ');
}

/**
 * Compares the daily average of the second half vs the first half of a series.
 * Returns percentage change rounded to 1 decimal, or `null` when insufficient data.
 */
export function computeTrendDeltaPercent(values: number[]): number | null {
  if (values.length < 2) return null;
  const mid = Math.floor(values.length / 2);
  const firstSlice = values.slice(0, mid);
  const secondSlice = values.slice(mid);
  if (firstSlice.length === 0 || secondSlice.length === 0) return null;

  const firstAvg = firstSlice.reduce((sum, v) => sum + v, 0) / firstSlice.length;
  const secondAvg = secondSlice.reduce((sum, v) => sum + v, 0) / secondSlice.length;

  if (firstAvg <= 0 && secondAvg <= 0) return null;
  if (firstAvg <= 0) return 100;
  return Math.round(((secondAvg - firstAvg) / firstAvg) * 1000) / 10;
}

export function formatCompactNumber(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}tỷ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${sign}${Math.round(abs).toLocaleString('vi-VN')}`;
}

export function formatCompactVnd(value: number): string {
  if (value === 0) return '0đ';
  return `${formatCompactNumber(value)}đ`;
}

export function formatFullVnd(value: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number, total: number): string {
  if (total <= 0) return '0%';
  const pct = (value / total) * 100;
  if (pct > 0 && pct < 1) return '<1%';
  return `${Math.round(pct)}%`;
}

/** Clamps a tooltip horizontal percentage so it never clips off the container edge. */
export function clampTooltipPercent(percent: number, min = 14, max = 86): number {
  return Math.max(min, Math.min(max, percent));
}

export function ChartEmpty({
  message = 'Chưa có dữ liệu phân tích',
  description = 'Dữ liệu biểu đồ sẽ tự động hiển thị khi có bản ghi phù hợp.',
  heightClass = 'min-h-[190px]',
}: {
  message?: string;
  description?: string;
  heightClass?: string;
}) {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#e2e8f0] bg-[#faf9f7] px-4 py-6 text-center',
        heightClass
      )}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff7ed] text-[#f97316]">
        <BarChart3 className="h-4.5 w-4.5" strokeWidth={1.85} aria-hidden="true" />
      </div>
      <p className="mt-2.5 text-[13.5px] font-semibold text-[#1e293b]">{message}</p>
      {description ? <p className="mt-1 max-w-xs text-[12px] leading-4 text-[#64748b]">{description}</p> : null}
    </div>
  );
}

export function ChartSkeleton({
  variant = 'bars',
  heightClass = 'h-[210px]',
}: {
  variant?: 'bars' | 'area' | 'donut' | 'list';
  heightClass?: string;
}) {
  if (variant === 'donut') {
    return (
      <div className={clsx('flex flex-col items-center justify-center gap-5 sm:flex-row', heightClass)} aria-busy="true">
        <div className="h-36 w-36 shrink-0 animate-pulse rounded-full border-[18px] border-[#f5f3f0] bg-white motion-reduce:animate-none" />
        <div className="w-full max-w-[180px] space-y-2.5">
          {[75, 90, 65, 50].map((w, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-[#f5f3f0]" />
              <div className="h-3 animate-pulse rounded-md bg-[#f5f3f0] motion-reduce:animate-none" style={{ width: `${w}%` }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div className={clsx('flex flex-col justify-center gap-3', heightClass)} aria-busy="true">
        {[88, 72, 58, 42, 30].map((w, idx) => (
          <div key={idx} className="space-y-1.5">
            <div className="flex justify-between">
              <div className="h-3 w-28 animate-pulse rounded-md bg-[#f5f3f0] motion-reduce:animate-none" />
              <div className="h-3 w-14 animate-pulse rounded-md bg-[#f5f3f0]/80 motion-reduce:animate-none" />
            </div>
            <div className="h-2 w-full rounded-full bg-[#faf9f7]">
              <div className="h-2 animate-pulse rounded-full bg-[#f5f3f0] motion-reduce:animate-none" style={{ width: `${w}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={clsx('flex items-end gap-3 px-2 pb-2 pt-6', heightClass)} aria-busy="true">
      {[42, 68, 54, 86, 62, 92, 74, 58].map((h, idx) => (
        <div key={idx} className="flex flex-1 flex-col items-center gap-2">
          <div
            className="w-3.5 animate-pulse rounded-t-full bg-[#f5f3f0] motion-reduce:animate-none"
            style={{ height: `${h}%` }}
          />
          <div className="h-2.5 w-7 animate-pulse rounded bg-[#f5f3f0]/80 motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}

/** Soft Horizon 34x34 square-rounded icon button used in card headers. */
export function ChartIconButton({
  children,
  onClick,
  ariaLabel,
  title,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  ariaLabel: string;
  title?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      title={title ?? ariaLabel}
      className={clsx(
        'inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-[#f5f3f0] text-[#f97316] transition-colors duration-[120ms] hover:bg-[#fff7ed] hover:text-[#ea580c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]/35',
        className
      )}
    >
      {children}
    </button>
  );
}

export function ChartCard({
  title,
  subtitle,
  action,
  iconAction,
  footer,
  loading = false,
  skeletonVariant = 'bars',
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  iconAction?: React.ReactNode;
  footer?: React.ReactNode;
  loading?: boolean;
  skeletonVariant?: 'bars' | 'area' | 'donut' | 'list';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col rounded-[20px] border border-border/50 bg-white p-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)] sm:p-6',
        className
      )}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <h3 className="font-sans text-[18px] font-bold leading-snug tracking-[-0.02em] text-[#1e293b] sm:text-[19px]">
            {title}
          </h3>
          {subtitle ? <p className="mt-0.5 text-[12.5px] leading-4 text-[#64748b]">{subtitle}</p> : null}
        </div>
        {action || iconAction ? (
          <div className="flex shrink-0 items-center gap-2">
            {action}
            {iconAction}
          </div>
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        {loading ? <ChartSkeleton variant={skeletonVariant} /> : children}
      </div>

      {footer ? <div className="mt-4 border-t border-[#f1f5f9] pt-3">{footer}</div> : null}
    </section>
  );
}

export function ChartToggle<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: Array<{ id: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex rounded-xl bg-[#f5f3f0] p-0.5"
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={clsx(
              'rounded-[9px] px-2.5 py-1.5 text-[12px] leading-none transition-all duration-[120ms]',
              active
                ? 'bg-white font-semibold text-[#1e293b] shadow-[0_2px_8px_rgba(15,23,42,0.07)]'
                : 'font-medium text-[#64748b] hover:text-[#1e293b]'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

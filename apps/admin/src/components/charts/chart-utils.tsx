'use client';

import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { BarChart3 } from 'lucide-react';

/**
 * Editorial SaaS palette harmonized with `apps/admin/src/app/globals.css`.
 * High-contrast, colorblind-friendly warm/cool separation on `#ffffff` sheets.
 */
export const CHART_PALETTE = [
  '#92400e', // accent ochre
  '#0369a1', // info ocean
  '#15803d', // positive forest
  '#b45309', // warning amber
  '#0f766e', // deep teal
  '#6d28d9', // muted plum
  '#b91c1c', // negative crimson
  '#4d7c0f', // olive moss
  '#57534e', // warm stone
] as const;

export const SEMANTIC_COLORS = {
  positive: '#15803d',
  warning: '#b45309',
  negative: '#b91c1c',
  info: '#0369a1',
  accent: '#92400e',
  neutral: '#78716c',
  olive: '#4d7c0f',
  teal: '#0f766e',
  plum: '#6d28d9',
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
        'flex flex-col items-center justify-center rounded-control border border-dashed border-rule bg-raised/60 px-4 py-6 text-center',
        heightClass
      )}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-active text-muted">
        <BarChart3 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <p className="mt-2.5 text-[13px] font-semibold text-ink">{message}</p>
      {description ? <p className="mt-1 max-w-xs text-small leading-4 text-muted">{description}</p> : null}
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
        <div className="h-36 w-36 shrink-0 animate-pulse rounded-full border-[18px] border-active bg-sheet motion-reduce:animate-none" />
        <div className="w-full max-w-[180px] space-y-2.5">
          {[75, 90, 65, 50].map((w, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-active" />
              <div className="h-3 animate-pulse rounded bg-active motion-reduce:animate-none" style={{ width: `${w}%` }} />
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
              <div className="h-3 w-28 animate-pulse rounded bg-active motion-reduce:animate-none" />
              <div className="h-3 w-14 animate-pulse rounded bg-active/70 motion-reduce:animate-none" />
            </div>
            <div className="h-2 w-full rounded bg-raised">
              <div className="h-2 animate-pulse rounded bg-active motion-reduce:animate-none" style={{ width: `${w}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={clsx('flex items-end gap-2.5 px-2 pb-2 pt-6', heightClass)} aria-busy="true">
      {[42, 68, 54, 86, 62, 92, 74, 58].map((h, idx) => (
        <div key={idx} className="flex flex-1 flex-col items-center gap-2">
          <div
            className="w-full animate-pulse rounded-t-[3px] bg-active motion-reduce:animate-none"
            style={{ height: `${h}%` }}
          />
          <div className="h-2.5 w-8 animate-pulse rounded bg-active/70 motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  action,
  footer,
  loading = false,
  skeletonVariant = 'bars',
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  loading?: boolean;
  skeletonVariant?: 'bars' | 'area' | 'donut' | 'list';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={clsx('flex min-w-0 flex-col rounded-card border border-border bg-sheet p-4 sm:p-5', className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-sans text-[14px] font-semibold tracking-normal text-ink">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-small leading-4 text-muted">{subtitle}</p> : null}
        </div>
        {action ? <div className="flex shrink-0 items-center gap-1.5">{action}</div> : null}
      </div>

      <div className="min-w-0 flex-1">
        {loading ? <ChartSkeleton variant={skeletonVariant} /> : children}
      </div>

      {footer ? <div className="mt-4 border-t border-rule pt-3">{footer}</div> : null}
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
      className="inline-flex rounded-control border border-border bg-raised p-0.5"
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
              'rounded-[4px] px-2 py-1 text-[12px] leading-none transition-colors duration-[120ms]',
              active ? 'bg-sheet font-semibold text-ink shadow-[0_1px_2px_rgba(28,25,23,0.06)]' : 'text-muted hover:text-ink'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

'use client';

import { useState } from 'react';
import { clsx } from 'clsx';
import type { DashboardPoint } from '@/lib/types';
import {
  CHART_PALETTE,
  ChartEmpty,
  formatFullVnd,
  formatPercent,
} from './chart-utils';

export type HorizontalBarItem = {
  id?: string;
  label: string;
  value: number;
  sublabel?: string;
  color?: string;
  badge?: string;
};

export function HorizontalBarChart({
  data,
  valueFormat = 'number',
  unit,
  showPercent = false,
  showRank = false,
  selectedId,
  onSelect,
  emptyMessage,
  emptyDescription,
}: {
  data: HorizontalBarItem[];
  valueFormat?: 'number' | 'vnd' | 'percent';
  unit?: string;
  showPercent?: boolean;
  showRank?: boolean;
  selectedId?: string | null;
  onSelect?: (item: HorizontalBarItem) => void;
  emptyMessage?: string;
  emptyDescription?: string;
}) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (data.length === 0) {
    return <ChartEmpty message={emptyMessage} description={emptyDescription} />;
  }

  const max = Math.max(...data.map((item) => item.value), 1);
  const total = data.reduce((sum, item) => sum + item.value, 0);

  const formatVal = (val: number) => {
    if (valueFormat === 'vnd') return formatFullVnd(val);
    if (valueFormat === 'percent') return `${Math.round(val)}%`;
    const base = val.toLocaleString('vi-VN');
    return unit ? `${base} ${unit}` : base;
  };

  return (
    <ul className="space-y-2.5" role="list">
      {data.map((item, index) => {
        const pctWidth = item.value <= 0 ? 0 : Math.max((item.value / max) * 100, 3);
        const barColor = item.color ?? CHART_PALETTE[index % CHART_PALETTE.length];
        const key = item.id ?? `${index}-${item.label}`;
        const isSelected = Boolean(selectedId && item.id && selectedId === item.id);
        const isHovered = hoverIndex === index;
        const interactive = Boolean(onSelect);

        const content = (
          <>
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <div className="flex min-w-0 items-center gap-2">
                {showRank ? (
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#f5f3f0] text-[11px] font-bold tabular text-[#64748b]">
                    {index + 1}
                  </span>
                ) : null}
                <span className="truncate font-semibold text-[#1e293b]" title={item.label}>
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="shrink-0 rounded-md bg-[#f5f3f0] px-1.5 py-0.5 text-[11px] text-[#64748b]">
                    {item.badge}
                  </span>
                ) : null}
              </div>
              <span className="shrink-0 text-right text-[12px] font-bold tabular text-[#1e293b]">
                {formatVal(item.value)}
                {showPercent && total > 0 ? (
                  <span className="ml-1.5 font-normal text-muted">({formatPercent(item.value, total)})</span>
                ) : null}
              </span>
            </div>

            {item.sublabel ? (
              <p className="mt-0.5 truncate text-[11px] text-muted">{item.sublabel}</p>
            ) : null}

            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#f5f3f0]" aria-hidden="true">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pctWidth}%`,
                  backgroundColor: barColor,
                  opacity: hoverIndex !== null && !isHovered ? 0.55 : 1,
                }}
              />
            </div>
          </>
        );

        return (
          <li
            key={key}
            onPointerEnter={() => setHoverIndex(index)}
            onPointerLeave={() => setHoverIndex(null)}
          >
            {interactive ? (
              <button
                type="button"
                onClick={() => onSelect?.(item)}
                className={clsx(
                  'block w-full rounded-xl px-2.5 py-1.5 text-left transition-colors duration-[120ms]',
                  isSelected ? 'bg-[#fff7ed] ring-1 ring-[#f97316]/35' : 'hover:bg-[#f5f3f0]'
                )}
              >
                {content}
              </button>
            ) : (
              <div className="rounded-xl px-1.5 py-1 transition-colors duration-[120ms] hover:bg-[#f5f3f0]/70">
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Backward-compatible BarList export. */
export function BarList({ data, unit }: { data: DashboardPoint[]; unit?: string }) {
  return <HorizontalBarChart data={data} unit={unit} showPercent />;
}

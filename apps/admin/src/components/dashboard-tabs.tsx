'use client';

import { useRef, useState } from 'react';
import { clsx } from 'clsx';
import type { DashboardPoint } from '@/lib/types';
import { AreaLineChart, HorizontalBarChart, SEMANTIC_COLORS, type AreaSeriesPoint } from './charts';
import { mapBookingStatusSummary } from '@/lib/analytics';
import { formatVnd } from '@/lib/format';

type Tab = { id: 'revenue' | 'bookings'; label: string };

const TABS: Tab[] = [
  { id: 'revenue', label: 'Doanh thu theo ngày' },
  { id: 'bookings', label: 'Sản lượng booking' },
];

export function ChartTabs({
  revenueTrend,
  bookingStatusSummary,
  dailyBookingTrend,
}: {
  revenueTrend: DashboardPoint[];
  bookingStatusSummary: DashboardPoint[];
  dailyBookingTrend?: AreaSeriesPoint[];
}) {
  const [selected, setSelected] = useState<'revenue' | 'bookings'>('revenue');
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = TABS.length - 1;
    if (next === null) return;
    event.preventDefault();
    setSelected(TABS[next]?.id ?? 'revenue');
    refs.current[next]?.focus();
  };

  const mappedStatus = mapBookingStatusSummary(bookingStatusSummary);
  const hasDailyBookings = Boolean(dailyBookingTrend && dailyBookingTrend.length > 0);

  return (
    <div>
      <div role="tablist" aria-label="Chuỗi dữ liệu dashboard" className="flex gap-6 border-b border-border">
        {TABS.map((tab, index) => {
          const active = selected === tab.id;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                refs.current[index] = node;
              }}
              role="tab"
              type="button"
              id={`dash-tab-${tab.id}`}
              aria-selected={active}
              aria-controls={`dash-panel-${tab.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setSelected(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={clsx(
                'relative -mb-px pb-2.5 text-[13px] transition-colors duration-[120ms]',
                active ? 'font-bold text-[#1e293b]' : 'font-medium text-[#64748b] hover:text-[#1e293b]'
              )}
            >
              {tab.label}
              {active ? <span aria-hidden="true" className="absolute -bottom-px left-0 right-0 h-[2px] rounded-full bg-[#f97316]" /> : null}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`dash-panel-${selected}`}
        aria-labelledby={`dash-tab-${selected}`}
        className="pt-5"
        tabIndex={0}
      >
        {selected === 'revenue' ? (
          <AreaLineChart
            data={revenueTrend}
            valueFormat="vnd"
            seriesLabel="Doanh thu"
            color={SEMANTIC_COLORS.accent}
            ariaLabel="Biểu đồ xu hướng doanh thu theo ngày"
            emptyMessage="Chưa có dữ liệu doanh thu trong kỳ"
            emptyDescription="Các giao dịch thanh toán hoàn tất trong kỳ chọn sẽ hiển thị tại đây."
          />
        ) : hasDailyBookings && dailyBookingTrend ? (
          <AreaLineChart
            data={dailyBookingTrend}
            valueFormat="number"
            seriesLabel="Số booking"
            color={SEMANTIC_COLORS.info}
            ariaLabel="Biểu đồ xu hướng số booking theo ngày"
            emptyMessage="Chưa có dữ liệu booking gần đây"
          />
        ) : (
          <HorizontalBarChart
            data={mappedStatus.map((s) => ({
              id: s.id,
              label: s.label,
              value: s.value,
              color: s.color,
            }))}
            unit="booking"
            showPercent
            emptyMessage="Chưa có dữ liệu booking"
          />
        )}
      </div>
    </div>
  );
}

export function ComparisonTable({ data }: { data: DashboardPoint[] }) {
  if (data.length === 0) return null;

  const rows = data.slice(-3).map((point, index, list) => {
    const previous = index > 0 ? list[index - 1] : undefined;
    const delta = previous ? point.value - previous.value : null;
    return { ...point, delta };
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="pb-1.5 pr-2 text-left text-small font-semibold text-muted">Ngày gần nhất</th>
            <th className="pb-1.5 px-2 text-right text-small font-semibold text-muted">Doanh thu</th>
            <th className="pb-1.5 pl-2 text-right text-small font-semibold text-muted">Chênh lệch</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="h-9">
              <td className="border-t border-rule pr-2 text-[12px] text-ink sm:text-[13px]">{row.label}</td>
              <td className="border-t border-rule px-2 text-right text-[12px] tabular text-ink sm:text-[13px]">
                {formatVnd(row.value)}
              </td>
              <td className="border-t border-rule pl-2 text-right text-[12px] tabular sm:text-[13px]">
                {row.delta === null ? (
                  <span className="text-muted">—</span>
                ) : (
                  <span className={row.delta < 0 ? 'text-negative' : row.delta > 0 ? 'text-positive' : 'text-muted'}>
                    {row.delta > 0 ? '+' : ''}
                    {formatVnd(row.delta)}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

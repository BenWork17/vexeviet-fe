'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { CalendarDays, ChevronDown } from 'lucide-react';
import type { AdminBooking } from '@/lib/types';
import { formatIsoDayVi, toIsoDayKey } from './utils';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
const MONTHS = Array.from({ length: 12 }, (_, idx) => ({
  value: idx,
  label: `Tháng ${idx + 1}`,
}));

export type HorizonMiniCalendarCardProps = {
  bookings: AdminBooking[];
  className?: string;
};

type DayActivity = {
  createdCount: number;
  departureCount: number;
};

type CalendarCell = {
  isoKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
};

function makeIsoKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function HorizonMiniCalendarCard({ bookings, className }: HorizonMiniCalendarCardProps) {
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(
    () => makeIsoKey(today.getFullYear(), today.getMonth(), today.getDate()),
    [today]
  );

  const [viewYear, setViewYear] = useState(() => today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => today.getMonth());
  const [selectedIso, setSelectedIso] = useState<string>(() => todayIso);

  const yearOptions = useMemo(() => {
    const base = today.getFullYear();
    return [base - 2, base - 1, base, base + 1, base + 2];
  }, [today]);

  const activityByDay = useMemo(() => {
    const map = new Map<string, DayActivity>();
    for (const booking of bookings) {
      const createdKey = toIsoDayKey(booking.createdAt);
      if (createdKey) {
        const cur = map.get(createdKey) ?? { createdCount: 0, departureCount: 0 };
        cur.createdCount += 1;
        map.set(createdKey, cur);
      }
      const depKey = toIsoDayKey(booking.departureDate);
      if (depKey) {
        const cur = map.get(depKey) ?? { createdCount: 0, departureCount: 0 };
        cur.departureCount += 1;
        map.set(depKey, cur);
      }
    }
    return map;
  }, [bookings]);

  const cells = useMemo<CalendarCell[]>(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = (firstOfMonth.getDay() + 6) % 7; // Monday = 0 .. Sunday = 6
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const grid: CalendarCell[] = [];

    for (let i = startWeekday - 1; i >= 0; i -= 1) {
      const d = prevMonthDays - i;
      const prevDate = new Date(viewYear, viewMonth - 1, d);
      grid.push({
        isoKey: makeIsoKey(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate()),
        dayNumber: d,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      grid.push({
        isoKey: makeIsoKey(viewYear, viewMonth, d),
        dayNumber: d,
        inCurrentMonth: true,
      });
    }

    let nextDay = 1;
    while (grid.length < 42) {
      const nextDate = new Date(viewYear, viewMonth + 1, nextDay);
      grid.push({
        isoKey: makeIsoKey(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()),
        dayNumber: nextDay,
        inCurrentMonth: false,
      });
      nextDay += 1;
    }

    return grid;
  }, [viewYear, viewMonth]);

  const selectedActivity = activityByDay.get(selectedIso);
  const selectedTotal = (selectedActivity?.createdCount ?? 0) + (selectedActivity?.departureCount ?? 0);

  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col justify-between rounded-[20px] border border-border/50 bg-white p-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)] sm:p-6',
        className
      )}
    >
      {/* Horizon rounded month & year selector pills */}
      <div className="flex items-center justify-center gap-2.5">
        <label className="relative inline-flex items-center">
          <span className="sr-only">Chọn tháng</span>
          <select
            value={viewMonth}
            onChange={(e) => setViewMonth(Number(e.target.value))}
            className="h-9 cursor-pointer appearance-none rounded-full bg-[#fff7ed] pl-3.5 pr-8 text-[13px] font-bold text-[#f97316] transition-colors hover:bg-[#ffedd5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]/35"
          >
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value} className="bg-white text-[#1e293b]">
                {m.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#f97316]"
            aria-hidden="true"
          />
        </label>

        <label className="relative inline-flex items-center">
          <span className="sr-only">Chọn năm</span>
          <select
            value={viewYear}
            onChange={(e) => setViewYear(Number(e.target.value))}
            className="h-9 cursor-pointer appearance-none rounded-full bg-[#f5f3f0] pl-3.5 pr-8 text-[13px] font-bold tabular text-[#1e293b] transition-colors hover:bg-[#ede9e3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]/35"
          >
            {yearOptions.map((yr) => (
              <option key={yr} value={yr} className="bg-white text-[#1e293b]">
                {yr}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#64748b]"
            aria-hidden="true"
          />
        </label>
      </div>

      {/* Weekday headers + 6x7 day cells */}
      <div className="mt-3.5">
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {WEEKDAYS.map((day) => (
            <span key={day} className="py-1 text-[11.5px] font-bold text-[#1e293b]">
              {day}
            </span>
          ))}
        </div>

        <div className="mt-0.5 grid grid-cols-7 gap-y-1 text-center">
          {cells.map((cell) => {
            const isSelected = cell.isoKey === selectedIso;
            const isToday = cell.isoKey === todayIso;
            const activity = activityByDay.get(cell.isoKey);
            const hasActivity = Boolean(activity && (activity.createdCount > 0 || activity.departureCount > 0));

            return (
              <button
                key={cell.isoKey}
                type="button"
                onClick={() => {
                  setSelectedIso(cell.isoKey);
                  if (!cell.inCurrentMonth) {
                    const [y, m] = cell.isoKey.split('-').map(Number);
                    if (y && m) {
                      setViewYear(y);
                      setViewMonth(m - 1);
                    }
                  }
                }}
                aria-label={`Ngày ${formatIsoDayVi(cell.isoKey)}${hasActivity ? ', có đơn đặt vé' : ''}`}
                aria-pressed={isSelected}
                className={clsx(
                  'relative mx-auto flex h-8 w-8 flex-col items-center justify-center rounded-full text-[12px] tabular transition-all duration-[120ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]/40',
                  isSelected
                    ? 'bg-[#f97316] font-bold text-white shadow-[0_6px_14px_rgba(249,115,22,0.35)]'
                    : hasActivity && cell.inCurrentMonth
                      ? 'bg-[#fff7ed] font-bold text-[#ea580c] hover:bg-[#ffedd5]'
                      : isToday
                        ? 'font-bold text-[#f97316] ring-1 ring-[#f97316]/60 hover:bg-[#fff7ed]'
                        : cell.inCurrentMonth
                          ? 'font-medium text-[#1e293b] hover:bg-[#f5f3f0]'
                          : 'font-normal text-[#cbd5e1] hover:bg-[#f5f3f0]/60'
                )}
              >
                <span>{cell.dayNumber}</span>
                {hasActivity && !isSelected ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[#f97316]"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected date 1-line booking summary */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f1f5f9] pt-2.5 text-[11.5px]">
        <span className="inline-flex shrink-0 items-center gap-1.5 font-bold tabular text-[#1e293b]">
          <CalendarDays className="h-3.5 w-3.5 text-[#f97316]" aria-hidden="true" />
          {formatIsoDayVi(selectedIso)}
        </span>
        <span className="truncate text-right font-medium text-[#64748b] tabular">
          {selectedTotal > 0 ? (
            <>
              {selectedActivity?.createdCount ? `${selectedActivity.createdCount} đơn đặt` : ''}
              {selectedActivity?.createdCount && selectedActivity?.departureCount ? ' · ' : ''}
              {selectedActivity?.departureCount ? `${selectedActivity.departureCount} khởi hành` : ''}
            </>
          ) : (
            'Chưa có đơn trong mẫu'
          )}
        </span>
      </div>
    </section>
  );
}

'use client';

import * as React from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import { getRouteMinPrices, type MinPriceDayItem } from '@/lib/api/routes';
import {
  addLocalDays,
  compareCalendarDays,
  formatLocalDateParam,
  parseLocalDateParam,
  startOfLocalDay,
} from './searchUtils';

export interface DatePriceStripProps {
  origin: string;
  destination: string;
  selectedDate: Date;
  onSelectDate: (nextDateStr: string) => void;
  className?: string;
}

const VIETNAMESE_WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;

function formatCompactVnd(price: number): string {
  if (price >= 1_000_000) {
    const millions = price / 1_000_000;
    return `${millions % 1 === 0 ? millions.toFixed(0) : millions.toFixed(1).replace('.', ',')}tr`;
  }
  if (price >= 1_000) {
    return `${Math.round(price / 1_000)}k`;
  }
  return `${price.toLocaleString('vi-VN')}đ`;
}

function buildFallbackDays(centerDate: Date): MinPriceDayItem[] {
  const items: MinPriceDayItem[] = [];
  for (let offset = -3; offset <= 3; offset += 1) {
    items.push({
      date: formatLocalDateParam(addLocalDays(centerDate, offset)),
      minPrice: null,
      routeCount: 0,
    });
  }
  return items;
}

export function DatePriceStrip({
  origin,
  destination,
  selectedDate,
  onSelectDate,
  className,
}: DatePriceStripProps) {
  const selectedDateStr = formatLocalDateParam(selectedDate);
  const [days, setDays] = React.useState<MinPriceDayItem[]>(() => buildFallbackDays(selectedDate));
  const [isLoading, setIsLoading] = React.useState(false);
  const [hasLoadedPrices, setHasLoadedPrices] = React.useState(false);
  const [today, setToday] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setToday(startOfLocalDay(new Date()));
  }, []);

  React.useEffect(() => {
    const center = parseLocalDateParam(selectedDateStr) ?? startOfLocalDay(new Date());
    const fallback = buildFallbackDays(center);

    if (!origin.trim() || !destination.trim()) {
      setDays(fallback);
      setHasLoadedPrices(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setDays(fallback);

    getRouteMinPrices({
      origin,
      destination,
      date: selectedDateStr,
      days: 7,
    })
      .then((res) => {
        if (cancelled) return;
        if (res.days.length > 0) {
          setDays(res.days);
          setHasLoadedPrices(true);
        } else {
          setDays(fallback);
          setHasLoadedPrices(false);
        }
      })
      .catch(() => {
        if (cancelled) return;
        // Graceful fallback: keep interactive 7-day selector without inventing fake prices
        setDays(fallback);
        setHasLoadedPrices(false);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [origin, destination, selectedDateStr]);

  const lowestPrice = React.useMemo(() => {
    let min: number | null = null;
    for (const item of days) {
      const parsed = parseLocalDateParam(item.date);
      if (today && parsed && compareCalendarDays(parsed, today) < 0) continue;
      if (typeof item.minPrice === 'number' && item.minPrice > 0) {
        if (min === null || item.minPrice < min) {
          min = item.minPrice;
        }
      }
    }
    return min;
  }, [days, today]);

  const handleShiftDate = (deltaDays: number) => {
    const nextDate = addLocalDays(selectedDate, deltaDays);
    const refToday = today ?? startOfLocalDay(new Date());
    if (compareCalendarDays(nextDate, refToday) < 0) {
      onSelectDate(formatLocalDateParam(refToday));
      return;
    }
    onSelectDate(formatLocalDateParam(nextDate));
  };

  const canShiftBack = today ? compareCalendarDays(selectedDate, today) > 0 : true;

  return (
    <section
      aria-label="So sánh giá vé theo ngày trong tuần"
      className={cn(
        'min-w-0 max-w-full overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-xs sm:p-3.5',
        className
      )}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <CalendarDays size={14} className="text-primary" aria-hidden="true" />
          <span>Giá theo ngày (±3 ngày)</span>
          {lowestPrice !== null && (
            <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 sm:inline-flex dark:bg-emerald-950/50 dark:text-emerald-300">
              <Sparkles size={11} aria-hidden="true" />
              Thấp nhất từ {formatCompactVnd(lowestPrice)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canShiftBack}
            onClick={() => handleShiftDate(-1)}
            aria-label="Xem ngày trước"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleShiftDate(1)}
            aria-label="Xem ngày tiếp theo"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex w-full min-w-0 gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {days.map((item) => {
          const parsed = parseLocalDateParam(item.date);
          const isPast = Boolean(today && parsed && compareCalendarDays(parsed, today) < 0);
          const isSelected = item.date === selectedDateStr;
          const isCheapest =
            !isPast &&
            lowestPrice !== null &&
            typeof item.minPrice === 'number' &&
            item.minPrice === lowestPrice;
          const weekdayLabel = parsed ? VIETNAMESE_WEEKDAYS[parsed.getDay()] : '';
          const dayMonthLabel = parsed
            ? `${String(parsed.getDate()).padStart(2, '0')}/${String(parsed.getMonth() + 1).padStart(2, '0')}`
            : item.date;

          return (
            <button
              key={item.date}
              type="button"
              disabled={isPast}
              aria-pressed={isSelected}
              onClick={() => {
                if (!isPast && !isSelected) {
                  onSelectDate(item.date);
                }
              }}
              className={cn(
                'relative flex min-w-[92px] flex-1 shrink-0 flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-center transition-all',
                isPast
                  ? 'cursor-not-allowed border-border/50 bg-muted/40 opacity-45'
                  : isSelected
                    ? 'border-primary bg-accent text-accent-foreground shadow-2xs ring-1 ring-primary/25'
                    : 'border-border bg-background text-foreground hover:border-primary/50 hover:bg-accent/40'
              )}
            >
              {isCheapest && (
                <span className="mb-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                  Rẻ nhất
                </span>
              )}
              <span className="text-[11px] font-semibold text-muted-foreground">
                {weekdayLabel} · {dayMonthLabel}
              </span>
              <span
                className={cn(
                  'mt-0.5 text-xs font-extrabold tabular-nums',
                  isLoading
                    ? 'text-muted-foreground'
                    : item.minPrice !== null && item.minPrice > 0
                      ? isCheapest
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : isSelected
                          ? 'text-primary'
                          : 'text-foreground'
                      : 'font-medium text-muted-foreground'
                )}
              >
                {isLoading
                  ? '···'
                  : item.minPrice !== null && item.minPrice > 0
                    ? `Từ ${formatCompactVnd(item.minPrice)}`
                    : hasLoadedPrices && item.routeCount === 0
                      ? 'Hết chuyến'
                      : 'Xem chuyến'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

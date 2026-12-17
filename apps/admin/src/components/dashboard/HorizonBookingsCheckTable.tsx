'use client';

import Link from 'next/link';
import { useState } from 'react';
import { clsx } from 'clsx';
import { Check, MoreHorizontal, Ticket } from 'lucide-react';
import { ErrorState, StatusPill } from '@/components/ui';
import { formatDate, formatVnd } from '@/lib/format';
import { bookingMark } from '@/lib/status';
import type { ApiFailure } from '@/lib/api';
import type { AdminBooking } from '@/lib/types';

export type HorizonBookingsCheckTableProps = {
  bookings: AdminBooking[];
  onSelectBooking: (booking: AdminBooking) => void;
  loading?: boolean;
  error?: ApiFailure | null;
  status?: number | null;
  onRetry?: () => void;
  maxRows?: number;
  className?: string;
};

export function HorizonBookingsCheckTable({
  bookings,
  onSelectBooking,
  loading = false,
  error = null,
  status = null,
  onRetry,
  maxRows = 5,
  className,
}: HorizonBookingsCheckTableProps) {
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const visibleRows = bookings.slice(0, maxRows);

  const toggleChecked = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const checkedCount = visibleRows.filter((b) => checkedIds.has(b.id)).length;

  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col rounded-[20px] border border-border/50 bg-white p-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)] sm:p-6',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="font-sans text-[18px] font-bold tracking-[-0.02em] text-[#1e293b] sm:text-[19px]">
            Đơn đặt vé gần đây
          </h3>
          {checkedCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fdba74]/70 bg-[#fff7ed] px-2.5 py-0.5 text-[11.5px] font-bold text-[#ea580c] tabular">
              Đã chọn {checkedCount}
              <button
                type="button"
                onClick={() => setCheckedIds(new Set())}
                className="text-[#ea580c]/70 underline-offset-2 hover:text-[#ea580c] hover:underline"
              >
                Bỏ
              </button>
            </span>
          ) : null}
        </div>

        <Link
          href="/bookings"
          aria-label="Xem tất cả đơn đặt vé"
          title="Xem toàn bộ đơn đặt vé"
          className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-[#f5f3f0] text-[#f97316] transition-colors duration-[120ms] hover:bg-[#fff7ed] hover:text-[#ea580c]"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
        </Link>
      </div>

      {/* Body */}
      <div className="mt-4 min-w-0 flex-1">
        {loading ? (
          <div className="space-y-3 pt-2" aria-busy="true">
            {Array.from({ length: maxRows }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 py-1.5">
                <div className="h-4.5 w-4.5 shrink-0 animate-pulse rounded bg-[#f5f3f0]" />
                <div className="h-3.5 w-[30%] animate-pulse rounded bg-[#f5f3f0]" />
                <div className="h-5 w-[18%] animate-pulse rounded-full bg-[#f5f3f0]" />
                <div className="ml-auto h-3.5 w-[20%] animate-pulse rounded bg-[#f5f3f0]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
        ) : visibleRows.length === 0 ? (
          <div className="flex min-h-[210px] flex-col items-center justify-center rounded-[14px] border border-dashed border-[#e2e8f0] bg-[#faf9f7] px-4 py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff7ed] text-[#f97316]">
              <Ticket className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <p className="mt-2.5 text-[13.5px] font-semibold text-[#1e293b]">Chưa có đơn đặt vé nào</p>
            <p className="mt-1 max-w-xs text-[12px] text-[#64748b]">
              Đơn đặt vé mới phát sinh sẽ xuất hiện tại đây để theo dõi và xử lý nhanh.
            </p>
          </div>
        ) : (
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-[440px] border-collapse">
              <thead>
                <tr className="border-b border-[#f1f5f9]">
                  <th className="pb-2.5 pr-2 text-left text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
                    MÃ VÉ / TUYẾN
                  </th>
                  <th className="whitespace-nowrap pb-2.5 px-1.5 text-left text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
                    TRẠNG THÁI
                  </th>
                  <th className="whitespace-nowrap pb-2.5 px-1.5 text-right text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
                    GHẾ
                  </th>
                  <th className="whitespace-nowrap pb-2.5 px-1.5 text-right text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
                    TỔNG TIỀN
                  </th>
                  <th className="whitespace-nowrap pb-2.5 pl-1.5 text-right text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
                    NGÀY ĐẶT
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((booking) => {
                  const isChecked = checkedIds.has(booking.id);
                  const mark = bookingMark(booking.status);
                  return (
                    <tr
                      key={booking.id}
                      onClick={() => onSelectBooking(booking)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectBooking(booking);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Xem chi tiết đơn ${booking.bookingCode}`}
                      className={clsx(
                        'group cursor-pointer border-b border-[#f8fafc] transition-colors duration-[120ms] last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f97316]/40',
                        isChecked ? 'bg-[#fff7ed]/60 hover:bg-[#fff7ed]' : 'hover:bg-[#faf9f7]'
                      )}
                    >
                      <td className="py-2.5 pr-2 align-middle">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isChecked}
                            aria-label={`Chọn đơn ${booking.bookingCode}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleChecked(booking.id);
                            }}
                            className={clsx(
                              'inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-[120ms]',
                              isChecked
                                ? 'border-[#f97316] bg-[#f97316] text-white'
                                : 'border-[#cbd5e1] bg-white text-transparent hover:border-[#f97316]'
                            )}
                          >
                            <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                          </button>
                          <div className="min-w-0">
                            <p
                              className="max-w-[126px] truncate text-[13px] font-bold leading-tight text-[#1e293b] group-hover:text-[#ea580c] xl:max-w-[144px]"
                              title={booking.bookingCode}
                            >
                              {booking.bookingCode}
                            </p>
                            <p
                              className="mt-0.5 max-w-[126px] truncate text-[11.5px] text-[#64748b] xl:max-w-[144px]"
                              title={booking.routeName || booking.customerName}
                            >
                              {booking.routeName || booking.customerName}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-1.5 py-2.5 align-middle">
                        <StatusPill tone={mark.tone}>{mark.label}</StatusPill>
                      </td>

                      <td className="whitespace-nowrap px-1.5 py-2.5 text-right align-middle text-[12.5px] font-bold tabular text-[#1e293b]">
                        <span title={booking.seats.join(', ')}>{booking.seats.length}</span>
                      </td>

                      <td className="whitespace-nowrap px-1.5 py-2.5 text-right align-middle text-[12.5px] font-bold tabular text-[#1e293b]">
                        {formatVnd(booking.totalAmount)}
                      </td>

                      <td className="whitespace-nowrap py-2.5 pl-1.5 text-right align-middle text-[12px] font-semibold tabular text-[#64748b]">
                        {formatDate(booking.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

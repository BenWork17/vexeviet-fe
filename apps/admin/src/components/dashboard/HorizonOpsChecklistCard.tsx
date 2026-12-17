'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { ArrowUpRight, Check, CheckSquare, MoreHorizontal, RotateCcw } from 'lucide-react';
import type { AdminRole } from '@/lib/types';

type ChecklistItem = {
  id: string;
  label: string;
  href: string;
  urgent?: boolean;
};

export type HorizonOpsChecklistCardProps = {
  paymentsNeedingAction: number;
  pendingBookingsCount: number;
  activeRoutes: number;
  operatorCount?: number;
  role: AdminRole;
  className?: string;
};

export function HorizonOpsChecklistCard({
  paymentsNeedingAction,
  pendingBookingsCount,
  activeRoutes,
  operatorCount,
  role,
  className,
}: HorizonOpsChecklistCardProps) {
  const [doneIds, setDoneIds] = useState<Set<string>>(() => new Set());

  const tasks = useMemo<ChecklistItem[]>(() => {
    const items: ChecklistItem[] = [
      {
        id: 'payments-reconcile',
        label:
          paymentsNeedingAction > 0
            ? `Đối soát ${paymentsNeedingAction.toLocaleString('vi-VN')} giao dịch cần xử lý`
            : 'Kiểm tra đối soát giao dịch hôm nay',
        href: '/payments',
        urgent: paymentsNeedingAction > 0,
      },
      {
        id: 'bookings-pending',
        label:
          pendingBookingsCount > 0
            ? `Xác nhận ${pendingBookingsCount.toLocaleString('vi-VN')} đơn chờ thanh toán`
            : 'Rà soát danh sách đơn đặt vé mới',
        href: '/bookings',
        urgent: pendingBookingsCount > 0,
      },
      {
        id: 'routes-active',
        label: `Kiểm tra ${activeRoutes.toLocaleString('vi-VN')} tuyến đang mở`,
        href: '/routes',
      },
      {
        id: 'reviews-reply',
        label: 'Phản hồi đánh giá khách hàng',
        href: '/reviews',
      },
      role === 'ADMIN' && typeof operatorCount === 'number'
        ? {
            id: 'operators-audit',
            label: `Quản lý ${operatorCount.toLocaleString('vi-VN')} nhà xe đối tác`,
            href: '/operators',
          }
        : {
            id: 'operator-media',
            label: 'Rà soát hình ảnh nhà xe',
            href: '/operator-images',
          },
    ];
    return items;
  }, [paymentsNeedingAction, pendingBookingsCount, activeRoutes, operatorCount, role]);

  const toggleTask = (id: string) => {
    setDoneIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const completedCount = tasks.filter((t) => doneIds.has(t.id)).length;

  return (
    <section
      className={clsx(
        'flex min-w-0 flex-col justify-between rounded-[20px] border border-border/50 bg-white p-5 shadow-[0_6px_28px_rgba(15,23,42,0.04)] sm:p-6',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fff7ed] text-[#f97316]">
            <CheckSquare className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-sans text-[16px] font-bold tracking-[-0.02em] text-[#1e293b] sm:text-[17px]">
              Tác vụ vận hành
            </h3>
            {completedCount > 0 ? (
              <p className="text-[11px] font-semibold text-[#16a34a] tabular">
                Đã xong {completedCount}/{tasks.length}
              </p>
            ) : null}
          </div>
        </div>

        {completedCount > 0 ? (
          <button
            type="button"
            onClick={() => setDoneIds(new Set())}
            aria-label="Đặt lại danh sách tác vụ"
            title="Đặt lại tác vụ"
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-[#f5f3f0] text-[#f97316] transition-colors duration-[120ms] hover:bg-[#fff7ed] hover:text-[#ea580c]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <Link
            href="/bookings"
            aria-label="Mở trang quản lý đơn đặt vé"
            title="Mở điều hành"
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl bg-[#f5f3f0] text-[#f97316] transition-colors duration-[120ms] hover:bg-[#fff7ed] hover:text-[#ea580c]"
          >
            <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
        )}
      </div>

      {/* Checklist items */}
      <ul className="mt-4 flex flex-1 flex-col justify-between gap-2" role="list">
        {tasks.map((task) => {
          const isDone = doneIds.has(task.id);
          return (
            <li
              key={task.id}
              className="group flex items-center justify-between gap-2 rounded-xl px-1.5 py-1.5 transition-colors duration-[120ms] hover:bg-[#faf9f7]"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={isDone}
                onClick={() => toggleTask(task.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]/35 rounded-lg"
              >
                <span
                  className={clsx(
                    'inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-[120ms]',
                    isDone
                      ? 'border-[#f97316] bg-[#f97316] text-white'
                      : task.urgent
                        ? 'border-[#f97316]/70 bg-[#fff7ed] text-transparent group-hover:border-[#f97316]'
                        : 'border-[#cbd5e1] bg-white text-transparent group-hover:border-[#f97316]'
                  )}
                >
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                </span>
                <span
                  className={clsx(
                    'truncate text-[13.5px] leading-snug transition-colors',
                    isDone
                      ? 'font-medium text-[#94a3b8] line-through'
                      : task.urgent
                        ? 'font-bold text-[#1e293b]'
                        : 'font-semibold text-[#1e293b]'
                  )}
                  title={task.label}
                >
                  {task.label}
                </span>
              </button>

              <Link
                href={task.href}
                aria-label={`Đi tới: ${task.label}`}
                title="Mở trang xử lý"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#94a3b8] transition-colors duration-[120ms] hover:bg-[#fff7ed] hover:text-[#f97316]"
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

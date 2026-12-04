'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Check, PhoneCall } from 'lucide-react';
import { useAppSelector } from '@/lib/hooks/redux';
import { selectBooking } from '@/store/slices/bookingSlice';
import {
  formatTicketDate,
  formatTicketTime,
  SUPPORT_HOTLINE,
  SUPPORT_HOTLINE_TEL,
} from './Ticket/ticket-utils';

const steps = [
  { id: 'seats', label: 'Chọn chỗ' },
  { id: 'info', label: 'Thông tin & Đón trả' },
  { id: 'payment', label: 'Thanh toán' },
  { id: 'done', label: 'Hoàn tất' },
];

function resolveStep(pathname: string): number {
  if (pathname.startsWith('/booking/success') || pathname.startsWith('/booking/ticket')) {
    return 3;
  }
  if (pathname.startsWith('/booking/payment/result')) {
    return 3;
  }
  if (pathname.startsWith('/booking/payment')) {
    return 2;
  }
  if (pathname.startsWith('/booking/passenger-info')) {
    return 1;
  }
  if (/^\/booking\/[^/]+/.test(pathname)) {
    return 0;
  }
  return -1;
}

export function BookingSteps() {
  const pathname = usePathname();
  const booking = useAppSelector(selectBooking);
  const currentStepIndex = resolveStep(pathname);
  const currentLabel = currentStepIndex >= 0 ? steps[currentStepIndex]?.label : null;
  const isCompletedFlow = currentStepIndex === 3;

  const route = booking.currentRoute;
  const routeSummary =
    route && (route.from || route.to)
      ? `${route.from || 'Điểm đi'} → ${route.to || 'Điểm đến'}`
      : null;
  const departureTimeText = route?.departureTime
    ? formatTicketTime(route.departureTime)
    : null;
  const departureDateText = route?.departureTime
    ? formatTicketDate(route.departureTime)
    : null;
  const hasValidDate =
    departureDateText && departureDateText !== 'Đang cập nhật';
  const hasValidTime =
    departureTimeText && departureTimeText !== 'Đang cập nhật';

  const getStepHref = (stepId: string): string | null => {
    if (isCompletedFlow) return null;
    const isLockedPayment =
      pathname.startsWith('/booking/payment/vietqr') || Boolean(booking.bookingId);
    if (stepId === 'seats') {
      if (isLockedPayment) return null;
      return route?.id ? `/booking/${encodeURIComponent(route.id)}` : null;
    }
    if (stepId === 'info') {
      if (isLockedPayment) return null;
      return '/booking/passenger-info';
    }
    if (stepId === 'payment') {
      return '/booking/payment';
    }
    return null;
  };

  return (
    <header className="booking-flow no-print">
      <div className="booking-flow-inner">
        {/* Compact Checkout Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border/70 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="shrink-0 font-display text-xl tracking-tight text-foreground transition-opacity hover:opacity-85"
            >
              VeXeViet<span className="text-primary">.</span>
            </Link>
            {routeSummary ? (
              <div className="hidden min-w-0 items-center gap-2 border-l border-border pl-3 text-xs sm:flex">
                <span className="truncate font-bold text-foreground">{routeSummary}</span>
                {hasValidTime || hasValidDate ? (
                  <span className="shrink-0 font-mono text-muted-foreground">
                    {hasValidTime ? departureTimeText : ''}
                    {hasValidTime && hasValidDate ? ' · ' : ''}
                    {hasValidDate ? departureDateText : ''}
                  </span>
                ) : null}
                {booking.selectedSeats.length > 0 ? (
                  <span className="shrink-0 rounded-md bg-accent px-2 py-0.5 font-semibold text-accent-foreground">
                    {booking.selectedSeats.length} ghế
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          <a
            href={`tel:${SUPPORT_HOTLINE_TEL}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
            aria-label={`Gọi hotline hỗ trợ ${SUPPORT_HOTLINE}`}
          >
            <PhoneCall className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span className="hidden sm:inline">Hotline:</span>
            <span className="font-mono">{SUPPORT_HOTLINE}</span>
          </a>
        </div>

        {/* Clickable Back-Navigation Stepper */}
        <nav aria-label="Các bước đặt vé">
          <ol className="booking-flow-list">
            {steps.map((step, index) => {
              const isCompleted = index < currentStepIndex;
              const isActive = index === currentStepIndex;
              const state = isCompleted ? 'completed' : isActive ? 'current' : 'upcoming';
              const stepHref = isCompleted ? getStepHref(step.id) : null;

              const content = (
                <>
                  <span className="booking-step-marker" aria-hidden="true">
                    {isCompleted ? <Check size={15} strokeWidth={2.6} /> : index + 1}
                  </span>
                  <span className="booking-step-label">{step.label}</span>
                  {isCompleted ? <span className="sr-only">đã hoàn tất</span> : null}
                  {isActive ? <span className="sr-only">bước hiện tại</span> : null}
                </>
              );

              return (
                <li
                  key={step.id}
                  className="booking-flow-step"
                  data-state={state}
                  aria-current={isActive ? 'step' : undefined}
                >
                  {stepHref ? (
                    <Link
                      href={stepHref}
                      className="inline-flex items-center gap-[9px] rounded-md transition-opacity hover:opacity-80"
                      title={`Quay lại bước ${step.label}`}
                    >
                      {content}
                    </Link>
                  ) : (
                    content
                  )}
                  {index < steps.length - 1 ? (
                    <span className="booking-step-rail" aria-hidden="true" />
                  ) : null}
                </li>
              );
            })}
          </ol>
          {currentLabel ? (
            <p className="booking-flow-current">
              Bước {currentStepIndex + 1}/{steps.length}: {currentLabel}
              {routeSummary ? ` · ${routeSummary}` : ''}
            </p>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

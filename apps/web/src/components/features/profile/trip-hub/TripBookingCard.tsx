'use client';

import Link from 'next/link';
import type { ReviewEligibilityItem } from '@vexeviet/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { StarRating } from '@/components/features/reviews';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  MapPin,
  MessageSquareReply,
  RotateCcw,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import {
  buildRebookUrl,
  computeRefundPolicy,
  formatTripDate,
  formatTripTime,
  TRIP_BUS_TYPE_LABELS,
  type TripBookingRecord,
} from './tripHubUtils';
import { RefundPolicyTimeline } from './RefundPolicyTimeline';

export interface TripBookingCardProps {
  booking: TripBookingRecord;
  onCancel: (id: string) => void;
  isCancelling: boolean;
  eligibility?: ReviewEligibilityItem;
  onReview: () => void;
  isSavedOffline?: boolean;
  onSaveOffline?: (booking: TripBookingRecord) => void;
  onOpenOfflineQr?: (bookingId: string) => void;
}

export function TripBookingCard({
  booking,
  onCancel,
  isCancelling,
  eligibility,
  onReview,
  isSavedOffline = false,
  onSaveOffline,
  onOpenOfflineQr,
}: TripBookingCardProps) {
  const busLabel = TRIP_BUS_TYPE_LABELS[booking.busType?.toUpperCase()] ?? booking.busType;
  const refundPolicy = computeRefundPolicy(booking);
  const rebookUrl = buildRebookUrl(booking);

  const getStatusBadge = () => {
    if (booking.rawStatus === 'COMPLETED') {
      return <StatusChip label="Đã hoàn thành" tone="info" />;
    }
    switch (booking.status) {
      case 'CONFIRMED':
        return <StatusChip label="Đã xác nhận" tone="success" />;
      case 'PENDING':
        return <StatusChip label="Chờ thanh toán" tone="warning" />;
      case 'CANCELLED':
        return <StatusChip label="Đã hủy" tone="error" />;
      default:
        return <StatusChip label={booking.rawStatus} tone="neutral" />;
    }
  };

  return (
    <article className="border-b border-border p-5 transition-colors duration-150 last:border-b-0 hover:bg-accent/35 sm:p-6">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h3 className="truncate font-display text-lg text-foreground">
                {booking.operator.name}
              </h3>
              {getStatusBadge()}
              {isSavedOffline && booking.status === 'CONFIRMED' && (
                <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Đã lưu Offline
                </span>
              )}
              {booking.status === 'PENDING' &&
                booking.paymentDeadline &&
                !Number.isNaN(new Date(booking.paymentDeadline).getTime()) && (
                  <span className="rounded-sm bg-error-soft px-2 py-0.5 text-[11px] font-semibold text-error-ink">
                    Hết hạn{' '}
                    {new Date(booking.paymentDeadline).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
            </div>
            <p className="text-sm text-muted-foreground">
              Mã đặt vé:{' '}
              <span className="font-mono font-bold text-foreground">{booking.bookingCode}</span>
            </p>
          </div>
        </div>
        <div className="sm:text-right">
          <p className="font-mono text-xl font-semibold text-foreground">
            {booking.totalPrice.toLocaleString('vi-VN')} ₫
          </p>
          <p className="text-sm text-muted-foreground">
            {Math.max(1, booking.passengers.length)} hành khách
          </p>
        </div>
      </div>

      {/* Route Info */}
      <div className="mb-4 grid grid-cols-1 gap-3 border-b border-border pb-4 md:grid-cols-3">
        <RouteFact icon={MapPin} label="Điểm đi" value={booking.route.from} />
        <RouteFact icon={MapPin} label="Điểm đến" value={booking.route.to} />
        <RouteFact icon={Clock} label="Thời lượng" value={booking.route.duration} />
      </div>

      {/* Departure & Arrival */}
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <RouteFact
          icon={Calendar}
          label="Khởi hành"
          value={formatTripDate(booking.route.departureTime)}
          detail={formatTripTime(booking.route.departureTime)}
        />
        <RouteFact
          icon={Calendar}
          label="Dự kiến đến"
          value={formatTripDate(booking.route.arrivalTime)}
          detail={formatTripTime(booking.route.arrivalTime)}
        />
      </div>

      {/* Passengers & Seats */}
      {booking.passengers.length > 0 && (
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Users className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Hành khách &amp; Số ghế
            </p>
            <div className="flex flex-wrap gap-2">
              {booking.passengers.map((passenger, idx) => (
                <span
                  key={idx}
                  className="rounded-sm bg-muted px-2.5 py-1 text-xs font-medium text-foreground"
                >
                  {passenger.fullName}
                  {passenger.seatNumber ? ` - Ghế ${passenger.seatNumber}` : ''}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bus Info */}
      <div className="mb-4 grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
        <div>
          <span className="text-muted-foreground">Loại xe:</span>{' '}
          <span className="font-semibold text-foreground">{busLabel}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Biển số:</span>{' '}
          <span className="font-mono text-foreground">{booking.licensePlate}</span>
        </div>
      </div>

      {/* Submitted Review */}
      {eligibility?.review ? (
        <div className="mb-4 rounded-md border border-border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-sm bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning-ink">
                <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                Đã đánh giá {eligibility.review.rating}★
              </span>
              <StarRating value={eligibility.review.rating} readOnly size="sm" />
            </div>
            <span className="text-xs text-muted-foreground">
              {formatTripDate(eligibility.review.createdAt)}
            </span>
          </div>
          {eligibility.review.comment ? (
            <p className="mt-2 whitespace-pre-line text-sm text-foreground">
              {eligibility.review.comment}
            </p>
          ) : null}
          {eligibility.review.operatorReply ? (
            <div className="mt-3 rounded-sm border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <MessageSquareReply className="h-3.5 w-3.5" aria-hidden="true" />
                  Phản hồi từ nhà xe
                </span>
                {eligibility.review.repliedAt ? (
                  <span className="text-[11px] text-muted-foreground">
                    {formatTripDate(eligibility.review.repliedAt)}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-foreground">
                {eligibility.review.operatorReply}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
        {booking.status === 'CONFIRMED' ? (
          <Link
            href={`/booking/ticket/${encodeURIComponent(booking.id)}`}
            className="inline-flex h-[40px] flex-1 min-w-[180px] items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-deep"
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            Xem &amp; in vé điện tử
          </Link>
        ) : booking.status === 'PENDING' ? (
          <Link
            href={`/booking/payment?bookingId=${encodeURIComponent(booking.id)}`}
            className="inline-flex h-[40px] flex-1 min-w-[180px] items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-deep"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Thanh toán ngay
          </Link>
        ) : null}

        {/* 1-click Re-book */}
        {rebookUrl && (
          <Link
            href={rebookUrl}
            className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-md border border-primary/40 bg-accent/60 px-3.5 text-sm font-semibold text-accent-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Đặt lại chuyến này</span>
          </Link>
        )}

        {/* Save / Open Offline QR for CONFIRMED tickets */}
        {booking.status === 'CONFIRMED' && (
          isSavedOffline && onOpenOfflineQr ? (
            <button
              type="button"
              onClick={() => onOpenOfflineQr(booking.id)}
              className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-50 px-3.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mở QR Offline</span>
            </button>
          ) : onSaveOffline ? (
            <button
              type="button"
              onClick={() => onSaveOffline(booking)}
              className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lưu Offline</span>
            </button>
          ) : null
        )}

        {eligibility?.canReview ? (
          <button
            type="button"
            onClick={onReview}
            className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-md border border-primary bg-card px-3.5 text-sm font-semibold text-primary transition-colors duration-150 hover:bg-accent"
          >
            <Star className="h-4 w-4" aria-hidden="true" />
            Đánh giá nhà xe
          </button>
        ) : null}

        {refundPolicy.canCancel && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                disabled={isCancelling}
                className="inline-flex h-[40px] items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-semibold text-error-ink transition-colors duration-150 hover:bg-error-soft disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isCancelling ? 'Đang hủy vé...' : 'Hủy vé'}
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent className="max-w-lg rounded-xl border-border bg-card! shadow-hn-md!">
              <AlertDialogHeader>
                <AlertDialogTitle className="font-display text-xl text-foreground">
                  Xác nhận hủy đặt vé?
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="text-sm text-muted-foreground!">
                    <p>
                      Bạn đang yêu cầu hủy đơn vé{' '}
                      <strong className="font-mono text-foreground">{booking.bookingCode}</strong>{' '}
                      ({booking.route.from} → {booking.route.to}). Mốc hoàn/hủy thống nhất của VeXeViet:
                    </p>
                    <RefundPolicyTimeline policy={refundPolicy} />
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-[42px] border-border! bg-card! text-foreground! hover:bg-muted!">
                  Giữ lại vé
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onCancel(booking.id)}
                  className="h-[42px] bg-destructive! text-destructive-foreground! hover:bg-destructive/90!"
                >
                  Xác nhận hủy vé
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </article>
  );
}

function StatusChip({
  label,
  tone,
}: {
  label: string;
  tone: 'success' | 'warning' | 'error' | 'info' | 'neutral';
}) {
  const toneClassName =
    tone === 'success'
      ? 'bg-success-soft text-success-ink'
      : tone === 'warning'
        ? 'bg-warning-soft text-warning-ink'
        : tone === 'error'
          ? 'bg-error-soft text-error-ink'
          : tone === 'info'
            ? 'bg-info-soft text-info-ink'
            : 'bg-muted text-muted-foreground';

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-sm px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${toneClassName}`}
    >
      {label}
    </span>
  );
}

function RouteFact({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof MapPin;
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </p>
        <p className="mt-0.5 font-semibold text-foreground">{value}</p>
        {detail ? <p className="font-mono text-sm text-muted-foreground">{detail}</p> : null}
      </div>
    </div>
  );
}

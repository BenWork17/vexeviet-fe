'use client';

import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, FileText, Loader2, XCircle } from 'lucide-react';
import { Button, StatusPill } from '@/components/ui';
import {
  ActionBanner,
  ConfirmActionBox,
  DetailDrawer,
  DetailList,
  formatActionError,
  type ActionFeedback,
} from '@/components/detail-drawer';
import { request, useApi } from '@/lib/api';
import { formatDate, formatDateTime, formatVnd } from '@/lib/format';
import { bookingMark, paymentMark } from '@/lib/status';
import type { AdminBooking, AdminRole, ItemResponse } from '@/lib/types';

type RawPassenger = {
  fullName?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  idNumber?: string;
  seatNumber?: string;
};

type RawStopPoint = {
  id?: string;
  name?: string;
  address?: string;
  time?: string;
};

type BookingFullDetail = {
  id?: string;
  bookingId?: string;
  bookingCode?: string;
  status?: AdminBooking['status'];
  notes?: string | null;
  cancellationReason?: string | null;
  confirmedAt?: string | null;
  cancelledAt?: string | null;
  paymentDeadline?: string | null;
  createdAt?: string;
  updatedAt?: string;
  passengers?: RawPassenger[];
  pickupPoint?: RawStopPoint | null;
  dropoffPoint?: RawStopPoint | null;
  route?: {
    departureTime?: string;
    arrivalTime?: string;
    departureLocation?: string | null;
    arrivalLocation?: string | null;
    licensePlate?: string | null;
  };
};

function passengerDisplayName(p: RawPassenger): string {
  if (p.fullName && p.fullName.trim()) return p.fullName.trim();
  const joined = [p.firstName, p.lastName].filter(Boolean).join(' ').trim();
  return joined || 'Hành khách';
}

export function BookingDetailDrawer({
  booking,
  role,
  onClose,
  onChanged,
}: {
  booking: AdminBooking | null;
  role: AdminRole;
  onClose: () => void;
  onChanged: () => void;
}) {
  const detailApi = useApi<ItemResponse<BookingFullDetail>>(
    booking ? `/bookings/${booking.id}` : null
  );

  const detail = detailApi.data?.data;
  const [confirmMode, setConfirmMode] = useState<'confirm' | 'cancel' | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [notesDraft, setNotesDraft] = useState('');
  const [notesSaving, setNotesSaving] = useState(false);
  const [localStatus, setLocalStatus] = useState<AdminBooking['status'] | null>(null);

  useEffect(() => {
    setConfirmMode(null);
    setFeedback(null);
    setLocalStatus(null);
    setCopiedCode(false);
    setNotesDraft('');
  }, [booking?.id]);

  useEffect(() => {
    if (detail && typeof detail.notes === 'string') {
      setNotesDraft(detail.notes);
    } else if (detail && detail.notes === null) {
      setNotesDraft('');
    }
  }, [detail]);

  const effectiveStatus = localStatus ?? detail?.status ?? booking?.status ?? 'PENDING';
  const canConfirm = effectiveStatus === 'PENDING';
  const canCancel = effectiveStatus === 'PENDING' || effectiveStatus === 'CONFIRMED';

  const handleCopyCode = async () => {
    if (!booking) return;
    try {
      await navigator.clipboard.writeText(booking.bookingCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore insecure clipboard
    }
  };

  const handleConfirmBooking = async () => {
    if (!booking) return;
    setBusy(true);
    setFeedback(null);
    try {
      await request(`/bookings/admin/${booking.id}/confirm`, { method: 'POST' });
      setLocalStatus('CONFIRMED');
      setConfirmMode(null);
      setFeedback({ type: 'success', message: `Đã xác nhận đơn ${booking.bookingCode}.` });
      detailApi.reload();
      onChanged();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể xác nhận đơn đặt vé.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCancelBooking = async (reason: string) => {
    if (!booking) return;
    setBusy(true);
    setFeedback(null);
    try {
      await request(`/bookings/admin/${booking.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      setLocalStatus('CANCELLED');
      setConfirmMode(null);
      setFeedback({ type: 'success', message: `Đã hủy đơn ${booking.bookingCode}.` });
      detailApi.reload();
      onChanged();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể hủy đơn đặt vé.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!booking) return;
    setNotesSaving(true);
    setFeedback(null);
    try {
      const normalized = notesDraft.trim() || null;
      await request(`/bookings/admin/${booking.id}/notes`, {
        method: 'PATCH',
        body: JSON.stringify({ notes: normalized }),
      });
      setFeedback({ type: 'success', message: 'Đã lưu ghi chú vận hành cho đơn.' });
      detailApi.reload();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể lưu ghi chú.'));
    } finally {
      setNotesSaving(false);
    }
  };

  const passengers = detail?.passengers ?? [];

  return (
    <DetailDrawer
      open={Boolean(booking)}
      title={booking ? `Đơn ${booking.bookingCode}` : ''}
      subtitle={booking ? `${booking.operatorName} · ${booking.routeName}` : undefined}
      onClose={onClose}
      footer={
        booking ? (
          <>
            <Button tone="secondary" size="sm" onClick={() => void handleCopyCode()}>
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-positive" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedCode ? 'Đã sao chép mã vé' : 'Sao chép mã vé'}
            </Button>
            {canConfirm ? (
              <Button
                tone="primary"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setFeedback(null);
                  setConfirmMode('confirm');
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Xác nhận đơn
              </Button>
            ) : null}
            {canCancel ? (
              <Button
                tone="danger"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setFeedback(null);
                  setConfirmMode('cancel');
                }}
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Hủy đơn
              </Button>
            ) : null}
            <Button tone="secondary" size="sm" onClick={onClose}>
              Đóng
            </Button>
          </>
        ) : null
      }
    >
      {booking ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={bookingMark(effectiveStatus).tone}>
              {bookingMark(effectiveStatus).label}
            </StatusPill>
            {booking.paymentStatus ? (
              <StatusPill tone={paymentMark(booking.paymentStatus).tone}>
                Thanh toán: {paymentMark(booking.paymentStatus).label}
              </StatusPill>
            ) : null}
            {detailApi.loading ? (
              <span className="inline-flex items-center gap-1 text-small text-muted">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Đang tải chi tiết…
              </span>
            ) : null}
          </div>

          <ActionBanner feedback={feedback} />

          {confirmMode === 'confirm' ? (
            <ConfirmActionBox
              title={`Xác nhận đơn ${booking.bookingCode}?`}
              description="Đơn đặt vé sẽ chuyển sang trạng thái Đã xác nhận và ghi nhận vào nhật ký hệ thống."
              confirmLabel="Xác nhận ngay"
              confirmTone="primary"
              busy={busy}
              onCancel={() => setConfirmMode(null)}
              onConfirm={() => void handleConfirmBooking()}
            />
          ) : null}

          {confirmMode === 'cancel' ? (
            <ConfirmActionBox
              title={`Hủy đơn đặt vé ${booking.bookingCode}?`}
              description="Thao tác hủy sẽ nhả lại ghế đã đặt. Vui lòng ghi rõ lý do để lưu vết đối soát."
              confirmLabel="Xác nhận hủy đơn"
              confirmTone="danger"
              requireReason
              reasonLabel="Lý do hủy đơn"
              reasonPlaceholder="VD: Khách yêu cầu đổi chuyến / Sai thông tin hành khách…"
              busy={busy}
              onCancel={() => setConfirmMode(null)}
              onConfirm={(reason) => void handleCancelBooking(reason)}
            />
          ) : null}

          <DetailList
            items={[
              { label: 'Mã vé', value: booking.bookingCode, copyValue: booking.bookingCode, mono: true },
              { label: 'Khách đặt', value: booking.customerName },
              { label: 'Email', value: booking.customerEmail, copyValue: booking.customerEmail },
              { label: 'Số điện thoại', value: booking.customerPhone || '—', copyValue: booking.customerPhone || undefined },
              { label: 'Nhà xe', value: booking.operatorName },
              { label: 'Tuyến xe', value: booking.routeName },
              {
                label: 'Ngày khởi hành',
                value: detail?.route?.departureTime
                  ? `${formatDate(booking.departureDate)} · ${formatDateTime(detail.route.departureTime)}`
                  : formatDate(booking.departureDate),
              },
              ...(detail?.pickupPoint
                ? [
                    {
                      label: 'Điểm đón',
                      value: `${detail.pickupPoint.name ?? ''}${detail.pickupPoint.address ? ` (${detail.pickupPoint.address})` : ''}`,
                    },
                  ]
                : []),
              ...(detail?.dropoffPoint
                ? [
                    {
                      label: 'Điểm trả',
                      value: `${detail.dropoffPoint.name ?? ''}${detail.dropoffPoint.address ? ` (${detail.dropoffPoint.address})` : ''}`,
                    },
                  ]
                : []),
              {
                label: 'Ghế đã chọn',
                value:
                  booking.seats.length > 0 ? (
                    <span className="inline-flex flex-wrap justify-end gap-1">
                      {booking.seats.map((seat) => (
                        <span
                          key={seat}
                          className="rounded border border-border bg-raised px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink"
                        >
                          {seat}
                        </span>
                      ))}
                    </span>
                  ) : (
                    '—'
                  ),
              },
              { label: 'Tổng thanh toán', value: <strong>{formatVnd(booking.totalAmount)}</strong> },
              { label: 'Thời gian đặt', value: formatDateTime(booking.createdAt) },
            ]}
          />

          {/* Passenger List */}
          {passengers.length > 0 ? (
            <div>
              <h3 className="font-sans text-[13px] font-semibold text-ink">
                Danh sách hành khách ({passengers.length})
              </h3>
              <ul className="mt-2 space-y-2">
                {passengers.map((p, idx) => (
                  <li
                    key={`${p.seatNumber ?? idx}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-control border border-rule bg-raised/60 px-3 py-2 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{passengerDisplayName(p)}</p>
                      <p className="truncate text-small text-muted">
                        {[p.phone, p.idNumber].filter(Boolean).join(' · ') || 'Không có thông tin bổ sung'}
                      </p>
                    </div>
                    {p.seatNumber ? (
                      <span className="shrink-0 rounded border border-border bg-sheet px-2 py-0.5 font-mono text-[12px] font-semibold text-ink">
                        {p.seatNumber}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Status History */}
          <div>
            <h3 className="font-sans text-[13px] font-semibold text-ink">Mốc trạng thái</h3>
            <ol className="mt-2 space-y-1.5 border-l-2 border-border pl-3 text-small">
              <li>
                <span className="font-semibold text-ink">Tạo đơn:</span>{' '}
                <span className="tabular text-muted">{formatDateTime(booking.createdAt)}</span>
              </li>
              {detail?.paymentDeadline ? (
                <li>
                  <span className="font-semibold text-ink">Hạn thanh toán:</span>{' '}
                  <span className="tabular text-muted">{formatDateTime(detail.paymentDeadline)}</span>
                </li>
              ) : null}
              {detail?.confirmedAt ? (
                <li>
                  <span className="font-semibold text-positive">Xác nhận:</span>{' '}
                  <span className="tabular text-muted">{formatDateTime(detail.confirmedAt)}</span>
                </li>
              ) : null}
              {detail?.cancelledAt ? (
                <li>
                  <span className="font-semibold text-negative">Đã hủy:</span>{' '}
                  <span className="tabular text-muted">{formatDateTime(detail.cancelledAt)}</span>
                  {detail.cancellationReason ? (
                    <p className="mt-0.5 text-muted">Lý do: {detail.cancellationReason}</p>
                  ) : null}
                </li>
              ) : null}
            </ol>
          </div>

          {/* Internal Operational Notes (ADMIN) */}
          {role === 'ADMIN' ? (
            <div className="rounded-card border border-rule bg-raised/50 p-3.5">
              <div className="flex items-center gap-1.5 text-small font-semibold text-ink">
                <FileText className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                Ghi chú nội bộ (ADMIN)
              </div>
              <textarea
                rows={2}
                maxLength={2000}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                disabled={notesSaving}
                placeholder="Ghi chú hỗ trợ CSKH, đối soát hoặc lưu ý đặc biệt…"
                className="mt-2 w-full resize-none rounded-control border border-control bg-sheet px-2.5 py-1.5 text-[13px] text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
              />
              <div className="mt-2 flex justify-end">
                <Button
                  tone="secondary"
                  size="sm"
                  isLoading={notesSaving}
                  onClick={() => void handleSaveNotes()}
                >
                  Lưu ghi chú
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </DetailDrawer>
  );
}

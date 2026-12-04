'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ExternalLink, Loader2, RefreshCw, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';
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
import { formatDateTime, formatVnd } from '@/lib/format';
import { paymentMark, riskMark } from '@/lib/status';
import type { AdminPayment, AdminRole, ItemResponse } from '@/lib/types';

type PaymentFullDetail = {
  id?: string;
  bookingId?: string;
  transactionId?: string;
  providerTransactionId?: string | null;
  bankCode?: string | null;
  status?: AdminPayment['status'];
  paidAt?: string | null;
  expiredAt?: string | null;
  failureReason?: string | null;
  metadata?: unknown;
};

export function PaymentDetailDrawer({
  payment,
  role,
  onClose,
  onChanged,
}: {
  payment: AdminPayment | null;
  role: AdminRole;
  onClose: () => void;
  onChanged: () => void;
}) {
  const detailApi = useApi<ItemResponse<PaymentFullDetail>>(
    payment ? `/payments/${payment.id}` : null
  );
  const detail = detailApi.data?.data;

  const [actionMode, setActionMode] = useState<'resync' | 'refund' | 'cancel' | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [localStatus, setLocalStatus] = useState<AdminPayment['status'] | null>(null);

  useEffect(() => {
    setActionMode(null);
    setFeedback(null);
    setLocalStatus(null);
    setRefundAmount(payment ? String(payment.amount) : '');
  }, [payment]);

  const isAdmin = role === 'ADMIN';
  const effectiveStatus = localStatus ?? detail?.status ?? payment?.status ?? 'PENDING';
  const canResync = isAdmin && (effectiveStatus === 'COMPLETED' || effectiveStatus === 'PROCESSING');
  const canRefund = isAdmin && (effectiveStatus === 'COMPLETED' || effectiveStatus === 'PARTIALLY_REFUNDED');
  const canCancel = effectiveStatus === 'PENDING' || effectiveStatus === 'PROCESSING';

  const handleResync = async (reason: string) => {
    if (!payment) return;
    setBusy(true);
    setFeedback(null);
    try {
      await request(`/payments/admin/${payment.id}/resync`, {
        method: 'POST',
        body: JSON.stringify(reason ? { reason } : {}),
      });
      setActionMode(null);
      setFeedback({ type: 'success', message: `Đã gửi lệnh đồng bộ trạng thái booking cho ${payment.bookingCode}.` });
      detailApi.reload();
      onChanged();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể đồng bộ trạng thái thanh toán.'));
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = async (reason: string) => {
    if (!payment) return;
    const parsedAmount = Number(refundAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > payment.amount) {
      setFeedback({
        type: 'error',
        message: `Số tiền hoàn phải lớn hơn 0 và không vượt quá ${formatVnd(payment.amount)}.`,
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      await request('/payments/refund', {
        method: 'POST',
        body: JSON.stringify({
          paymentId: payment.id,
          amount: parsedAmount,
          reason,
        }),
      });
      setLocalStatus(parsedAmount < payment.amount ? 'PARTIALLY_REFUNDED' : 'REFUNDED');
      setActionMode(null);
      setFeedback({ type: 'success', message: `Đã xử lý hoàn tiền ${formatVnd(parsedAmount)}.` });
      detailApi.reload();
      onChanged();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể xử lý hoàn tiền cho giao dịch này.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCancelPayment = async () => {
    if (!payment) return;
    setBusy(true);
    setFeedback(null);
    try {
      await request(`/payments/${payment.id}/cancel`, { method: 'POST' });
      setLocalStatus('CANCELLED');
      setActionMode(null);
      setFeedback({ type: 'success', message: `Đã hủy lệnh thanh toán chờ cho đơn ${payment.bookingCode}.` });
      detailApi.reload();
      onChanged();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể hủy giao dịch thanh toán.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <DetailDrawer
      open={Boolean(payment)}
      title={payment ? `Giao dịch ${payment.bookingCode}` : ''}
      subtitle={payment?.transactionRef}
      onClose={onClose}
      footer={
        payment ? (
          <>
            {canResync ? (
              <Button
                tone="primary"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setFeedback(null);
                  setActionMode('resync');
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Đối soát / Đồng bộ
              </Button>
            ) : null}
            {canRefund ? (
              <Button
                tone="danger"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setFeedback(null);
                  setActionMode('refund');
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Hoàn tiền
              </Button>
            ) : null}
            {canCancel ? (
              <Button
                tone="danger"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setFeedback(null);
                  setActionMode('cancel');
                }}
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Hủy lệnh chờ
              </Button>
            ) : null}
            <Button tone="secondary" size="sm" onClick={onClose}>
              Đóng
            </Button>
          </>
        ) : null
      }
    >
      {payment ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={paymentMark(effectiveStatus).tone}>
              {paymentMark(effectiveStatus).label}
            </StatusPill>
            <StatusPill tone={riskMark(payment.risk).tone}>
              Rủi ro: {riskMark(payment.risk).label}
            </StatusPill>
            {detailApi.loading ? (
              <span className="inline-flex items-center gap-1 text-small text-muted">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Đang tải chi tiết…
              </span>
            ) : null}
          </div>

          <ActionBanner feedback={feedback} />

          {!isAdmin ? (
            <div className="flex items-start gap-2 rounded-control border border-border bg-raised px-3 py-2 text-small text-muted">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <span>
                Tài khoản Nhà xe chỉ có quyền theo dõi giao dịch. Thao tác đối soát lại và hoàn tiền yêu cầu quyền Quản trị (ADMIN).
              </span>
            </div>
          ) : null}

          {actionMode === 'resync' ? (
            <ConfirmActionBox
              title="Đồng bộ lại trạng thái giao dịch sang Booking?"
              description="Hệ thống sẽ gọi lại booking-service để đồng bộ trạng thái xác nhận cho đơn tương ứng."
              confirmLabel="Đồng bộ ngay"
              confirmTone="primary"
              busy={busy}
              onCancel={() => setActionMode(null)}
              onConfirm={(reason) => void handleResync(reason)}
            />
          ) : null}

          {actionMode === 'refund' ? (
            <div className="space-y-3 rounded-card border border-border bg-raised p-4">
              <div>
                <label htmlFor="refund-amount" className="block text-small font-semibold text-ink">
                  Số tiền hoàn (VND, tối đa {formatVnd(payment.amount)})
                </label>
                <input
                  id="refund-amount"
                  type="number"
                  min={1000}
                  max={payment.amount}
                  step={1000}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  disabled={busy}
                  className="mt-1.5 h-8 w-full rounded-control border border-control bg-sheet px-2.5 text-[13px] tabular text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                />
              </div>
              <ConfirmActionBox
                title="Xác nhận hoàn tiền giao dịch?"
                confirmLabel="Thực hiện hoàn tiền"
                confirmTone="danger"
                requireReason
                reasonLabel="Lý do hoàn tiền"
                reasonPlaceholder="VD: Hủy vé trước 24h theo chính sách / Lỗi trừ tiền trùng…"
                busy={busy}
                onCancel={() => setActionMode(null)}
                onConfirm={(reason) => void handleRefund(reason)}
              />
            </div>
          ) : null}

          {actionMode === 'cancel' ? (
            <ConfirmActionBox
              title={`Hủy lệnh thanh toán chờ ${payment.transactionRef}?`}
              description="Lệnh thanh toán chưa hoàn tất sẽ chuyển sang trạng thái Đã hủy."
              confirmLabel="Xác nhận hủy lệnh"
              confirmTone="danger"
              busy={busy}
              onCancel={() => setActionMode(null)}
              onConfirm={() => void handleCancelPayment()}
            />
          ) : null}

          <DetailList
            items={[
              { label: 'Mã giao dịch', value: payment.transactionRef, copyValue: payment.transactionRef, mono: true },
              {
                label: 'Mã booking',
                value: (
                  <Link
                    href={`/bookings?q=${encodeURIComponent(payment.bookingCode)}`}
                    className="inline-flex items-center gap-1 font-mono font-semibold text-accent hover:underline"
                  >
                    {payment.bookingCode}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ),
                copyValue: payment.bookingCode,
              },
              { label: 'Cổng thanh toán', value: payment.provider },
              { label: 'Phương thức', value: payment.method },
              { label: 'Số tiền', value: <strong>{formatVnd(payment.amount)}</strong> },
              ...(detail?.providerTransactionId
                ? [{ label: 'Mã đối soát cổng', value: detail.providerTransactionId, copyValue: detail.providerTransactionId, mono: true }]
                : []),
              ...(detail?.bankCode ? [{ label: 'Ngân hàng', value: detail.bankCode }] : []),
              { label: 'Thời gian tạo', value: formatDateTime(payment.createdAt) },
              { label: 'Cập nhật gần nhất', value: formatDateTime(payment.updatedAt) },
              ...(detail?.paidAt ? [{ label: 'Thời điểm thanh toán', value: formatDateTime(detail.paidAt) }] : []),
              ...(detail?.failureReason ? [{ label: 'Lý do thất bại', value: detail.failureReason }] : []),
            ]}
          />

          {detail?.metadata ? (
            <div>
              <p className="mb-1.5 text-small font-semibold text-muted">Metadata cổng thanh toán</p>
              <pre className="max-h-56 overflow-auto rounded-card border border-rule bg-raised p-3 font-mono text-[12px] leading-5 text-ink">
                {JSON.stringify(detail.metadata, null, 2)}
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}
    </DetailDrawer>
  );
}

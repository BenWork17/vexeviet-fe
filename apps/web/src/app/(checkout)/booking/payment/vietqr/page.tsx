'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Landmark,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { FadeIn } from '@/components/motion';
import { CountdownTimer } from '@/components/features/booking/CountdownTimer';
import {
  confirmVietQrPayment,
  getPaymentStatus,
  getPaymentStatusByTransactionRef,
  VIETQR_SESSION_STORAGE_KEY,
} from '@/lib/api/payment';
import { parseApiError } from '@/lib/api/client';
import type { PaymentStatus, VietQrPayload } from '@/types/payment';
import {
  formatCurrencyVnd,
  SUPPORT_HOTLINE,
  SUPPORT_HOTLINE_TEL,
} from '@/components/features/booking/Ticket/ticket-utils';

const POLL_INTERVAL_MS = 4000;
const SHOW_SANDBOX_CONFIRM =
  process.env.NODE_ENV !== 'production' ||
  process.env.NEXT_PUBLIC_ENABLE_VIETQR_SANDBOX === 'true';

interface StoredVietQrSession {
  paymentId?: string;
  transactionRef?: string;
  bookingId?: string;
  bookingCode?: string;
  amount?: number;
  expiredAt?: string;
  vietqr?: VietQrPayload;
}

function loadStoredVietQrSession(): StoredVietQrSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(VIETQR_SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredVietQrSession;
  } catch {
    return null;
  }
}

function CopyableDetailRow({
  label,
  value,
  highlight = false,
  copiedField,
  fieldKey,
  onCopy,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  copiedField: string | null;
  fieldKey: string;
  onCopy: (key: string, text: string) => void;
}) {
  const isCopied = copiedField === fieldKey;

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
        highlight
          ? 'border-primary/40 bg-accent'
          : 'border-border bg-background'
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p
          className={`mt-0.5 truncate font-mono text-sm font-extrabold ${
            highlight ? 'text-primary' : 'text-foreground'
          }`}
        >
          {value}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onCopy(fieldKey, value)}
        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
        aria-label={`Sao chép ${label}`}
      >
        {isCopied ? (
          <>
            <Check className="h-3.5 w-3.5 text-success-ink" aria-hidden="true" />
            <span className="text-success-ink">Đã chép</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sao chép</span>
          </>
        )}
      </button>
    </div>
  );
}

function VietQrCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const paymentIdParam = (searchParams.get('paymentId') || '').trim();
  const bookingIdParam = (searchParams.get('bookingId') || '').trim();
  const transactionRefParam = (searchParams.get('transactionRef') || '').trim();

  const [paymentId, setPaymentId] = useState(paymentIdParam);
  const [bookingId, setBookingId] = useState(bookingIdParam);
  const [transactionRef, setTransactionRef] = useState(transactionRefParam);
  const [vietqr, setVietqr] = useState<VietQrPayload | null>(null);
  const [status, setStatus] = useState<PaymentStatus>('PENDING');
  const [isLoading, setIsLoading] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [isConfirmingSandbox, setIsConfirmingSandbox] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [qrImageError, setQrImageError] = useState(false);

  const copiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (copiedTimeoutRef.current) clearTimeout(copiedTimeoutRef.current);
      if (redirectTimeoutRef.current) clearTimeout(redirectTimeoutRef.current);
    };
  }, []);

  const redirectToTicket = useCallback(
    (targetBookingId: string) => {
      if (!targetBookingId || hasRedirectedRef.current) return;
      hasRedirectedRef.current = true;
      try {
        sessionStorage.removeItem(VIETQR_SESSION_STORAGE_KEY);
      } catch {
        // ignore
      }
      redirectTimeoutRef.current = setTimeout(() => {
        router.push(`/booking/ticket/${encodeURIComponent(targetBookingId)}`);
      }, 900);
    },
    [router]
  );

  // Hydrate VietQR payload from sessionStorage + authoritative backend GET /payments/:id
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      const stored = loadStoredVietQrSession();
      const resolvedPaymentId = paymentIdParam || stored?.paymentId || '';
      const resolvedBookingId = bookingIdParam || stored?.bookingId || '';
      const resolvedTxnRef = transactionRefParam || stored?.transactionRef || '';

      if (resolvedPaymentId) setPaymentId(resolvedPaymentId);
      if (resolvedBookingId) setBookingId(resolvedBookingId);
      if (resolvedTxnRef) setTransactionRef(resolvedTxnRef);

      if (stored?.vietqr && (!paymentIdParam || stored.paymentId === paymentIdParam)) {
        setVietqr(stored.vietqr);
      }

      if (!resolvedPaymentId) {
        setIsLoading(false);
        if (!stored?.vietqr) {
          setError('Không tìm thấy mã giao dịch VietQR. Vui lòng tạo lại thanh toán từ đơn đặt vé.');
        }
        return;
      }

      try {
        const detail = await getPaymentStatus(resolvedPaymentId);
        if (cancelled) return;

        if (detail.bookingId) setBookingId(detail.bookingId);
        if (detail.transactionId) setTransactionRef(detail.transactionId);
        if (detail.status) setStatus(detail.status);
        if (detail.vietqr) {
          setVietqr(detail.vietqr);
          setQrImageError(false);
        }

        if (detail.status === 'COMPLETED') {
          redirectToTicket(detail.bookingId || resolvedBookingId);
        }
      } catch (err) {
        if (!cancelled && !stored?.vietqr) {
          const parsed = parseApiError(err);
          setError(
            parsed.requestId
              ? `${parsed.message} (Mã tham chiếu: ${parsed.requestId})`
              : parsed.message
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [paymentIdParam, bookingIdParam, transactionRefParam, redirectToTicket]);

  const checkPaymentNow = useCallback(async () => {
    if (!transactionRef && !paymentId) return;
    setIsChecking(true);
    try {
      if (transactionRef) {
        const res = await getPaymentStatusByTransactionRef(transactionRef);
        setStatus(res.status);
        if (res.bookingId) setBookingId(res.bookingId);
        if (res.status === 'COMPLETED') {
          redirectToTicket(res.bookingId || bookingId);
        }
      } else if (paymentId) {
        const res = await getPaymentStatus(paymentId);
        setStatus(res.status);
        if (res.bookingId) setBookingId(res.bookingId);
        if (res.status === 'COMPLETED') {
          redirectToTicket(res.bookingId || bookingId);
        }
      }
    } catch {
      // Transient polling errors do not overwrite displayed QR instructions
    } finally {
      setIsChecking(false);
    }
  }, [transactionRef, paymentId, bookingId, redirectToTicket]);

  // Auto-poll payment status every 4 seconds while PENDING/PROCESSING
  useEffect(() => {
    if (status !== 'PENDING' && status !== 'PROCESSING') return;
    if (!transactionRef && !paymentId) return;

    const timer = setInterval(() => {
      void checkPaymentNow();
    }, POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [status, transactionRef, paymentId, checkPaymentNow]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      if (copiedTimeoutRef.current) clearTimeout(copiedTimeoutRef.current);
      copiedTimeoutRef.current = setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleDownloadQr = async () => {
    if (!vietqr?.vietqrUrl) return;
    try {
      const response = await fetch(vietqr.vietqrUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `vietqr-${(vietqr.transferContent || 'vexeviet').replace(/\s+/g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      window.open(vietqr.vietqrUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleSandboxConfirm = async () => {
    if (!paymentId || isConfirmingSandbox) return;
    setIsConfirmingSandbox(true);
    setError(null);
    try {
      const confirmed = await confirmVietQrPayment(paymentId);
      setStatus(confirmed.status || 'COMPLETED');
      redirectToTicket(confirmed.bookingId || bookingId);
    } catch (err) {
      const parsed = parseApiError(err);
      setError(
        parsed.requestId
          ? `${parsed.message} (Mã tham chiếu: ${parsed.requestId})`
          : parsed.message
      );
      setIsConfirmingSandbox(false);
    }
  };

  if (isLoading) {
    return (
      <div className="booking-page-loading" role="status" aria-live="polite">
        <Loader2 className="h-6 w-6 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
        <p>Đang khởi tạo mã chuyển khoản VietQR 24/7…</p>
      </div>
    );
  }

  if (status === 'COMPLETED') {
    return (
      <div className="booking-state-page">
        <div className="booking-state-card">
          <span className="booking-state-icon" aria-hidden="true">
            <CheckCircle2 size={28} />
          </span>
          <h1 className="booking-state-title">Đã nhận thanh toán VietQR!</h1>
          <p className="booking-state-text">
            Hệ thống đã xác nhận giao dịch chuyển khoản và phát hành vé điện tử QR cho bạn.
          </p>
          <div className="booking-state-actions">
            <Link
              href={bookingId ? `/booking/ticket/${encodeURIComponent(bookingId)}` : '/profile/bookings'}
              className="booking-action booking-action--inline"
            >
              Mở thẻ lên xe ngay
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!vietqr || status === 'EXPIRED' || status === 'FAILED' || status === 'CANCELLED') {
    return (
      <div className="booking-state-page">
        <div className="booking-state-card">
          <span className="booking-state-icon is-failure" aria-hidden="true">
            <AlertCircle size={26} />
          </span>
          <h1 className="booking-state-title">
            {status === 'EXPIRED'
              ? 'Mã VietQR đã hết hạn'
              : 'Không thể hiển thị mã VietQR'}
          </h1>
          <p className="booking-state-text">
            {error ||
              'Giao dịch chuyển khoản đã hết hiệu lực hoặc bị hủy. Bạn có thể tạo lại mã mới hoặc chọn phương thức khác.'}
          </p>
          <div className="booking-state-actions">
            <Link
              href={
                bookingId
                  ? `/booking/payment?bookingId=${encodeURIComponent(bookingId)}`
                  : '/booking/payment'
              }
              className="booking-action booking-action--inline"
            >
              Chọn lại phương thức thanh toán
            </Link>
            <Link href="/profile/bookings" className="booking-secondary-action">
              Xem lịch sử đặt vé
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <FadeIn className="booking-container booking-container--narrow">
      <Link
        href={
          bookingId
            ? `/booking/payment?bookingId=${encodeURIComponent(bookingId)}`
            : '/booking/payment'
        }
        className="booking-back-link"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Đổi phương thức thanh toán
      </Link>

      <div className="booking-panel-head">
        <div>
          <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-3 py-1 text-xs font-bold text-primary">
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            VietQR NAPAS 24/7 · Tự động xác nhận
          </span>
          <h1 className="booking-title">Quét mã QR để thanh toán</h1>
          <p className="booking-subtitle">
            Mở ứng dụng ngân hàng bất kỳ, quét mã VietQR hoặc sao chép chính xác nội dung chuyển khoản bên dưới.
          </p>
        </div>
        {vietqr.expiresAt ? (
          <CountdownTimer
            expiresAt={vietqr.expiresAt}
            onExpire={() => setStatus('EXPIRED')}
          />
        ) : null}
      </div>

      {error ? (
        <div className="booking-inline-alert" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <div>
            <strong>Thông báo giao dịch</strong>
            <p>{error}</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Left: Dynamic VietQR image */}
        <div className="booking-panel booking-panel--paper flex flex-col items-center text-center">
          <div className="flex w-full items-center justify-center rounded-2xl border border-border bg-white p-4 shadow-hn-sm">
            {!qrImageError && vietqr.vietqrUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={vietqr.vietqrUrl}
                alt={`Mã VietQR chuyển khoản ${vietqr.transferContent}`}
                className="h-auto w-full max-w-[260px] rounded-lg"
                onError={() => setQrImageError(true)}
              />
            ) : (
              <div className="flex h-[240px] w-[240px] flex-col items-center justify-center gap-2 rounded-lg bg-muted p-4 text-xs text-muted-foreground">
                <Landmark className="h-8 w-8 text-primary" aria-hidden="true" />
                <p>Không tải được ảnh QR tự động. Vui lòng sao chép thông tin chuyển khoản bên cạnh.</p>
              </div>
            )}
          </div>

          <p className="mt-3 text-xs font-medium text-muted-foreground">
            Hệ thống tự động kiểm tra giao dịch mỗi 4 giây…
          </p>

          <div className="mt-4 flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={() => void handleDownloadQr()}
              className="booking-secondary-action !min-h-[44px] w-full gap-2 text-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Tải ảnh mã QR
            </button>
            <button
              type="button"
              onClick={() => void checkPaymentNow()}
              disabled={isChecking}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-4 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin motion-reduce:animate-none' : ''}`}
                aria-hidden="true"
              />
              {isChecking ? 'Đang kiểm tra trạng thái...' : 'Kiểm tra trạng thái ngay'}
            </button>
          </div>
        </div>

        {/* Right: Bank transfer details + Sandbox confirm */}
        <div className="booking-panel booking-panel--paper flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="booking-section-title flex items-center gap-2">
              <Landmark className="h-5 w-5 text-primary" aria-hidden="true" />
              Thông tin chuyển khoản nhanh
            </h2>

            <CopyableDetailRow
              label="Ngân hàng thụ hưởng"
              value={`${vietqr.bankName} (${vietqr.bankCode})`}
              fieldKey="bank"
              copiedField={copiedField}
              onCopy={handleCopy}
            />
            <CopyableDetailRow
              label="Số tài khoản"
              value={vietqr.accountNo}
              fieldKey="accountNo"
              copiedField={copiedField}
              onCopy={handleCopy}
            />
            <CopyableDetailRow
              label="Chủ tài khoản"
              value={vietqr.accountName}
              fieldKey="accountName"
              copiedField={copiedField}
              onCopy={handleCopy}
            />
            <CopyableDetailRow
              label="Số tiền cần chuyển"
              value={formatCurrencyVnd(vietqr.amount)}
              highlight
              fieldKey="amount"
              copiedField={copiedField}
              onCopy={() => void handleCopy('amount', String(vietqr.amount))}
            />
            <CopyableDetailRow
              label="Nội dung chuyển khoản (bắt buộc giữ nguyên)"
              value={vietqr.transferContent}
              highlight
              fieldKey="transferContent"
              copiedField={copiedField}
              onCopy={handleCopy}
            />
          </div>

          <div className="space-y-3">
            {SHOW_SANDBOX_CONFIRM && paymentId ? (
              <div className="rounded-xl border border-warning/35 bg-warning-soft p-3.5">
                <p className="text-xs font-semibold text-warning-ink">
                  Môi trường kiểm thử (Sandbox): Bạn có thể mô phỏng xác nhận chuyển khoản VietQR ngay tại đây.
                </p>
                <button
                  type="button"
                  onClick={() => void handleSandboxConfirm()}
                  disabled={isConfirmingSandbox}
                  className="booking-action mt-2.5 !min-h-[44px] text-sm"
                >
                  {isConfirmingSandbox ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                      Đang xác nhận giao dịch...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Xác nhận đã chuyển khoản (Sandbox)
                    </>
                  )}
                </button>
              </div>
            ) : null}

            <div className="booking-secure-note">
              <ShieldCheck size={18} aria-hidden="true" />
              <span>
                Sau khi chuyển khoản thành công, vé QR sẽ tự động xuất hiện. Cần hỗ trợ? Gọi{' '}
                <a href={`tel:${SUPPORT_HOTLINE_TEL}`} className="font-bold text-primary hover:underline">
                  {SUPPORT_HOTLINE}
                </a>
                .
              </span>
            </div>
          </div>
        </div>
      </div>
    </FadeIn>
  );
}

export default function VietQrPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="booking-page-loading" role="status" aria-live="polite">
          <p>Đang tải mã VietQR…</p>
        </div>
      }
    >
      <VietQrCheckoutContent />
    </Suspense>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, X } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from './ui';
import { ApiError } from '@/lib/api';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type ActionFeedback = {
  type: 'success' | 'error';
  message: string;
  requestId?: string;
};

export function formatActionError(err: unknown, fallback = 'Thao tác thất bại. Vui lòng thử lại.'): ActionFeedback {
  if (err instanceof ApiError) {
    return {
      type: 'error',
      message: err.failure.message || fallback,
      requestId: err.failure.requestId,
    };
  }
  if (err instanceof Error && err.message) {
    return { type: 'error', message: err.message };
  }
  return { type: 'error', message: fallback };
}

export function ActionBanner({ feedback }: { feedback: ActionFeedback | null }) {
  if (!feedback) return null;
  const isError = feedback.type === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={clsx(
        'flex items-start gap-2 rounded-control border px-3 py-2.5 text-[13px] leading-5',
        isError
          ? 'border-pill-negative-bg bg-pill-negative-bg text-pill-negative-ink'
          : 'border-pill-positive-bg bg-pill-positive-bg text-pill-positive-ink'
      )}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-medium">{feedback.message}</p>
        {feedback.requestId ? (
          <p className="mt-0.5 font-mono text-[11px] opacity-80">Request ID: {feedback.requestId}</p>
        ) : null}
      </div>
    </div>
  );
}

export function ConfirmActionBox({
  title,
  description,
  confirmLabel,
  confirmTone = 'primary',
  requireReason = false,
  reasonLabel = 'Lý do thực hiện',
  reasonPlaceholder = 'Nhập lý do cụ thể…',
  busy = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  description?: string;
  confirmLabel: string;
  confirmTone?: 'primary' | 'danger';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (requireReason && !trimmed) {
      setLocalError('Vui lòng nhập lý do trước khi xác nhận.');
      return;
    }
    setLocalError(null);
    onConfirm(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-card border border-border bg-raised p-4"
    >
      <p className="text-[13px] font-semibold text-ink">{title}</p>
      {description ? <p className="mt-1 text-small leading-5 text-muted">{description}</p> : null}

      {requireReason ? (
        <div className="mt-3">
          <label className="block text-small font-semibold text-ink">
            {reasonLabel} <span className="text-negative">*</span>
          </label>
          <textarea
            rows={2}
            maxLength={500}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (localError) setLocalError(null);
            }}
            disabled={busy}
            placeholder={reasonPlaceholder}
            className="mt-1.5 w-full resize-none rounded-control border border-control bg-sheet px-2.5 py-1.5 text-[13px] text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60"
          />
          {localError ? (
            <p role="alert" className="mt-1 text-small font-semibold text-negative">
              {localError}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3 flex items-center justify-end gap-2">
        <Button tone="secondary" size="sm" onClick={onCancel} disabled={busy}>
          Hủy bỏ
        </Button>
        <Button tone={confirmTone} size="sm" type="submit" isLoading={busy}>
          {confirmLabel}
        </Button>
      </div>
    </form>
  );
}

export function DetailDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  widthClass = 'max-w-[500px]',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  widthClass?: string;
}) {
  const panelRef = useRef<HTMLElement | null>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }

    const previousActive = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const raf = window.requestAnimationFrame(() => {
      setEntered(true);
      const panel = panelRef.current;
      if (panel) {
        const firstFocusable = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
        (firstFocusable ?? panel).focus();
      }
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousActive?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Đóng bảng chi tiết"
        onClick={onClose}
        className={clsx(
          'absolute inset-0 bg-ink/25 transition-opacity duration-200',
          entered ? 'opacity-100' : 'opacity-0'
        )}
      />
      <aside
        ref={panelRef}
        tabIndex={-1}
        className={clsx(
          'relative z-10 flex h-full w-full flex-col rounded-l-[24px] border-l border-border/70 bg-sheet shadow-2xl transition-transform duration-200 ease-out focus:outline-none',
          widthClass,
          entered ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-rule px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate font-sans text-[18px] font-bold tracking-tight text-ink">{title}</h2>
            {subtitle ? <p className="mt-0.5 truncate text-small text-muted">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-raised text-muted transition-colors duration-[120ms] hover:bg-active hover:text-accent"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

        {footer ? (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-rule bg-ground/80 px-5 py-3.5 sm:px-6">
            {footer}
          </div>
        ) : null}
      </aside>
    </div>
  );
}

export function DetailList({
  items,
}: {
  items: Array<{
    label: string;
    value: React.ReactNode;
    copyValue?: string;
    mono?: boolean;
  }>;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(label);
      window.setTimeout(() => setCopiedKey((cur) => (cur === label ? null : cur)), 1800);
    } catch {
      // Clipboard unavailable in insecure context
    }
  };

  return (
    <dl className="divide-y divide-rule border-t border-b border-rule">
      {items.map((item) => (
        <div key={item.label} className="flex items-start justify-between gap-4 py-2.5 text-[13px]">
          <dt className="shrink-0 text-muted">{item.label}</dt>
          <dd className="flex min-w-0 items-center justify-end gap-1.5 text-right text-ink">
            <span className={item.mono ? 'break-all font-mono text-[12px]' : 'break-words'}>
              {item.value}
            </span>
            {item.copyValue ? (
              <button
                type="button"
                onClick={() => void handleCopy(item.label, item.copyValue!)}
                title={`Sao chép ${item.label}`}
                aria-label={`Sao chép ${item.label}`}
                className="inline-grid h-6 w-6 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-active hover:text-ink"
              >
                {copiedKey === item.label ? (
                  <Check className="h-3.5 w-3.5 text-positive" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

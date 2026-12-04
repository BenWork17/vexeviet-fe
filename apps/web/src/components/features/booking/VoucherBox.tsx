'use client';

import React, { useState } from 'react';
import { CheckCircle2, Loader2, Tag, X } from 'lucide-react';
import { validateVoucher, type ValidateVoucherResponse } from '@/lib/api/bookings';
import { parseApiError } from '@/lib/api/client';
import { formatCurrencyVnd } from './Ticket/ticket-utils';

export interface VoucherSuggestion {
  code: string;
  label: string;
  minOrder: number;
}

export const DEMO_VOUCHER_SUGGESTIONS: VoucherSuggestion[] = [
  { code: 'CHAOBAN', label: 'Giảm 30k (từ 150k)', minOrder: 150000 },
  { code: 'VEXEVUI', label: 'Giảm 10% tối đa 50k', minOrder: 200000 },
  { code: 'KHUHOI10', label: 'Giảm 10% tối đa 80k', minOrder: 300000 },
  { code: 'VXV50K', label: 'Giảm 50k (từ 400k)', minOrder: 400000 },
];

interface VoucherBoxProps {
  subtotal: number;
  routeId?: string;
  operatorId?: string;
  appliedCode?: string;
  appliedDiscount: number;
  onApply: (result: { promoCode: string; discount: number; title?: string }) => void;
  onClear: () => void;
  disabled?: boolean;
}

export function VoucherBox({
  subtotal,
  routeId,
  operatorId,
  appliedCode,
  appliedDiscount,
  onApply,
  onClear,
  disabled = false,
}: VoucherBoxProps) {
  const [inputCode, setInputCode] = useState(appliedCode || '');
  const [isValidating, setIsValidating] = useState(false);
  const [appliedInfo, setAppliedInfo] = useState<ValidateVoucherResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleValidate = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code || disabled || isValidating) return;

    setInputCode(code);
    setIsValidating(true);
    setErrorMessage(null);

    try {
      const result = await validateVoucher({
        code,
        subtotal,
        routeId,
        operatorId,
      });

      if (result.valid && result.discountAmount > 0) {
        setAppliedInfo(result);
        onApply({
          promoCode: result.code || code,
          discount: result.discountAmount,
          title: result.title,
        });
      } else {
        setAppliedInfo(null);
        onClear();
        setErrorMessage(
          result.message ||
            (result.reason === 'MIN_ORDER_NOT_MET'
              ? 'Đơn hàng chưa đạt giá trị tối thiểu để áp dụng mã này.'
              : 'Mã ưu đãi không hợp lệ hoặc đã hết hạn.')
        );
      }
    } catch (err) {
      const parsed = parseApiError(err);
      setErrorMessage(
        parsed.requestId
          ? `${parsed.message} (Mã tham chiếu: ${parsed.requestId})`
          : parsed.message
      );
    } finally {
      setIsValidating(false);
    }
  };

  const handleRemove = () => {
    setAppliedInfo(null);
    setInputCode('');
    setErrorMessage(null);
    onClear();
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
          <Tag className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          Mã ưu đãi (Voucher)
        </span>
      </div>

      {appliedCode && appliedDiscount > 0 ? (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-success/30 bg-success-soft p-3 text-success-ink">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono">{appliedCode}</span>
              <span>· -{formatCurrencyVnd(appliedDiscount)}</span>
            </p>
            {appliedInfo?.title ? (
              <p className="mt-0.5 text-[11px] opacity-90">{appliedInfo.title}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleRemove}
            disabled={disabled}
            aria-label={`Gỡ mã ưu đãi ${appliedCode}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-bold transition-colors hover:bg-card/60"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Gỡ
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(event) => {
                setInputCode(event.target.value.toUpperCase());
                if (errorMessage) setErrorMessage(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void handleValidate(inputCode);
                }
              }}
              placeholder="Nhập mã (VD: VEXEVUI)"
              aria-label="Mã ưu đãi"
              disabled={disabled || isValidating}
              className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 font-mono text-xs font-bold uppercase text-foreground placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={() => void handleValidate(inputCode)}
              disabled={disabled || isValidating || !inputCode.trim()}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isValidating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              Áp dụng
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5" aria-label="Gợi ý mã ưu đãi">
            {DEMO_VOUCHER_SUGGESTIONS.map((item) => {
              const eligible = subtotal >= item.minOrder;
              return (
                <button
                  key={item.code}
                  type="button"
                  disabled={disabled || isValidating}
                  onClick={() => void handleValidate(item.code)}
                  title={item.label}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold transition-colors ${
                    eligible
                      ? 'border-primary/35 bg-card text-primary hover:bg-primary hover:text-primary-foreground'
                      : 'border-border bg-card/60 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <span className="font-mono">{item.code}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {errorMessage ? (
        <p className="text-xs font-semibold text-error-ink" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

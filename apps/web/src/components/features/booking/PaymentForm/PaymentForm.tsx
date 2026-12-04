'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PaymentMethod } from '@/types/payment';
import { cn } from '@/lib/utils';
import { CreditCard, Edit3, Lock, QrCode, Smartphone } from 'lucide-react';
import { CountdownTimer } from '../CountdownTimer';
import {
  formatBusTypeLabel,
  formatCurrencyVnd,
  formatTicketDateTime,
} from '../Ticket/ticket-utils';

export interface PaymentFormProps {
  bookingId: string;
  expiresAt?: string | Date;
  onExpire?: () => void;
  tripDetails: {
    from: string;
    to: string;
    departureTime: string;
    busType: string;
  };
  passengerCount: number;
  amount: number;
  subtotal?: number;
  promoCode?: string;
  discount?: number;
  pickupSummary?: string;
  dropoffSummary?: string;
  canChangeStopPoints?: boolean;
  onMethodSelect: (method: PaymentMethod) => void;
  isProcessing?: boolean;
}

interface PaymentMethodOption {
  id: PaymentMethod;
  name: string;
  description: string;
  tag?: string;
  isSandbox?: boolean;
  icon: 'vietqr' | 'vnpay' | 'wallet';
}

const ENABLE_WALLET_DEMO = process.env.NEXT_PUBLIC_ENABLE_WALLET_DEMO === 'true';

const CORE_PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: 'BANK_TRANSFER',
    name: 'VietQR 24/7 (Chuyển khoản nhanh)',
    description: 'Quét mã QR bằng mọi app ngân hàng Việt Nam — tự động xác nhận tức thì',
    tag: 'Khuyên dùng',
    icon: 'vietqr',
  },
  {
    id: 'VNPAY',
    name: 'Cổng thanh toán VNPAY',
    description: 'Thẻ ATM nội địa, thẻ quốc tế Visa/Mastercard và VNPAY-QR',
    tag: 'An toàn',
    icon: 'vnpay',
  },
];

const DEMO_WALLET_METHODS: PaymentMethodOption[] = [
  {
    id: 'MOMO',
    name: 'Ví điện tử MoMo',
    description: 'Chế độ thử nghiệm Sandbox (đang chờ đối tác cấp phép chính thức)',
    tag: 'Sandbox',
    isSandbox: true,
    icon: 'wallet',
  },
  {
    id: 'ZALOPAY',
    name: 'Ví điện tử ZaloPay',
    description: 'Chế độ thử nghiệm Sandbox (đang chờ đối tác cấp phép chính thức)',
    tag: 'Sandbox',
    isSandbox: true,
    icon: 'wallet',
  },
];

function MethodBadge({ icon }: { icon: PaymentMethodOption['icon'] }) {
  if (icon === 'vietqr') {
    return (
      <span className="booking-pay-badge !bg-primary/12 !text-primary" aria-hidden="true">
        <QrCode className="h-5 w-5" />
      </span>
    );
  }
  if (icon === 'vnpay') {
    return (
      <span className="booking-pay-badge !bg-info-soft !text-info-ink" aria-hidden="true">
        <CreditCard className="h-5 w-5" />
      </span>
    );
  }
  return (
    <span className="booking-pay-badge !bg-warning-soft !text-warning-ink" aria-hidden="true">
      <Smartphone className="h-5 w-5" />
    </span>
  );
}

export function PaymentForm({
  bookingId,
  expiresAt,
  onExpire,
  tripDetails,
  passengerCount,
  amount,
  subtotal,
  promoCode,
  discount = 0,
  pickupSummary,
  dropoffSummary,
  canChangeStopPoints = false,
  onMethodSelect,
  isProcessing = false,
}: PaymentFormProps) {
  // Default select VietQR 24/7 for 1-click checkout readiness
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('BANK_TRANSFER');

  const paymentMethods = ENABLE_WALLET_DEMO
    ? [...CORE_PAYMENT_METHODS, ...DEMO_WALLET_METHODS]
    : CORE_PAYMENT_METHODS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMethod && !isProcessing) {
      onMethodSelect(selectedMethod);
    }
  };

  const formattedAmount = formatCurrencyVnd(amount);

  return (
    <div className="booking-payment">
      {expiresAt ? (
        <div className="booking-payment-countdown">
          <CountdownTimer expiresAt={expiresAt} onExpire={onExpire} />
        </div>
      ) : null}

      <div className="booking-trip-ledger">
        <div className="booking-panel-head">
          <h2 className="booking-section-title">Thông tin chuyến đi</h2>
          <p className="booking-panel-note">Mã giữ chỗ: {bookingId || '—'}</p>
        </div>

        <div className="booking-ledger-row">
          <span>Tuyến đường</span>
          <strong>
            {tripDetails.from || 'Đang cập nhật'} → {tripDetails.to || 'Đang cập nhật'}
          </strong>
        </div>
        <div className="booking-ledger-row">
          <span>Khởi hành</span>
          <strong>{formatTicketDateTime(tripDetails.departureTime)}</strong>
        </div>
        <div className="booking-ledger-row">
          <span>Loại xe</span>
          <strong>{formatBusTypeLabel(tripDetails.busType)}</strong>
        </div>
        <div className="booking-ledger-row">
          <span>Số hành khách</span>
          <strong>{passengerCount} người</strong>
        </div>

        {pickupSummary ? (
          <div className="booking-ledger-row">
            <span>Điểm đón</span>
            <strong>{pickupSummary}</strong>
          </div>
        ) : null}
        {dropoffSummary ? (
          <div className="booking-ledger-row">
            <span>Điểm trả</span>
            <strong>{dropoffSummary}</strong>
          </div>
        ) : null}

        {canChangeStopPoints ? (
          <div className="pt-2 text-right">
            <Link
              href="/booking/passenger-info"
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Đổi điểm đón / điểm trả hoặc mã ưu đãi
            </Link>
          </div>
        ) : null}

        {discount > 0 ? (
          <>
            {typeof subtotal === 'number' && subtotal > 0 ? (
              <div className="booking-ledger-row">
                <span>Tạm tính</span>
                <strong className="font-mono">{formatCurrencyVnd(subtotal)}</strong>
              </div>
            ) : null}
            <div className="booking-ledger-row text-success-ink">
              <span>Mã ưu đãi{promoCode ? ` (${promoCode})` : ''}</span>
              <strong className="font-mono text-success-ink">
                -{formatCurrencyVnd(discount)}
              </strong>
            </div>
          </>
        ) : null}

        <div className="booking-ledger-total">
          <div>
            <p className="booking-summary-total-label">Tổng thanh toán</p>
            <p className="booking-summary-note">Đã bao gồm thuế và phí dịch vụ.</p>
          </div>
          <p className="booking-ledger-amount font-mono">{formattedAmount}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="booking-panel">
        <h2 className="booking-section-title">Chọn phương thức thanh toán</h2>
        <p className="booking-section-hint">
          Ưu tiên VietQR 24/7 để quét mã ngay bằng ứng dụng ngân hàng hoặc dùng cổng VNPAY.
        </p>

        <div className="booking-pay-methods" role="radiogroup" aria-label="Phương thức thanh toán">
          {paymentMethods.map((method) => (
            <label
              key={method.id}
              className={cn(
                'booking-pay-option',
                selectedMethod === method.id && 'is-selected',
                isProcessing && 'is-disabled'
              )}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={method.id}
                checked={selectedMethod === method.id}
                onChange={(e) => setSelectedMethod(e.target.value as PaymentMethod)}
                disabled={isProcessing}
                aria-label={method.name}
              />
              <MethodBadge icon={method.icon} />
              <span className="booking-pay-copy">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="booking-pay-name">{method.name}</span>
                  {method.tag ? (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-bold',
                        method.isSandbox
                          ? 'bg-warning-soft text-warning-ink'
                          : method.id === 'BANK_TRANSFER'
                            ? 'bg-primary/15 text-primary'
                            : 'bg-info-soft text-info-ink'
                      )}
                    >
                      {method.tag}
                    </span>
                  ) : null}
                </span>
                <span className="booking-pay-desc">{method.description}</span>
              </span>
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={!selectedMethod || isProcessing}
          aria-busy={isProcessing}
          aria-label={`Thanh toán ${formattedAmount}`}
          className="booking-action booking-pay-submit"
        >
          {isProcessing
            ? selectedMethod === 'BANK_TRANSFER'
              ? 'Đang tạo mã VietQR…'
              : 'Đang chuyển đến cổng thanh toán…'
            : selectedMethod === 'BANK_TRANSFER'
              ? `Tạo mã VietQR · ${formattedAmount}`
              : `Thanh toán ${formattedAmount}`}
        </button>

        <div className="booking-secure-note">
          <Lock size={18} aria-hidden="true" />
          <span>
            <strong>Thanh toán an toàn.</strong> Chúng tôi không lưu trữ thông tin thẻ hay tài khoản ngân hàng của bạn.
          </span>
        </div>
      </form>
    </div>
  );
}

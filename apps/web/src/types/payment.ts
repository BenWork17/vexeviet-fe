export type PaymentMethod = 'VNPAY' | 'MOMO' | 'ZALOPAY' | 'BANK_TRANSFER' | 'CASH';

export type PaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export interface VietQrPayload {
  vietqrUrl: string;
  bankId?: string;
  bankCode: string;
  bankName: string;
  accountNo: string;
  accountName: string;
  amount: number;
  transferContent: string;
  expiresAt: string;
}

export interface InitiatePaymentRequest {
  bookingId: string;
  paymentMethod: PaymentMethod;
  amount: number;
  returnUrl: string;
}

export interface InitiatePaymentResponse {
  success: boolean;
  paymentId?: string;
  paymentUrl: string;
  transactionId: string;
  expiredAt?: string;
  vietqr?: VietQrPayload;
}

export interface PaymentDetailResponse {
  id: string;
  bookingId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId: string;
  paymentUrl?: string | null;
  paidAt?: string | null;
  expiredAt?: string | null;
  createdAt?: string;
  vietqr?: VietQrPayload;
}

export interface ConfirmVietQrResponse {
  paymentId: string;
  bookingId: string;
  bookingCode: string;
  status: PaymentStatus;
  bookingSynced: boolean;
  paidAt: string;
}

// Params received from backend VNPay redirect
export interface VNPayResultParams {
  success: boolean;
  status: PaymentStatus;
  paymentId: string;
  transactionId: string;
  bankCode: string;
  message: string;
  responseCode: string;
}

// Internal payment result used in UI
export interface PaymentResultParams {
  success: boolean;
  status: PaymentStatus;
  paymentId?: string;
  transactionId?: string;
  bankCode?: string;
  message?: string;
  responseCode?: string;
  bookingId?: string;
}

export interface PaymentStatusPollingResponse {
  paymentId: string;
  bookingId: string;
  transactionRef: string;
  status: PaymentStatus;
  isFinal: boolean;
  paidAt: string | null;
  expiredAt: string | null;
}

import {
  ConfirmVietQrResponse,
  InitiatePaymentResponse,
  PaymentDetailResponse,
  PaymentMethod,
  PaymentStatusPollingResponse,
} from '@/types/payment';
import { mockInitiatePayment } from './mock/payment';
import apiClient, { parseApiError } from './client';
import { API_ENDPOINTS } from '@vexeviet/types';

const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_PAYMENT === 'true';

export const VIETQR_SESSION_STORAGE_KEY = 'vexeviet_vietqr_session';

function wrapPaymentError(error: unknown): Error {
  const parsed = parseApiError(error);
  const reqSuffix = parsed.requestId ? ` (Mã tham chiếu: ${parsed.requestId})` : '';
  const wrapped = new Error(`${parsed.message}${reqSuffix}`) as Error & {
    code?: string;
    requestId?: string;
    status?: number;
  };
  wrapped.code = parsed.code;
  wrapped.requestId = parsed.requestId;
  wrapped.status = parsed.status;
  return wrapped;
}

/**
 * Create payment and get redirect URL / VietQR payload
 * POST /api/v1/payments
 */
export async function initiatePayment(
  bookingId: string,
  paymentMethod: PaymentMethod,
  amount: number,
  _bankCode?: string
): Promise<InitiatePaymentResponse> {
  if (USE_MOCK_API) {
    const returnUrl = `${window.location.origin}/payment/result`;
    return mockInitiatePayment({
      bookingId,
      paymentMethod,
      amount,
      returnUrl,
    });
  }

  try {
    const { data } = await apiClient.post(API_ENDPOINTS.PAYMENTS_CREATE, {
      bookingId,
      amount,
      method: paymentMethod,
      language: 'vn',
    });

    const paymentData = data.data || data;

    return {
      success: true,
      ...(paymentData.paymentId ? { paymentId: paymentData.paymentId } : {}),
      paymentUrl: paymentData.paymentUrl,
      transactionId: paymentData.transactionId || paymentData.paymentId || bookingId,
      ...(paymentData.expiredAt ? { expiredAt: paymentData.expiredAt } : {}),
      ...(paymentData.vietqr ? { vietqr: paymentData.vietqr } : {}),
    };
  } catch (error: unknown) {
    throw wrapPaymentError(error);
  }
}

/**
 * Get payment detail (including VietQR payload when method === BANK_TRANSFER)
 * GET /api/v1/payments/:paymentId
 */
export async function getPaymentStatus(paymentId: string): Promise<PaymentDetailResponse> {
  const { data } = await apiClient.get(API_ENDPOINTS.PAYMENTS_BY_ID(paymentId));
  return data.data || data;
}

/**
 * Poll payment status by transactionRef
 * GET /api/v1/payments/status?transactionRef=...
 */
export async function getPaymentStatusByTransactionRef(
  transactionRef: string
): Promise<PaymentStatusPollingResponse> {
  const { data } = await apiClient.get(API_ENDPOINTS.PAYMENTS_STATUS, {
    params: { transactionRef },
  });

  return data.data || data;
}

/**
 * Confirm a VietQR payment in non-production / sandbox mode
 * POST /api/v1/payments/:paymentId/confirm-vietqr
 */
export async function confirmVietQrPayment(
  paymentId: string
): Promise<ConfirmVietQrResponse> {
  try {
    const { data } = await apiClient.post(
      `/payments/${encodeURIComponent(paymentId)}/confirm-vietqr`
    );
    return data.data || data;
  } catch (error: unknown) {
    throw wrapPaymentError(error);
  }
}

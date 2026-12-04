import { afterEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import apiClient from '../client';
import { confirmVietQrPayment, getPaymentStatus, initiatePayment } from '../payment';

describe('Payment API client (initiatePayment)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('unwraps nested payment payload and returns redirect URL + transactionId', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          paymentUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_TxnRef=TX123',
          transactionId: 'TX123',
        },
      },
    });

    const result = await initiatePayment('booking-1', 'VNPAY', 350000);
    expect(result).toEqual({
      success: true,
      paymentUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_TxnRef=TX123',
      transactionId: 'TX123',
    });
  });

  it('normalises backend error envelope via parseApiError and attaches requestId/code/status', async () => {
    const headers = new AxiosHeaders({ 'x-request-id': 'req-pay-901' });
    const axiosErr = new AxiosError(
      'Request failed with status code 409',
      'ERR_BAD_REQUEST',
      { headers },
      null,
      {
        data: {
          success: false,
          error: {
            code: 'BOOKING_EXPIRED',
            message: 'Đơn đặt vé đã hết hạn thanh toán',
          },
          requestId: 'req-pay-901',
        },
        status: 409,
        statusText: 'Conflict',
        headers,
        config: { headers },
      },
    );

    vi.spyOn(apiClient, 'post').mockRejectedValueOnce(axiosErr);

    await expect(initiatePayment('booking-expired', 'VNPAY', 250000)).rejects.toMatchObject({
      message: 'Đơn đặt vé đã hết hạn thanh toán (Mã tham chiếu: req-pay-901)',
      code: 'BOOKING_EXPIRED',
      requestId: 'req-pay-901',
      status: 409,
    });
  });

  it('returns VietQR payload for BANK_TRANSFER and confirms sandbox VietQR payment', async () => {
    const vietqrPayload = {
      vietqrUrl: 'https://img.vietqr.io/image/970422-0388899900-compact2.png',
      bankId: '970422',
      bankCode: 'MB',
      bankName: 'MB Bank',
      accountNo: '0388899900',
      accountName: 'VEXEVIET JSC',
      amount: 320000,
      transferContent: 'VXV VXV892041',
      expiresAt: '2026-06-15T10:15:00.000Z',
    };

    vi.spyOn(apiClient, 'post')
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            paymentId: 'pay-vietqr-1',
            paymentUrl: '/booking/payment/vietqr?paymentId=pay-vietqr-1',
            transactionId: 'VQR-TX-1',
            expiredAt: '2026-06-15T10:15:00.000Z',
            vietqr: vietqrPayload,
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            paymentId: 'pay-vietqr-1',
            bookingId: 'booking-1',
            bookingCode: 'VXV892041',
            status: 'COMPLETED',
            bookingSynced: true,
            paidAt: '2026-06-15T10:05:00.000Z',
          },
        },
      });

    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          paymentId: 'pay-vietqr-1',
          bookingId: 'booking-1',
          amount: 320000,
          method: 'BANK_TRANSFER',
          status: 'PENDING',
          transactionId: 'VQR-TX-1',
          vietqr: vietqrPayload,
        },
      },
    });

    const initiated = await initiatePayment('booking-1', 'BANK_TRANSFER', 320000);
    expect(initiated.paymentId).toBe('pay-vietqr-1');
    expect(initiated.vietqr?.bankCode).toBe('MB');
    expect(initiated.vietqr?.transferContent).toBe('VXV VXV892041');

    const detail = await getPaymentStatus('pay-vietqr-1');
    expect(detail.status).toBe('PENDING');
    expect(detail.vietqr?.accountNo).toBe('0388899900');

    const confirmed = await confirmVietQrPayment('pay-vietqr-1');
    expect(confirmed.status).toBe('COMPLETED');
    expect(confirmed.bookingSynced).toBe(true);
  });
});

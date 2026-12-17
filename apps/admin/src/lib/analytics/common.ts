import { CHART_PALETTE, SEMANTIC_COLORS } from '@/components/charts';
import type {
  BookingStatus,
  BusType,
  OperatorStatus,
  PaymentStatus,
  RouteStatus,
  UserStatus,
} from '../types';

export function dayKey(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function monthKey(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
}

export function formatDayShort(key: string): string {
  const [year, month, day] = key.split('-');
  if (!year || !month || !day) return key;
  return `${day}/${month}`;
}

export function formatMonthShort(key: string): string {
  const [year, month] = key.split('-');
  if (!year || !month) return key;
  return `T${Number(month)}/${year.slice(2)}`;
}

export const BOOKING_STATUS_COLORS: Record<BookingStatus, string> = {
  COMPLETED: SEMANTIC_COLORS.positive,
  CONFIRMED: SEMANTIC_COLORS.accent,
  PENDING: SEMANTIC_COLORS.warning,
  EXPIRED: SEMANTIC_COLORS.negative,
  CANCELLED: SEMANTIC_COLORS.neutral,
};

export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, string> = {
  COMPLETED: SEMANTIC_COLORS.positive,
  PROCESSING: SEMANTIC_COLORS.info,
  PENDING: SEMANTIC_COLORS.warning,
  FAILED: SEMANTIC_COLORS.negative,
  EXPIRED: SEMANTIC_COLORS.negative,
  REFUNDED: SEMANTIC_COLORS.teal,
  PARTIALLY_REFUNDED: SEMANTIC_COLORS.accentSoft,
  CANCELLED: SEMANTIC_COLORS.neutral,
};

export const BUS_TYPE_COLORS: Record<BusType, string> = {
  LIMOUSINE: SEMANTIC_COLORS.accent,
  SLEEPER: SEMANTIC_COLORS.info,
  VIP: SEMANTIC_COLORS.warning,
  STANDARD: SEMANTIC_COLORS.positive,
};

export const ROUTE_STATUS_COLORS: Record<RouteStatus, string> = {
  ACTIVE: SEMANTIC_COLORS.positive,
  INACTIVE: SEMANTIC_COLORS.warning,
  DELETED: SEMANTIC_COLORS.negative,
};

export const ACCOUNT_STATUS_COLORS: Record<OperatorStatus | UserStatus, string> = {
  ACTIVE: SEMANTIC_COLORS.positive,
  PENDING_VERIFICATION: SEMANTIC_COLORS.warning,
  SUSPENDED: SEMANTIC_COLORS.negative,
  DELETED: SEMANTIC_COLORS.neutral,
};

export const PROVIDER_COLORS: Record<string, string> = {
  VNPay: '#f97316',
  VNPAY: '#f97316',
  Momo: '#fb923c',
  MOMO: '#fb923c',
  ZaloPay: '#0284c7',
  ZALOPAY: '#0284c7',
  BankTransfer: '#16a34a',
  BANK_TRANSFER: '#16a34a',
  Cash: '#d97706',
  CASH: '#d97706',
};

export const PROVIDER_DISPLAY: Record<string, string> = {
  VNPay: 'VNPay',
  VNPAY: 'VNPay',
  Momo: 'MoMo',
  MOMO: 'MoMo',
  ZaloPay: 'ZaloPay',
  ZALOPAY: 'ZaloPay',
  BankTransfer: 'Chuyển khoản',
  BANK_TRANSFER: 'Chuyển khoản',
  Cash: 'Tiền mặt',
  CASH: 'Tiền mặt',
};

export function paletteAt(index: number): string {
  return CHART_PALETTE[index % CHART_PALETTE.length] ?? SEMANTIC_COLORS.accent;
}

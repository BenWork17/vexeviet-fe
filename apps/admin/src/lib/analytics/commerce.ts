import type {
  AreaSeriesPoint,
  DonutSlice,
  HorizontalBarItem,
  VerticalBarDatum,
} from '@/components/charts';
import { bookingMark, paymentMark } from '../status';
import type {
  AdminBooking,
  AdminPayment,
  AdminPaymentSummary,
  BookingStatus,
  DashboardPoint,
  PaymentStatus,
} from '../types';
import {
  BOOKING_STATUS_COLORS,
  PAYMENT_STATUS_COLORS,
  PROVIDER_COLORS,
  PROVIDER_DISPLAY,
  dayKey,
  formatDayShort,
  paletteAt,
} from './common';

/** Maps raw status points from `/bookings/admin/dashboard` into semantic Vietnamese donut slices. */
export function mapBookingStatusSummary(points: DashboardPoint[]): DonutSlice[] {
  return points
    .map((point, idx) => {
      const upper = point.label.toUpperCase() as BookingStatus;
      const mark = bookingMark(upper);
      if (mark) {
        return {
          id: upper,
          label: mark.label,
          value: point.value,
          color: BOOKING_STATUS_COLORS[upper],
        };
      }
      return {
        id: point.label,
        label: point.label,
        value: point.value,
        color: paletteAt(idx),
      };
    })
    .sort((a, b) => b.value - a.value);
}

/** Normalizes provider trend labels from `/payments/admin/summary`. */
export function mapProviderSummary(points: DashboardPoint[]): DonutSlice[] {
  return points
    .map((point, idx) => ({
      id: point.label,
      label: PROVIDER_DISPLAY[point.label] ?? point.label,
      value: point.value,
      color: PROVIDER_COLORS[point.label] ?? paletteAt(idx),
    }))
    .sort((a, b) => b.value - a.value);
}

/** Maps raw `countByStatus` from `/payments/admin/summary`. */
export function mapPaymentStatusSummary(points: DashboardPoint[]): DonutSlice[] {
  return points
    .map((point, idx) => {
      const upper = point.label.toUpperCase() as PaymentStatus;
      const mark = paymentMark(upper);
      if (mark) {
        return {
          id: upper,
          label: mark.label,
          value: point.value,
          color: PAYMENT_STATUS_COLORS[upper],
        };
      }
      return {
        id: point.label,
        label: point.label,
        value: point.value,
        color: paletteAt(idx),
      };
    })
    .sort((a, b) => b.value - a.value);
}

/** Aggregates bookings for Bookings page & Dashboard top-route widgets. */
export function aggregateBookingsAnalytics(bookings: AdminBooking[]) {
  const statusMap = new Map<BookingStatus, number>();
  const dailyMap = new Map<string, { revenue: number; count: number; seats: number }>();
  const routeMap = new Map<
    string,
    { name: string; operatorName: string; revenue: number; count: number; seats: number }
  >();

  let totalRevenue = 0;
  let totalSeats = 0;

  for (const booking of bookings) {
    statusMap.set(booking.status, (statusMap.get(booking.status) ?? 0) + 1);
    const seatCount = booking.seats.length;
    totalSeats += seatCount;

    const countsAsRevenue = booking.status !== 'CANCELLED' && booking.status !== 'EXPIRED';
    if (countsAsRevenue) {
      totalRevenue += booking.totalAmount;
    }

    const dk = dayKey(booking.createdAt);
    if (dk) {
      const current = dailyMap.get(dk) ?? { revenue: 0, count: 0, seats: 0 };
      current.count += 1;
      current.seats += seatCount;
      if (countsAsRevenue) current.revenue += booking.totalAmount;
      dailyMap.set(dk, current);
    }

    const routeKey = booking.routeId || booking.routeName;
    const routeEntry = routeMap.get(routeKey) ?? {
      name: booking.routeName || 'Chưa rõ tuyến',
      operatorName: booking.operatorName,
      revenue: 0,
      count: 0,
      seats: 0,
    };
    routeEntry.count += 1;
    routeEntry.seats += seatCount;
    if (countsAsRevenue) routeEntry.revenue += booking.totalAmount;
    routeMap.set(routeKey, routeEntry);
  }

  const statusSlices: DonutSlice[] = Array.from(statusMap.entries())
    .map(([status, value]) => ({
      id: status,
      label: bookingMark(status)?.label ?? status,
      value,
      color: BOOKING_STATUS_COLORS[status],
    }))
    .sort((a, b) => b.value - a.value);

  const sortedDays = Array.from(dailyMap.entries()).sort(([a], [b]) => a.localeCompare(b));
  const dailyRevenueAndCount: AreaSeriesPoint[] = sortedDays.map(([key, stats]) => ({
    label: formatDayShort(key),
    value: stats.revenue,
    secondaryValue: stats.count,
    sublabel: `${stats.seats} ghế`,
  }));

  const dailyBookingCount: AreaSeriesPoint[] = sortedDays.map(([key, stats]) => ({
    label: formatDayShort(key),
    value: stats.count,
    sublabel: `${stats.seats} ghế`,
  }));

  const routeEntries = Array.from(routeMap.entries());
  const topRoutesByRevenue: HorizontalBarItem[] = [...routeEntries]
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 6)
    .map(([id, item], idx) => ({
      id,
      label: item.name,
      sublabel: `${item.operatorName} · ${item.count} booking · ${item.seats} ghế`,
      value: item.revenue,
      color: paletteAt(idx),
    }));

  const topRoutesBySeats: HorizontalBarItem[] = [...routeEntries]
    .sort((a, b) => b[1].seats - a[1].seats || b[1].count - a[1].count)
    .slice(0, 6)
    .map(([id, item], idx) => ({
      id,
      label: item.name,
      sublabel: `${item.operatorName} · ${item.count} booking`,
      value: item.seats,
      color: paletteAt(idx),
    }));

  return {
    totalCount: bookings.length,
    totalRevenue,
    totalSeats,
    statusSlices,
    dailyRevenueAndCount,
    dailyBookingCount,
    topRoutesByRevenue,
    topRoutesBySeats,
  };
}

/** Aggregates payments from loaded rows + backend `/payments/admin/summary`. */
export function aggregatePaymentsAnalytics(
  payments: AdminPayment[],
  summary?: AdminPaymentSummary | null
) {
  const statusAmountMap = new Map<PaymentStatus, { amount: number; count: number }>();
  const providerMap = new Map<string, { amount: number; count: number }>();
  const dailyMap = new Map<
    string,
    { completedAmount: number; totalAmount: number; count: number }
  >();

  for (const payment of payments) {
    const curStatus = statusAmountMap.get(payment.status) ?? { amount: 0, count: 0 };
    curStatus.amount += payment.amount;
    curStatus.count += 1;
    statusAmountMap.set(payment.status, curStatus);

    const providerKey = payment.provider || payment.method;
    const curProv = providerMap.get(providerKey) ?? { amount: 0, count: 0 };
    curProv.amount += payment.amount;
    curProv.count += 1;
    providerMap.set(providerKey, curProv);

    const dk = dayKey(payment.createdAt);
    if (dk) {
      const curDay = dailyMap.get(dk) ?? { completedAmount: 0, totalAmount: 0, count: 0 };
      curDay.totalAmount += payment.amount;
      curDay.count += 1;
      if (payment.status === 'COMPLETED') {
        curDay.completedAmount += payment.amount;
      }
      dailyMap.set(dk, curDay);
    }
  }

  const statusOrder: PaymentStatus[] = [
    'COMPLETED',
    'PENDING',
    'PROCESSING',
    'FAILED',
    'EXPIRED',
    'REFUNDED',
    'PARTIALLY_REFUNDED',
    'CANCELLED',
  ];

  const amountByStatusBars: VerticalBarDatum[] = statusOrder
    .filter((st) => statusAmountMap.has(st))
    .map((st) => {
      const entry = statusAmountMap.get(st)!;
      return {
        id: st,
        label: paymentMark(st).label,
        sublabel: `${entry.count} giao dịch`,
        values: { amount: entry.amount, count: entry.count },
        color: PAYMENT_STATUS_COLORS[st],
      };
    });

  const summaryStatusBars: VerticalBarDatum[] = summary
    ? mapPaymentStatusSummary(summary.countByStatus).map((slice) => ({
        id: slice.id,
        label: slice.label,
        values: { count: slice.value },
        color: slice.color,
      }))
    : amountByStatusBars;

  const providerSlices: DonutSlice[] =
    summary && summary.providerTrend.length > 0
      ? mapProviderSummary(summary.providerTrend)
      : Array.from(providerMap.entries())
          .map(([key, val], idx) => ({
            id: key,
            label: PROVIDER_DISPLAY[key] ?? key,
            value: val.count,
            color: PROVIDER_COLORS[key] ?? paletteAt(idx),
          }))
          .sort((a, b) => b.value - a.value);

  const dailyPaymentTrend: AreaSeriesPoint[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, val]) => ({
      label: formatDayShort(key),
      value: val.completedAmount,
      secondaryValue: val.count,
      sublabel: `Tổng lệnh: ${val.totalAmount.toLocaleString('vi-VN')}đ`,
    }));

  return {
    amountByStatusBars,
    summaryStatusBars,
    providerSlices,
    dailyPaymentTrend,
  };
}

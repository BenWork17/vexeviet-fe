import {
  SEMANTIC_COLORS,
  type AreaSeriesPoint,
  type DonutSlice,
  type HorizontalBarItem,
  type SegmentedBarItem,
  type VerticalBarDatum,
} from '@/components/charts';
import {
  accountMark,
  busTypeLabel,
  roleLabelShort,
  routeMark,
  severityMark,
} from '../status';
import type {
  AdminOperator,
  AdminReview,
  AdminReviewStats,
  AdminRoute,
  AdminUser,
  AuditLogItem,
  BusType,
  OperatorStatus,
  RouteStatus,
  UserStatus,
} from '../types';
import {
  ACCOUNT_STATUS_COLORS,
  BUS_TYPE_COLORS,
  ROUTE_STATUS_COLORS,
  dayKey,
  formatDayShort,
  formatMonthShort,
  monthKey,
  paletteAt,
} from './common';

/** Aggregates route fleet & pricing analytics. */
export function aggregateRoutesAnalytics(routes: AdminRoute[]) {
  const busTypeMap = new Map<BusType, { count: number; totalPrice: number; totalSeats: number }>();
  const statusMap = new Map<RouteStatus, number>();

  let totalPrice = 0;
  let knownSeatRoutes = 0;
  let totalCapacity = 0;
  let totalBookedSeats = 0;

  for (const route of routes) {
    totalPrice += route.price;
    statusMap.set(route.status, (statusMap.get(route.status) ?? 0) + 1);

    const curBus = busTypeMap.get(route.busType) ?? { count: 0, totalPrice: 0, totalSeats: 0 };
    curBus.count += 1;
    curBus.totalPrice += route.price;
    curBus.totalSeats += route.totalSeats ?? 0;
    busTypeMap.set(route.busType, curBus);

    if (route.totalSeats !== null && route.totalSeats > 0 && route.availableSeats !== null) {
      knownSeatRoutes += 1;
      totalCapacity += route.totalSeats;
      totalBookedSeats += Math.max(0, route.totalSeats - route.availableSeats);
    }
  }

  const busTypeSlices: DonutSlice[] = Array.from(busTypeMap.entries())
    .map(([busType, stats]) => ({
      id: busType,
      label: busTypeLabel[busType],
      value: stats.count,
      color: BUS_TYPE_COLORS[busType],
    }))
    .sort((a, b) => b.value - a.value);

  const avgPriceByBusType: VerticalBarDatum[] = Array.from(busTypeMap.entries())
    .map(([busType, stats]) => ({
      id: busType,
      label: busTypeLabel[busType],
      sublabel: `${stats.count} tuyến`,
      values: {
        avgPrice: stats.count > 0 ? Math.round(stats.totalPrice / stats.count) : 0,
      },
      color: BUS_TYPE_COLORS[busType],
    }))
    .sort((a, b) => (b.values.avgPrice ?? 0) - (a.values.avgPrice ?? 0));

  const statusSegments: SegmentedBarItem[] = (['ACTIVE', 'INACTIVE', 'DELETED'] as RouteStatus[])
    .filter((st) => statusMap.has(st))
    .map((st) => ({
      id: st,
      label: routeMark(st).label,
      value: statusMap.get(st) ?? 0,
      color: ROUTE_STATUS_COLORS[st],
    }));

  const topRoutesByPrice: HorizontalBarItem[] = [...routes]
    .sort((a, b) => b.price - a.price)
    .slice(0, 6)
    .map((r, idx) => ({
      id: r.id,
      label: r.name || `${r.origin} – ${r.destination}`,
      sublabel: `${r.operatorName} · ${busTypeLabel[r.busType]}${r.totalSeats ? ` · ${r.totalSeats} ghế` : ''}`,
      value: r.price,
      color: BUS_TYPE_COLORS[r.busType] ?? paletteAt(idx),
    }));

  const topRoutesByOccupancy: HorizontalBarItem[] = routes
    .filter((r) => r.totalSeats !== null && r.totalSeats > 0 && r.availableSeats !== null)
    .map((r) => {
      const booked = Math.max(0, (r.totalSeats ?? 0) - (r.availableSeats ?? 0));
      const pct = Math.round((booked / (r.totalSeats ?? 1)) * 100);
      return {
        id: r.id,
        label: r.name || `${r.origin} – ${r.destination}`,
        sublabel: `${r.operatorName} · Đã đặt ${booked}/${r.totalSeats} ghế`,
        value: pct,
        color:
          pct >= 80
            ? SEMANTIC_COLORS.positive
            : pct >= 40
              ? SEMANTIC_COLORS.info
              : SEMANTIC_COLORS.warning,
      };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const averagePrice = routes.length > 0 ? Math.round(totalPrice / routes.length) : 0;
  const averageOccupancy =
    totalCapacity > 0 ? Math.round((totalBookedSeats / totalCapacity) * 100) : null;

  return {
    averagePrice,
    averageOccupancy,
    knownSeatRoutes,
    totalCapacity,
    busTypeSlices,
    avgPriceByBusType,
    statusSegments,
    topRoutesByPrice,
    topRoutesByOccupancy,
  };
}

/** Aggregates operator status, fleet capacity, and monthly booking ranking. */
export function aggregateOperatorsAnalytics(operators: AdminOperator[]) {
  const statusMap = new Map<OperatorStatus, number>();
  const joinedMonthMap = new Map<string, number>();

  let totalActiveRoutes = 0;
  let totalMonthlyBookings = 0;

  for (const op of operators) {
    statusMap.set(op.status, (statusMap.get(op.status) ?? 0) + 1);
    totalActiveRoutes += op.activeRoutes;
    totalMonthlyBookings += op.monthlyBookings;

    const mk = monthKey(op.createdAt);
    if (mk) {
      joinedMonthMap.set(mk, (joinedMonthMap.get(mk) ?? 0) + 1);
    }
  }

  const statusSlices: DonutSlice[] = Array.from(statusMap.entries())
    .map(([status, value]) => ({
      id: status,
      label: accountMark(status).label,
      value,
      color: ACCOUNT_STATUS_COLORS[status],
    }))
    .sort((a, b) => b.value - a.value);

  const topByBookings: HorizontalBarItem[] = [...operators]
    .sort((a, b) => b.monthlyBookings - a.monthlyBookings || b.activeRoutes - a.activeRoutes)
    .slice(0, 6)
    .map((op, idx) => ({
      id: op.id,
      label: op.name,
      sublabel: `${op.activeRoutes} tuyến đang mở · ${accountMark(op.status).label}`,
      value: op.monthlyBookings,
      color: paletteAt(idx),
    }));

  const topByRoutes: HorizontalBarItem[] = [...operators]
    .sort((a, b) => b.activeRoutes - a.activeRoutes || b.monthlyBookings - a.monthlyBookings)
    .slice(0, 6)
    .map((op, idx) => ({
      id: op.id,
      label: op.name,
      sublabel: `${op.monthlyBookings.toLocaleString('vi-VN')} booking/tháng · ${accountMark(op.status).label}`,
      value: op.activeRoutes,
      color: paletteAt(idx),
    }));

  const onboardingTrend: AreaSeriesPoint[] = Array.from(joinedMonthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, count]) => ({
      label: formatMonthShort(key),
      value: count,
    }));

  return {
    totalActiveRoutes,
    totalMonthlyBookings,
    statusSlices,
    topByBookings,
    topByRoutes,
    onboardingTrend,
  };
}

/** Aggregates user roles, statuses, verification coverage, and signup timeline. */
export function aggregateUsersAnalytics(users: AdminUser[]) {
  const roleMap = new Map<'ADMIN' | 'OPERATOR' | 'CUSTOMER', number>();
  const statusMap = new Map<UserStatus, number>();
  const dayMap = new Map<string, number>();

  let emailVerified = 0;
  let phoneVerified = 0;

  for (const user of users) {
    roleMap.set(user.role, (roleMap.get(user.role) ?? 0) + 1);
    statusMap.set(user.status, (statusMap.get(user.status) ?? 0) + 1);
    if (user.isEmailVerified) emailVerified += 1;
    if (user.isPhoneVerified) phoneVerified += 1;

    const dk = dayKey(user.createdAt);
    if (dk) {
      dayMap.set(dk, (dayMap.get(dk) ?? 0) + 1);
    }
  }

  const ROLE_COLORS: Record<'ADMIN' | 'OPERATOR' | 'CUSTOMER', string> = {
    CUSTOMER: SEMANTIC_COLORS.info,
    OPERATOR: SEMANTIC_COLORS.accent,
    ADMIN: SEMANTIC_COLORS.accentDeep,
  };

  const roleSlices: DonutSlice[] = Array.from(roleMap.entries())
    .map(([role, value]) => ({
      id: role,
      label: roleLabelShort[role],
      value,
      color: ROLE_COLORS[role],
    }))
    .sort((a, b) => b.value - a.value);

  const statusSegments: SegmentedBarItem[] = Array.from(statusMap.entries())
    .map(([status, value]) => ({
      id: status,
      label: accountMark(status).label,
      value,
      color: ACCOUNT_STATUS_COLORS[status],
    }))
    .sort((a, b) => b.value - a.value);

  const sortedDays = Array.from(dayMap.entries()).sort(([a], [b]) => a.localeCompare(b));
  const registrationTrend: AreaSeriesPoint[] =
    sortedDays.length > 35
      ? Array.from(
          users.reduce((acc, u) => {
            const mk = monthKey(u.createdAt);
            if (mk) acc.set(mk, (acc.get(mk) ?? 0) + 1);
            return acc;
          }, new Map<string, number>())
        )
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([key, value]) => ({ label: formatMonthShort(key), value }))
      : sortedDays.map(([key, value]) => ({ label: formatDayShort(key), value }));

  return {
    roleSlices,
    statusSegments,
    registrationTrend,
    emailVerified,
    phoneVerified,
    totalSample: users.length,
  };
}

/** Aggregates review moderation status & daily review trend from loaded rows + backend stats. */
export function aggregateReviewsAnalytics(reviews: AdminReview[], stats?: AdminReviewStats | null) {
  const dailyMap = new Map<string, { count: number; ratingSum: number }>();
  let visibleCount = 0;
  let hiddenCount = 0;

  for (const review of reviews) {
    if (review.status === 'HIDDEN') hiddenCount += 1;
    else visibleCount += 1;

    const dk = dayKey(review.createdAt);
    if (dk) {
      const cur = dailyMap.get(dk) ?? { count: 0, ratingSum: 0 };
      cur.count += 1;
      cur.ratingSum += review.rating;
      dailyMap.set(dk, cur);
    }
  }

  const replySlices: DonutSlice[] = stats
    ? [
        {
          id: 'replied',
          label: 'Đã phản hồi',
          value: stats.repliedCount,
          color: SEMANTIC_COLORS.positive,
        },
        {
          id: 'unreplied',
          label: 'Chờ phản hồi',
          value: stats.unrepliedCount,
          color: SEMANTIC_COLORS.warning,
        },
      ]
    : [];

  const moderationSegments: SegmentedBarItem[] =
    reviews.length > 0
      ? [
          {
            id: 'VISIBLE',
            label: 'Đang hiển thị',
            value: visibleCount,
            color: SEMANTIC_COLORS.positive,
          },
          {
            id: 'HIDDEN',
            label: 'Đã ẩn',
            value: hiddenCount,
            color: SEMANTIC_COLORS.neutral,
          },
        ]
      : [];

  const reviewTrend: AreaSeriesPoint[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, val]) => ({
      label: formatDayShort(key),
      value: val.count,
      secondaryValue: Math.round((val.ratingSum / Math.max(1, val.count)) * 10) / 10,
      sublabel: `TB ${(val.ratingSum / Math.max(1, val.count)).toFixed(1)}★`,
    }));

  return {
    replySlices,
    moderationSegments,
    reviewTrend,
  };
}

/** Aggregates audit log action frequency, severity split, and activity timeline. */
export function aggregateAuditLogsAnalytics(logs: AuditLogItem[]) {
  const actionMap = new Map<string, number>();
  const severityMap = new Map<'info' | 'warning' | 'danger', number>();
  const dailyMap = new Map<string, { info: number; warning: number; danger: number }>();

  for (const log of logs) {
    const normalizedAction = log.action.trim() || 'KHÁC';
    actionMap.set(normalizedAction, (actionMap.get(normalizedAction) ?? 0) + 1);
    severityMap.set(log.severity, (severityMap.get(log.severity) ?? 0) + 1);

    const dk = dayKey(log.createdAt);
    if (dk) {
      const cur = dailyMap.get(dk) ?? { info: 0, warning: 0, danger: 0 };
      cur[log.severity] += 1;
      dailyMap.set(dk, cur);
    }
  }

  const SEVERITY_COLORS: Record<'info' | 'warning' | 'danger', string> = {
    info: SEMANTIC_COLORS.info,
    warning: SEMANTIC_COLORS.warning,
    danger: SEMANTIC_COLORS.negative,
  };

  const severitySlices: DonutSlice[] = (['info', 'warning', 'danger'] as const)
    .filter((sev) => (severityMap.get(sev) ?? 0) > 0)
    .map((sev) => ({
      id: sev,
      label: severityMark(sev).label,
      value: severityMap.get(sev) ?? 0,
      color: SEVERITY_COLORS[sev],
    }));

  const actionFrequency: HorizontalBarItem[] = Array.from(actionMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([action, count], idx) => ({
      id: action,
      label: action,
      value: count,
      color: paletteAt(idx),
    }));

  const dailyTimeline: VerticalBarDatum[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([key, counts]) => ({
      id: key,
      label: formatDayShort(key),
      values: {
        info: counts.info,
        warning: counts.warning,
        danger: counts.danger,
      },
    }));

  return {
    severitySlices,
    actionFrequency,
    dailyTimeline,
  };
}

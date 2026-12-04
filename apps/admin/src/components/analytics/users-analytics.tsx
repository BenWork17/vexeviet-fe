'use client';

import { useMemo } from 'react';
import { ErrorState } from '@/components/ui';
import { AnalyticsSection } from '@/components/analytics-section';
import {
  AreaLineChart,
  ChartCard,
  DonutChart,
  SEMANTIC_COLORS,
  SegmentedProgressBar,
  formatPercent,
} from '@/components/charts';
import type { ApiFailure } from '@/lib/api';
import { aggregateUsersAnalytics } from '@/lib/analytics';
import type { AdminUser } from '@/lib/types';

type RoleFilter = 'all' | 'ADMIN' | 'OPERATOR' | 'CUSTOMER';

export function UsersAnalyticsPanel({
  users,
  totalUsers,
  loading,
  error,
  status,
  onRetry,
  selectedRole,
  onSelectRole,
}: {
  users: AdminUser[];
  totalUsers?: number;
  loading: boolean;
  error: ApiFailure | null;
  status: number | null;
  onRetry: () => void;
  selectedRole: RoleFilter;
  onSelectRole: (next: RoleFilter) => void;
}) {
  const analytics = useMemo(() => aggregateUsersAnalytics(users), [users]);

  return (
    <AnalyticsSection
      title="Phân tích người dùng"
      scopeLabel={
        typeof totalUsers === 'number'
          ? `Mẫu ${users.length}/${totalUsers} tài khoản`
          : undefined
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Phân bố vai trò"
          subtitle="Nhấn vai trò để lọc danh sách tài khoản bên dưới."
          loading={loading}
          skeletonVariant="donut"
        >
          {error ? (
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          ) : (
            <DonutChart
              data={analytics.roleSlices}
              centerLabel="Tài khoản"
              selectedId={selectedRole === 'all' ? null : selectedRole}
              onSelect={(slice) => {
                const id = slice.id as Exclude<RoleFilter, 'all'>;
                onSelectRole(selectedRole === id ? 'all' : id);
              }}
              ariaLabel="Biểu đồ phân bố vai trò người dùng"
            />
          )}
        </ChartCard>

        <ChartCard
          title="Trạng thái & xác minh tài khoản"
          subtitle="Tỷ lệ tài khoản hoạt động, chờ duyệt và độ phủ xác minh."
          loading={loading}
          skeletonVariant="list"
          footer={
            <div className="grid grid-cols-2 gap-3 text-small">
              <div>
                <p className="text-muted">Xác minh Email</p>
                <p className="mt-0.5 text-[14px] font-semibold tabular text-ink">
                  {analytics.totalSample > 0
                    ? `${analytics.emailVerified}/${analytics.totalSample} (${formatPercent(
                        analytics.emailVerified,
                        analytics.totalSample
                      )})`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-muted">Xác minh SĐT</p>
                <p className="mt-0.5 text-[14px] font-semibold tabular text-ink">
                  {analytics.totalSample > 0
                    ? `${analytics.phoneVerified}/${analytics.totalSample} (${formatPercent(
                        analytics.phoneVerified,
                        analytics.totalSample
                      )})`
                    : '—'}
                </p>
              </div>
            </div>
          }
        >
          {error ? (
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          ) : (
            <SegmentedProgressBar items={analytics.statusSegments} unit="tài khoản" />
          )}
        </ChartCard>

        <ChartCard
          title="Xu hướng đăng ký mới"
          subtitle="Số lượng người dùng đăng ký theo mốc thời gian."
          loading={loading}
          skeletonVariant="area"
        >
          {error ? (
            <ErrorState message={error.message} code={error.code} status={status} onRetry={onRetry} />
          ) : (
            <AreaLineChart
              data={analytics.registrationTrend}
              seriesLabel="Đăng ký mới"
              color={SEMANTIC_COLORS.info}
              height={196}
              ariaLabel="Biểu đồ xu hướng đăng ký người dùng mới"
            />
          )}
        </ChartCard>
      </div>
    </AnalyticsSection>
  );
}

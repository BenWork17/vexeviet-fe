'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, ImageIcon, RefreshCw } from 'lucide-react';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
  Pager,
  SearchField,
  StatusPill,
  Toolbar,
  tdClass,
  tdNumberClass,
  thClass,
  thNumberClass,
} from '@/components/ui';
import { AnalyticsSection } from '@/components/analytics-section';
import { OperatorDetailDrawer } from '@/components/drawers/account-detail-drawer';
import {
  AreaLineChart,
  ChartCard,
  ChartToggle,
  DonutChart,
  HorizontalBarChart,
  SEMANTIC_COLORS,
} from '@/components/charts';
import { resolveMediaUrl, useApi } from '@/lib/api';
import { useSyncUrlQuery } from '@/lib/use-search-query';
import { aggregateOperatorsAnalytics } from '@/lib/analytics';
import { downloadCsv } from '@/lib/csv';
import { formatDate } from '@/lib/format';
import { accountMark } from '@/lib/status';
import type { AdminOperator, ListResponse } from '@/lib/types';

const PAGE_SIZE = 20;

export default function OperatorsPage() {
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [rankMode, setRankMode] = useState<'bookings' | 'routes'>('bookings');
  const [selectedOperator, setSelectedOperator] = useState<AdminOperator | null>(null);

  const applyUrlQuery = useCallback((next: string) => {
    setQuery(next);
    setTerm(next);
  }, []);
  useSyncUrlQuery(applyUrlQuery);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim().slice(0, 100)), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [term]);

  const params = useMemo(() => ({ q: term || undefined, page, limit: PAGE_SIZE }), [term, page]);
  const analyticsParams = useMemo(() => ({ q: term || undefined, page: 1, limit: 100 }), [term]);

  const listApi = useApi<ListResponse<AdminOperator>>('/routes/admin/operators', params);
  const analyticsApi = useApi<ListResponse<AdminOperator>>('/routes/admin/operators', analyticsParams);

  const rows = listApi.data?.data ?? [];
  const pagination = listApi.data?.pagination;
  const analyticsRows = analyticsApi.data?.data ?? [];
  const analytics = useMemo(() => aggregateOperatorsAnalytics(analyticsRows), [analyticsRows]);

  const handleRefresh = () => {
    listApi.reload();
    analyticsApi.reload();
  };

  const handleExportCsv = () => {
    const exportSource = rows.length > 0 ? rows : analyticsRows;
    if (exportSource.length === 0) return;
    downloadCsv(
      `vexeviet-operators-trang-${page}.csv`,
      ['Tên nhà xe', 'Email liên hệ', 'Tuyến đang mở', 'Booking tháng', 'Trạng thái', 'Ngày tham gia'],
      exportSource.map((op) => [
        op.name,
        op.contactEmail,
        op.activeRoutes,
        op.monthlyBookings,
        accountMark(op.status).label,
        op.createdAt,
      ])
    );
  };

  return (
    <>
      <PageHeader
        title="Nhà xe đối tác"
        description="Hồ sơ nhà xe, số tuyến đang mở, sản lượng booking trong tháng và duyệt / tạm khóa."
        action={
          <>
            <Button tone="secondary" size="sm" onClick={handleRefresh} isLoading={listApi.loading}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Làm mới
            </Button>
            <Button
              tone="secondary"
              size="sm"
              onClick={handleExportCsv}
              disabled={rows.length === 0 && analyticsRows.length === 0}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Xuất CSV
            </Button>
          </>
        }
      />

      <AnalyticsSection
        title="Phân tích mạng lưới nhà xe"
        scopeLabel={
          analyticsApi.data?.pagination
            ? `Mẫu ${analyticsRows.length}/${analyticsApi.data.pagination.total} nhà xe`
            : undefined
        }
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <ChartCard
            title="Trạng thái xác minh nhà xe"
            subtitle="Phân bố nhà xe hoạt động, chờ duyệt hoặc tạm khoá."
            loading={analyticsApi.loading}
            skeletonVariant="donut"
          >
            {analyticsApi.error ? (
              <ErrorState
                message={analyticsApi.error.message}
                code={analyticsApi.error.code}
                status={analyticsApi.status}
                onRetry={analyticsApi.reload}
              />
            ) : (
              <DonutChart
                data={analytics.statusSlices}
                centerLabel="Nhà xe"
                ariaLabel="Biểu đồ trạng thái nhà xe"
              />
            )}
          </ChartCard>

          <ChartCard
            title="Top nhà xe nổi bật"
            subtitle={
              rankMode === 'bookings'
                ? 'Xếp hạng theo sản lượng booking trong tháng.'
                : 'Xếp hạng theo số tuyến đang khai thác.'
            }
            loading={analyticsApi.loading}
            skeletonVariant="list"
            action={
              <ChartToggle
                options={[
                  { id: 'bookings', label: 'Booking' },
                  { id: 'routes', label: 'Số tuyến' },
                ]}
                value={rankMode}
                onChange={setRankMode}
                ariaLabel="Tiêu chí xếp hạng nhà xe"
              />
            }
          >
            {analyticsApi.error ? (
              <ErrorState
                message={analyticsApi.error.message}
                code={analyticsApi.error.code}
                status={analyticsApi.status}
                onRetry={analyticsApi.reload}
              />
            ) : (
              <HorizontalBarChart
                data={rankMode === 'bookings' ? analytics.topByBookings : analytics.topByRoutes}
                unit={rankMode === 'bookings' ? 'đơn' : 'tuyến'}
                showRank
              />
            )}
          </ChartCard>

          <ChartCard
            title="Tăng trưởng đối tác mới"
            subtitle="Số lượng nhà xe tham gia hệ thống theo tháng."
            loading={analyticsApi.loading}
            skeletonVariant="area"
            footer={
              <div className="grid grid-cols-2 gap-3 text-small">
                <div>
                  <p className="text-muted">Tổng tuyến mở</p>
                  <p className="mt-0.5 text-[14px] font-semibold tabular text-ink">
                    {analytics.totalActiveRoutes.toLocaleString('vi-VN')}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Tổng booking tháng</p>
                  <p className="mt-0.5 text-[14px] font-semibold tabular text-ink">
                    {analytics.totalMonthlyBookings.toLocaleString('vi-VN')}
                  </p>
                </div>
              </div>
            }
          >
            {analyticsApi.error ? (
              <ErrorState
                message={analyticsApi.error.message}
                code={analyticsApi.error.code}
                status={analyticsApi.status}
                onRetry={analyticsApi.reload}
              />
            ) : (
              <AreaLineChart
                data={analytics.onboardingTrend}
                seriesLabel="Nhà xe mới"
                color={SEMANTIC_COLORS.teal}
                height={186}
                ariaLabel="Biểu đồ nhà xe tham gia theo tháng"
              />
            )}
          </ChartCard>
        </div>
      </AnalyticsSection>

      <div className="mt-5 border-t border-rule pt-1">
        <Toolbar>
          <SearchField placeholder="Tìm nhà xe, email liên hệ…" value={query} onChange={setQuery} />
          <span className="text-small text-muted">
            {pagination ? `${pagination.total} nhà xe` : listApi.loading ? 'Đang tải…' : '—'}
          </span>
        </Toolbar>

        {listApi.error ? (
          <ErrorState
            message={listApi.error.message}
            code={listApi.error.code}
            status={listApi.status}
            details={listApi.error.details}
            onRetry={listApi.reload}
          />
        ) : listApi.loading ? (
          <LoadingRows />
        ) : (
          <>
            <div className="relative mt-4 overflow-x-auto">
              <table className="w-full min-w-[880px] table-fixed border-collapse">
                <thead>
                  <tr>
                    <th className={`${thClass} w-[24%]`}>Nhà xe</th>
                    <th className={`${thClass} w-[22%]`}>Liên hệ</th>
                    <th className={`${thNumberClass} w-[12%]`}>Tuyến đang mở</th>
                    <th className={`${thNumberClass} w-[13%]`}>Booking tháng</th>
                    <th className={`${thClass} w-[12%]`}>Trạng thái</th>
                    <th className={`${thClass} w-[10%]`}>Tham gia</th>
                    <th className={`${thClass} w-[138px]`}>
                      <span className="sr-only">Hành động</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((operator) => {
                    const mark = accountMark(operator.status);
                    const avatarSrc = resolveMediaUrl(operator.operatorAvatarUrl ?? operator.avatarUrl);
                    return (
                      <tr
                        key={operator.id}
                        onClick={() => setSelectedOperator(operator)}
                        className="cursor-pointer transition-colors duration-[120ms] hover:bg-active/60"
                      >
                        <td className={`${tdClass} truncate font-semibold`}>
                          <span className="inline-flex items-center gap-2.5">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-rule bg-active text-[11px] font-bold text-accent">
                              {avatarSrc ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={avatarSrc} alt={operator.name} className="h-full w-full object-cover" />
                              ) : (
                                operator.name.substring(0, 2).toUpperCase()
                              )}
                            </span>
                            <span className="truncate">{operator.name}</span>
                          </span>
                        </td>
                        <td className={`${tdClass} truncate text-muted`}>{operator.contactEmail}</td>
                        <td className={tdNumberClass}>{operator.activeRoutes}</td>
                        <td className={tdNumberClass}>{operator.monthlyBookings}</td>
                        <td className={tdClass}>
                          <StatusPill tone={mark.tone}>{mark.label}</StatusPill>
                        </td>
                        <td className={`${tdClass} tabular text-muted`}>{formatDate(operator.createdAt)}</td>
                        <td className={`${tdClass} text-right`}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedOperator(operator);
                              }}
                              aria-label={`Xem chi tiết ${operator.name}`}
                              className="inline-flex h-7 items-center gap-1 rounded-xl border border-border bg-raised px-2.5 text-xs font-semibold text-ink transition-colors duration-[120ms] hover:border-accent/40 hover:bg-active hover:text-accent"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Xem
                            </button>
                            <Link
                              href={`/operator-images?operatorId=${operator.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex h-7 items-center gap-1 rounded-xl border border-border bg-raised px-2.5 text-xs font-semibold text-ink transition-colors duration-[120ms] hover:border-accent/40 hover:bg-active hover:text-accent"
                              title={`Quản lý ảnh cho ${operator.name}`}
                            >
                              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                              Ảnh
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {rows.length === 0 ? (
                <EmptyState
                  title="Không có nhà xe nào khớp bộ lọc"
                  description="Xoá từ khoá tìm kiếm để xem toàn bộ nhà xe đối tác."
                />
              ) : null}
            </div>

            {pagination ? (
              <Pager
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                unit="nhà xe"
                onPage={setPage}
              />
            ) : null}
          </>
        )}
      </div>

      <OperatorDetailDrawer
        operator={selectedOperator}
        onClose={() => setSelectedOperator(null)}
        onChanged={handleRefresh}
      />
    </>
  );
}

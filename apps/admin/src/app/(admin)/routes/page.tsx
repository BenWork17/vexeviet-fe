'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, Plus, RefreshCw } from 'lucide-react';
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
import { ListTabs } from '@/components/list-tabs';
import { RoutesAnalyticsPanel } from '@/components/analytics/routes-analytics';
import { RouteDetailDrawer } from '@/components/drawers/route-detail-drawer';
import { CreateRouteModal } from '@/components/modals/create-route-modal';
import { useAdminSession } from '@/components/session';
import { useApi } from '@/lib/api';
import { useSyncUrlQuery } from '@/lib/use-search-query';
import { downloadCsv } from '@/lib/csv';
import { formatDateTime, formatVnd } from '@/lib/format';
import { busTypeLabel, routeMark } from '@/lib/status';
import type { AdminRoute, ListResponse, RouteStatus } from '@/lib/types';

type Filter = 'all' | RouteStatus;

const TABS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'ACTIVE', label: 'Đang mở' },
  { id: 'INACTIVE', label: 'Tạm dừng' },
  { id: 'DELETED', label: 'Đã xoá' },
];

const PAGE_SIZE = 20;

export default function RoutesPage() {
  const { session, ready } = useAdminSession();
  const isOperator = session?.role === 'OPERATOR';

  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedRoute, setSelectedRoute] = useState<AdminRoute | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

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
  }, [filter, term]);

  const path = !ready || !session ? null : isOperator ? '/routes/my/routes' : '/routes/admin/all';

  // Both `/routes/admin/all` and `/routes/my/routes` now accept `q` and `status`.
  const params = useMemo(
    () => ({
      status: filter === 'all' ? undefined : filter,
      q: term || undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [filter, term, page]
  );

  const analyticsParams = useMemo(
    () => ({
      q: term || undefined,
      page: 1,
      limit: 100,
    }),
    [term]
  );

  const listApi = useApi<ListResponse<AdminRoute>>(path, params);
  const analyticsApi = useApi<ListResponse<AdminRoute>>(path, analyticsParams);

  const rows = listApi.data?.data ?? [];
  const pagination = listApi.data?.pagination;
  const analyticsRows = analyticsApi.data?.data ?? [];

  const handleRefresh = () => {
    listApi.reload();
    analyticsApi.reload();
  };

  const handleExportCsv = () => {
    const exportSource = rows.length > 0 ? rows : analyticsRows;
    if (exportSource.length === 0) return;
    downloadCsv(
      `vexeviet-routes-trang-${page}.csv`,
      [
        'Tên tuyến',
        'Điểm đi',
        'Điểm đến',
        'Nhà xe',
        'Giờ khởi hành',
        'Loại xe',
        'Ghế còn',
        'Tổng ghế',
        'Giá vé (VND)',
        'Trạng thái',
      ],
      exportSource.map((r) => [
        r.name,
        r.origin,
        r.destination,
        r.operatorName,
        r.departureTime,
        busTypeLabel[r.busType],
        r.availableSeats ?? '',
        r.totalSeats ?? '',
        r.price,
        routeMark(r.status).label,
      ])
    );
  };

  return (
    <>
      <PageHeader
        title="Quản lý tuyến xe"
        description="Tuyến, giờ chạy, loại xe, giá vé, tồn ghế và thao tác bật/tắt hoặc tạo tuyến mới."
        action={
          <>
            <Button tone="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tạo tuyến mới
            </Button>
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

      <RoutesAnalyticsPanel
        routes={analyticsRows}
        totalRoutes={analyticsApi.data?.pagination?.total}
        loading={analyticsApi.loading}
        error={analyticsApi.error}
        status={analyticsApi.status}
        onRetry={analyticsApi.reload}
      />

      <ListTabs label="Trạng thái tuyến" tabs={TABS} value={filter} onChange={setFilter} />

      <div className="mt-5 border-t border-rule pt-1">
        <Toolbar>
          <SearchField placeholder="Tìm tên tuyến, điểm đi, điểm đến, biển số…" value={query} onChange={setQuery} />
          <div className="flex items-center gap-4">
            <span className="text-small text-muted">
              {pagination ? `${pagination.total} tuyến` : listApi.loading ? 'Đang tải…' : '—'}
            </span>
          </div>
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
              <table className="w-full min-w-[940px] table-fixed border-collapse">
                <thead>
                  <tr>
                    <th className={`${thClass} w-[24%]`}>Tuyến</th>
                    <th className={`${thClass} w-[15%]`}>Nhà xe</th>
                    <th className={`${thClass} w-[15%]`}>Giờ chạy</th>
                    <th className={`${thClass} w-[11%]`}>Loại xe</th>
                    <th className={`${thNumberClass} w-[11%]`}>Ghế còn</th>
                    <th className={`${thNumberClass} w-[11%]`}>Giá</th>
                    <th className={`${thClass} w-[10%]`}>Trạng thái</th>
                    <th className={`${thClass} w-[76px]`}>
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((route) => {
                    const mark = routeMark(route.status);
                    const seatKnown = route.availableSeats !== null && route.totalSeats !== null;
                    return (
                      <tr
                        key={route.id}
                        onClick={() => setSelectedRoute(route)}
                        className="cursor-pointer transition-colors duration-[120ms] hover:bg-active/60"
                      >
                        <td className={tdClass}>
                          <p className="truncate font-semibold text-ink">{route.name}</p>
                          <p className="truncate text-small text-muted">
                            {route.origin} – {route.destination}
                          </p>
                        </td>
                        <td className={`${tdClass} truncate`}>{route.operatorName}</td>
                        <td className={`${tdClass} tabular text-muted`}>{formatDateTime(route.departureTime)}</td>
                        <td className={`${tdClass} text-muted`}>{busTypeLabel[route.busType]}</td>
                        <td className={tdNumberClass}>
                          {seatKnown ? (
                            <>
                              {route.availableSeats} <span className="text-muted">/ {route.totalSeats}</span>
                            </>
                          ) : (
                            <span className="text-muted" title="Chưa có dữ liệu ghế">
                              —
                            </span>
                          )}
                        </td>
                        <td className={tdNumberClass}>{formatVnd(route.price)}</td>
                        <td className={tdClass}>
                          <StatusPill tone={mark.tone}>{mark.label}</StatusPill>
                        </td>
                        <td className={`${tdClass} text-right`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRoute(route);
                            }}
                            aria-label={`Xem chi tiết tuyến ${route.name}`}
                            className="inline-flex h-7 items-center gap-1 rounded-xl border border-border bg-raised px-2.5 text-xs font-semibold text-ink transition-colors duration-[120ms] hover:border-accent/40 hover:bg-active hover:text-accent"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Xem
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {rows.length === 0 ? (
                <EmptyState
                  title="Không có tuyến nào khớp bộ lọc"
                  description="Chọn tab Tất cả hoặc xoá từ khoá tìm kiếm để xem toàn bộ tuyến."
                />
              ) : null}
            </div>

            {pagination ? (
              <Pager
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                unit="tuyến"
                onPage={setPage}
              />
            ) : null}
          </>
        )}
      </div>

      <RouteDetailDrawer
        route={selectedRoute}
        onClose={() => setSelectedRoute(null)}
        onChanged={handleRefresh}
      />

      <CreateRouteModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleRefresh}
      />
    </>
  );
}

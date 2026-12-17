'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, RefreshCw } from 'lucide-react';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
  Pager,
  SearchField,
  SortSelect,
  StatusPill,
  Toolbar,
  tdClass,
  tdNumberClass,
  thClass,
  thNumberClass,
} from '@/components/ui';
import { ListTabs } from '@/components/list-tabs';
import { BookingsAnalyticsPanel } from '@/components/analytics/bookings-analytics';
import { BookingDetailDrawer } from '@/components/drawers/booking-detail-drawer';
import { useAdminSession } from '@/components/session';
import { useApi } from '@/lib/api';
import { useSyncUrlQuery } from '@/lib/use-search-query';
import { downloadCsv } from '@/lib/csv';
import { formatDateTime, formatVnd } from '@/lib/format';
import { bookingMark, paymentMark } from '@/lib/status';
import type { AdminBooking, BookingStatus, ListResponse } from '@/lib/types';

type Filter = 'all' | BookingStatus;

const TABS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'PENDING', label: 'Chờ xử lý' },
  { id: 'CONFIRMED', label: 'Đã xác nhận' },
  { id: 'COMPLETED', label: 'Hoàn tất' },
  { id: 'EXPIRED', label: 'Hết hạn' },
  { id: 'CANCELLED', label: 'Đã huỷ' },
];

const SORTS: Array<{ label: string; value: string }> = [
  { label: 'Mới nhất', value: '-createdAt' },
  { label: 'Cũ nhất', value: 'createdAt' },
  { label: 'Khởi hành sớm nhất', value: 'departureDate' },
  { label: 'Khởi hành muộn nhất', value: '-departureDate' },
];

const PAGE_SIZE = 20;

export default function BookingsPage() {
  const { session } = useAdminSession();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [sort, setSort] = useState(SORTS[0]?.value ?? '-createdAt');
  const [page, setPage] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState<AdminBooking | null>(null);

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
  }, [filter, term, sort]);

  const params = useMemo(
    () => ({
      status: filter === 'all' ? undefined : filter,
      q: term || undefined,
      sort,
      page,
      limit: PAGE_SIZE,
    }),
    [filter, term, sort, page]
  );

  const analyticsParams = useMemo(
    () => ({
      q: term || undefined,
      sort: '-createdAt',
      page: 1,
      limit: 100,
    }),
    [term]
  );

  const listApi = useApi<ListResponse<AdminBooking>>('/bookings/admin/all', params);
  const analyticsApi = useApi<ListResponse<AdminBooking>>('/bookings/admin/all', analyticsParams);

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
      `vexeviet-bookings-trang-${page}.csv`,
      [
        'Mã booking',
        'Khách hàng',
        'Email',
        'SĐT',
        'Nhà xe',
        'Tuyến',
        'Ngày khởi hành',
        'Ghế',
        'Trạng thái booking',
        'Trạng thái thanh toán',
        'Tổng tiền (VND)',
        'Thời gian tạo',
      ],
      exportSource.map((b) => [
        b.bookingCode,
        b.customerName,
        b.customerEmail,
        b.customerPhone,
        b.operatorName,
        b.routeName,
        b.departureDate,
        b.seats.join(' '),
        bookingMark(b.status).label,
        b.paymentStatus ? paymentMark(b.paymentStatus).label : '',
        b.totalAmount,
        b.createdAt,
      ])
    );
  };

  return (
    <>
      <PageHeader
        title="Quản lý đơn đặt vé"
        description="Đặt vé, ghế, trạng thái đơn, hành khách và thao tác xác nhận / hủy đơn."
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
              title={rows.length === 0 ? 'Chưa có dữ liệu để xuất' : 'Xuất danh sách booking ra tệp CSV'}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Xuất CSV
            </Button>
          </>
        }
      />

      <BookingsAnalyticsPanel
        bookings={analyticsRows}
        totalBookings={analyticsApi.data?.pagination?.total}
        loading={analyticsApi.loading}
        error={analyticsApi.error}
        status={analyticsApi.status}
        onRetry={analyticsApi.reload}
        selectedStatus={filter}
        onSelectStatus={setFilter}
      />

      <ListTabs label="Trạng thái booking" tabs={TABS} value={filter} onChange={setFilter} />

      <div className="mt-5 border-t border-rule pt-1">
        <Toolbar>
          <SearchField placeholder="Tìm mã booking, khách, tuyến…" value={query} onChange={setQuery} />
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-small text-muted">
              {pagination ? `${pagination.total} đơn đặt vé` : listApi.loading ? 'Đang tải…' : '—'}
            </span>
            <SortSelect label="Sắp xếp" value={sort} options={SORTS} onChange={(next) => setSort(next)} />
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
              <table className="w-full min-w-[900px] table-fixed border-collapse">
                <thead>
                  <tr>
                    <th className={`${thClass} w-[17%]`}>Mã đơn</th>
                    <th className={`${thClass} w-[21%]`}>Khách hàng</th>
                    <th className={`${thClass} w-[20%]`}>Nhà xe / tuyến</th>
                    <th className={`${thClass} w-[8%]`}>Ghế</th>
                    <th className={`${thClass} w-[11%]`}>Trạng thái</th>
                    <th className={`${thClass} w-[11%]`}>Thanh toán</th>
                    <th className={`${thNumberClass} w-[11%]`}>Tổng tiền</th>
                    <th className={`${thClass} w-[76px]`}>
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((booking) => {
                    const mark = bookingMark(booking.status);
                    const pay = booking.paymentStatus ? paymentMark(booking.paymentStatus) : null;
                    return (
                      <tr
                        key={booking.id}
                        onClick={() => setSelectedBooking(booking)}
                        className="cursor-pointer transition-colors duration-[120ms] hover:bg-active/60"
                      >
                        <td className={tdClass}>
                          <p className="font-semibold text-ink">{booking.bookingCode}</p>
                          <p className="text-small text-muted">{formatDateTime(booking.createdAt)}</p>
                        </td>
                        <td className={tdClass}>
                          <p className="truncate text-ink">{booking.customerName}</p>
                          <p className="truncate text-small text-muted">{booking.customerEmail}</p>
                        </td>
                        <td className={tdClass}>
                          <p className="truncate text-ink">{booking.operatorName}</p>
                          <p className="truncate text-small text-muted">{booking.routeName}</p>
                        </td>
                        <td className={`${tdClass} tabular text-muted`}>
                          {booking.seats.length > 0 ? booking.seats.join(', ') : '—'}
                        </td>
                        <td className={tdClass}>
                          <StatusPill tone={mark.tone}>{mark.label}</StatusPill>
                        </td>
                        <td className={tdClass}>
                          {pay ? <StatusPill tone={pay.tone}>{pay.label}</StatusPill> : <span className="text-muted">—</span>}
                        </td>
                        <td className={tdNumberClass}>{formatVnd(booking.totalAmount)}</td>
                        <td className={`${tdClass} text-right`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBooking(booking);
                            }}
                            aria-label={`Xem chi tiết booking ${booking.bookingCode}`}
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
                  title="Không có đơn đặt vé nào khớp bộ lọc"
                  description="Xoá từ khoá tìm kiếm hoặc chọn tab Tất cả để xem toàn bộ đơn."
                />
              ) : null}
            </div>

            {pagination ? (
              <Pager
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                unit="đơn đặt vé"
                onPage={setPage}
              />
            ) : null}
          </>
        )}
      </div>

      <BookingDetailDrawer
        booking={selectedBooking}
        role={session?.role ?? 'OPERATOR'}
        onClose={() => setSelectedBooking(null)}
        onChanged={handleRefresh}
      />
    </>
  );
}

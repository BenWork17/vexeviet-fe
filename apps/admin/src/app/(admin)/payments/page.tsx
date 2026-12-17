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
  StatusPill,
  Toolbar,
  tdClass,
  tdNumberClass,
  thClass,
  thNumberClass,
} from '@/components/ui';
import { KpiStrip } from '@/components/kpi-strip';
import { ListTabs } from '@/components/list-tabs';
import { PaymentsAnalyticsPanel } from '@/components/analytics/payments-analytics';
import { PaymentDetailDrawer } from '@/components/drawers/payment-detail-drawer';
import { ChartToggle } from '@/components/charts';
import { useAdminSession } from '@/components/session';
import { useApi } from '@/lib/api';
import { useSyncUrlQuery } from '@/lib/use-search-query';
import { downloadCsv } from '@/lib/csv';
import { formatDateTime, formatVnd } from '@/lib/format';
import { paymentMark, riskMark } from '@/lib/status';
import type { AdminPayment, AdminPaymentSummary, ListResponse, PaymentStatus } from '@/lib/types';

type Filter = 'all' | PaymentStatus;
type DaysOption = '7' | '14' | '30';

const TABS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'PENDING', label: 'Chờ thanh toán' },
  { id: 'PROCESSING', label: 'Đang xử lý' },
  { id: 'COMPLETED', label: 'Hoàn tất' },
  { id: 'FAILED', label: 'Thất bại' },
  { id: 'REFUNDED', label: 'Hoàn tiền' },
];

const DAY_OPTIONS: Array<{ id: DaysOption; label: string }> = [
  { id: '7', label: '7 ngày' },
  { id: '14', label: '14 ngày' },
  { id: '30', label: '30 ngày' },
];

const PAGE_SIZE = 20;

export default function PaymentsPage() {
  const { session } = useAdminSession();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [summaryDays, setSummaryDays] = useState<DaysOption>('7');
  const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(null);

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

  const params = useMemo(
    () => ({
      status: filter === 'all' ? undefined : filter,
      bookingCode: term || undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [filter, term, page]
  );

  const analyticsParams = useMemo(
    () => ({
      bookingCode: term || undefined,
      page: 1,
      limit: 100,
    }),
    [term]
  );

  const summaryParams = useMemo(() => ({ days: Number(summaryDays) }), [summaryDays]);

  const list = useApi<ListResponse<AdminPayment>>('/payments/admin/all', params);
  const analyticsList = useApi<ListResponse<AdminPayment>>('/payments/admin/all', analyticsParams);
  const summary = useApi<{ success: true; data: AdminPaymentSummary }>(
    '/payments/admin/summary',
    summaryParams
  );

  const rows = list.data?.data ?? [];
  const pagination = list.data?.pagination;
  const stats = summary.data?.data;
  const analyticsRows = analyticsList.data?.data ?? [];

  const completionRate = useMemo(() => {
    if (!stats) return null;
    const total = stats.countByStatus.reduce((sum, item) => sum + item.value, 0);
    if (total <= 0) return null;
    const completed =
      stats.countByStatus.find((item) => item.label.toUpperCase() === 'COMPLETED')?.value ?? 0;
    return `${Math.round((completed / total) * 100)}%`;
  }, [stats]);

  const handleRefresh = () => {
    list.reload();
    analyticsList.reload();
    summary.reload();
  };

  const handleExportCsv = () => {
    const exportSource = rows.length > 0 ? rows : analyticsRows;
    if (exportSource.length === 0) return;
    downloadCsv(
      `vexeviet-payments-trang-${page}.csv`,
      [
        'Mã giao dịch',
        'Mã booking',
        'Cổng thanh toán',
        'Phương thức',
        'Trạng thái',
        'Mức rủi ro',
        'Số tiền (VND)',
        'Thời gian tạo',
        'Cập nhật',
      ],
      exportSource.map((p) => [
        p.transactionRef,
        p.bookingCode,
        p.provider,
        p.method,
        paymentMark(p.status).label,
        riskMark(p.risk).label,
        p.amount,
        p.createdAt,
        p.updatedAt,
      ])
    );
  };

  return (
    <>
      <PageHeader
        title="Giám sát thanh toán"
        description="VNPay, VietQR chuyển khoản, ví điện tử và tiền mặt, kèm đối soát & hoàn tiền."
        action={
          <>
            <ChartToggle
              options={DAY_OPTIONS}
              value={summaryDays}
              onChange={setSummaryDays}
              ariaLabel="Khoảng thời gian tổng hợp thanh toán"
            />
            <Button
              tone="secondary"
              size="sm"
              onClick={handleRefresh}
              isLoading={list.loading || summary.loading}
            >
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

      <div className="mt-5">
        {summary.error ? (
          <p role="alert" className="rounded-control border border-pill-negative-bg bg-pill-negative-bg px-3 py-2 text-[13px] text-pill-negative-ink">
            Không tải được tổng hợp thanh toán {summaryDays} ngày: {summary.error.message}
          </p>
        ) : (
          <KpiStrip
            className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            cells={[
              {
                label: `Tổng đã thu (${summaryDays} ngày)`,
                value: stats ? formatVnd(stats.totalCompleted) : summary.loading ? '…' : '—',
              },
              {
                label: 'Tỷ lệ thành công',
                value: completionRate ?? (summary.loading ? '…' : '—'),
              },
              {
                label: 'Giao dịch hết hạn',
                value: stats ? stats.expiredCount.toLocaleString('vi-VN') : summary.loading ? '…' : '—',
                tone: stats && stats.expiredCount > 0 ? 'negative' : 'ink',
              },
              {
                label: 'Cổng dùng nhiều nhất',
                value: stats?.providerTrend[0]?.label ?? (summary.loading ? '…' : '—'),
              },
            ]}
          />
        )}
      </div>

      <PaymentsAnalyticsPanel
        payments={analyticsRows}
        summary={stats}
        summaryDays={summaryDays}
        summaryLoading={summary.loading}
        summaryError={summary.error}
        summaryStatus={summary.status}
        onRetrySummary={summary.reload}
        listLoading={analyticsList.loading}
        listError={analyticsList.error}
        listStatus={analyticsList.status}
        onRetryList={analyticsList.reload}
        onSelectStatus={(candidate) => {
          if (TABS.some((tab) => tab.id === candidate)) {
            setFilter((prev) => (prev === candidate ? 'all' : candidate));
          }
        }}
      />

      <ListTabs label="Trạng thái thanh toán" tabs={TABS} value={filter} onChange={setFilter} />

      <div className="mt-5 border-t border-rule pt-1">
        <Toolbar>
          <SearchField placeholder="Tìm mã booking, mã giao dịch…" value={query} onChange={setQuery} />
          <div className="flex items-center gap-4">
            <span className="text-small text-muted">
              {pagination ? `${pagination.total} giao dịch` : list.loading ? 'Đang tải…' : '—'}
            </span>
          </div>
        </Toolbar>

        {list.error ? (
          <ErrorState
            message={list.error.message}
            code={list.error.code}
            status={list.status}
            details={list.error.details}
            onRetry={list.reload}
          />
        ) : list.loading ? (
          <LoadingRows />
        ) : (
          <>
            <div className="relative mt-4 overflow-x-auto">
              <table className="w-full min-w-[900px] table-fixed border-collapse">
                <thead>
                  <tr>
                    <th className={`${thClass} w-[20%]`}>Giao dịch</th>
                    <th className={`${thClass} w-[14%]`}>Mã đơn</th>
                    <th className={`${thClass} w-[13%]`}>Cổng</th>
                    <th className={`${thClass} w-[15%]`}>Trạng thái</th>
                    <th className={`${thClass} w-[12%]`}>Rủi ro</th>
                    <th className={`${thNumberClass} w-[13%]`}>Số tiền</th>
                    <th className={`${thClass} w-[76px]`}>
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((payment) => {
                    const mark = paymentMark(payment.status);
                    const risk = riskMark(payment.risk);
                    return (
                      <tr
                        key={payment.id}
                        onClick={() => setSelectedPayment(payment)}
                        className="cursor-pointer transition-colors duration-[120ms] hover:bg-active/60"
                      >
                        <td className={tdClass}>
                          <p className="truncate font-mono text-[12px] text-ink">{payment.transactionRef}</p>
                          <p className="text-small text-muted">{formatDateTime(payment.updatedAt)}</p>
                        </td>
                        <td className={`${tdClass} font-semibold`}>{payment.bookingCode}</td>
                        <td className={tdClass}>
                          <p className="text-ink">{payment.provider}</p>
                          <p className="text-small text-muted">{payment.method}</p>
                        </td>
                        <td className={tdClass}>
                          <StatusPill tone={mark.tone}>{mark.label}</StatusPill>
                        </td>
                        <td className={tdClass}>
                          <StatusPill tone={risk.tone}>{risk.label}</StatusPill>
                        </td>
                        <td className={tdNumberClass}>{formatVnd(payment.amount)}</td>
                        <td className={`${tdClass} text-right`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPayment(payment);
                            }}
                            aria-label={`Xem chi tiết giao dịch ${payment.transactionRef}`}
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
                  title="Không có giao dịch nào khớp bộ lọc"
                  description="Chọn tab Tất cả hoặc xoá từ khoá tìm kiếm để xem lại toàn bộ giao dịch."
                />
              ) : null}
            </div>

            {pagination ? (
              <Pager
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                unit="giao dịch"
                onPage={setPage}
              />
            ) : null}
          </>
        )}
      </div>

      <PaymentDetailDrawer
        payment={selectedPayment}
        role={session?.role ?? 'OPERATOR'}
        onClose={() => setSelectedPayment(null)}
        onChanged={handleRefresh}
      />
    </>
  );
}

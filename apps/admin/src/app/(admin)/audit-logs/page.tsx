'use client';

import { useEffect, useMemo, useState } from 'react';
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
  thClass,
} from '@/components/ui';
import { ListTabs } from '@/components/list-tabs';
import { AnalyticsSection } from '@/components/analytics-section';
import { DetailDrawer, DetailList } from '@/components/detail-drawer';
import {
  ChartCard,
  DonutChart,
  HorizontalBarChart,
  SEMANTIC_COLORS,
  VerticalBarChart,
} from '@/components/charts';
import { useApi } from '@/lib/api';
import { aggregateAuditLogsAnalytics } from '@/lib/analytics';
import { downloadCsv } from '@/lib/csv';
import { formatDateTime } from '@/lib/format';
import { roleLabelShort, severityMark } from '@/lib/status';
import type { AuditLogItem, AuditSeverity, ListResponse } from '@/lib/types';

type Filter = 'all' | AuditSeverity;

const TABS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'info', label: 'Thông tin' },
  { id: 'warning', label: 'Cảnh báo' },
  { id: 'danger', label: 'Nguy hiểm' },
];

const ROLE_LABELS: Record<string, string> = {
  ADMIN: roleLabelShort.ADMIN,
  OPERATOR: roleLabelShort.OPERATOR,
  CUSTOMER: roleLabelShort.CUSTOMER,
  SYSTEM: 'Hệ thống',
};

const PAGE_SIZE = 20;

function metadataText(metadata: unknown) {
  if (metadata === null || metadata === undefined) return null;
  if (typeof metadata !== 'object') return String(metadata);
  const entries = Object.entries(metadata as Record<string, unknown>);
  if (entries.length === 0) return null;
  return entries.map(([key, value]) => `${key}: ${String(value)}`).join(' · ');
}

function formatMetadataJson(metadata: unknown): string {
  if (metadata === null || metadata === undefined) return 'Không có metadata đính kèm.';
  try {
    return JSON.stringify(metadata, null, 2);
  } catch {
    return String(metadata);
  }
}

export default function AuditLogsPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim().slice(0, 100)), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [filter, term]);

  const params = useMemo(
    () => ({
      severity: filter === 'all' ? undefined : filter,
      actor: term || undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [filter, term, page]
  );

  const analyticsParams = useMemo(
    () => ({
      actor: term || undefined,
      page: 1,
      limit: 100,
    }),
    [term]
  );

  const listApi = useApi<ListResponse<AuditLogItem>>('/audit-logs', params);
  const analyticsApi = useApi<ListResponse<AuditLogItem>>('/audit-logs', analyticsParams);

  const rows = listApi.data?.data ?? [];
  const pagination = listApi.data?.pagination;
  const analyticsRows = analyticsApi.data?.data ?? [];
  const analytics = useMemo(() => aggregateAuditLogsAnalytics(analyticsRows), [analyticsRows]);

  const handleRefresh = () => {
    listApi.reload();
    analyticsApi.reload();
  };

  const handleExportCsv = () => {
    const exportSource = rows.length > 0 ? rows : analyticsRows;
    if (exportSource.length === 0) return;
    downloadCsv(
      `vexeviet-audit-logs-trang-${page}.csv`,
      ['Thời điểm', 'Người thao tác', 'Vai trò', 'Mức độ', 'Hành động', 'Đối tượng', 'Chi tiết'],
      exportSource.map((log) => [
        log.createdAt,
        log.actorId ? log.actor : 'Hệ thống',
        ROLE_LABELS[log.role] ?? log.role,
        severityMark(log.severity).label,
        log.action,
        log.target,
        log.metadata ? JSON.stringify(log.metadata) : '',
      ])
    );
  };

  return (
    <>
      <PageHeader
        title="Nhật ký thao tác"
        description="Mọi thay đổi do quản trị viên, nhà xe hoặc hệ thống thực hiện, sắp xếp từ mới nhất."
        action={
          <>
            <Button
              tone="secondary"
              size="sm"
              onClick={handleRefresh}
              isLoading={listApi.loading}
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

      <AnalyticsSection
        title="Phân tích nhật ký hệ thống"
        scopeLabel={
          analyticsApi.data?.pagination
            ? `Mẫu ${analyticsRows.length}/${analyticsApi.data.pagination.total} sự kiện gần nhất`
            : undefined
        }
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <ChartCard
            title="Tần suất hành động"
            subtitle="Các loại thao tác xuất hiện nhiều nhất trong hệ thống."
            loading={analyticsApi.loading}
            skeletonVariant="list"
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
                data={analytics.actionFrequency}
                unit="lần"
                showPercent
                showRank
              />
            )}
          </ChartCard>

          <ChartCard
            title="Phân bố mức độ cảnh báo"
            subtitle="Nhấn một mức độ để lọc bảng nhật ký bên dưới."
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
                data={analytics.severitySlices}
                centerLabel="Sự kiện"
                selectedId={filter === 'all' ? null : filter}
                onSelect={(slice) => {
                  const id = slice.id as AuditSeverity;
                  setFilter((prev) => (prev === id ? 'all' : id));
                }}
                ariaLabel="Biểu đồ mức độ nghiêm trọng nhật ký"
              />
            )}
          </ChartCard>

          <ChartCard
            title="Dòng thời gian hoạt động"
            subtitle="Số lượng sự kiện theo ngày phân tách theo mức độ."
            loading={analyticsApi.loading}
            skeletonVariant="bars"
          >
            {analyticsApi.error ? (
              <ErrorState
                message={analyticsApi.error.message}
                code={analyticsApi.error.code}
                status={analyticsApi.status}
                onRetry={analyticsApi.reload}
              />
            ) : (
              <VerticalBarChart
                data={analytics.dailyTimeline}
                mode="stacked"
                series={[
                  { key: 'info', label: 'Thông tin', color: SEMANTIC_COLORS.info },
                  { key: 'warning', label: 'Cảnh báo', color: SEMANTIC_COLORS.warning },
                  { key: 'danger', label: 'Nguy hiểm', color: SEMANTIC_COLORS.negative },
                ]}
                height={196}
                ariaLabel="Biểu đồ dòng thời gian hoạt động nhật ký"
              />
            )}
          </ChartCard>
        </div>
      </AnalyticsSection>

      <ListTabs label="Mức độ nhật ký" tabs={TABS} value={filter} onChange={setFilter} />

      <div className="mt-5 border-t border-rule pt-1">
        <Toolbar>
          <SearchField placeholder="Tìm người thao tác…" value={query} onChange={setQuery} />
          <span className="text-small text-muted">
            {pagination ? `${pagination.total} bản ghi` : listApi.loading ? 'Đang tải…' : '—'}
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
              <table className="w-full min-w-[920px] table-fixed border-collapse">
                <thead>
                  <tr>
                    <th className={`${thClass} w-[16%]`}>Thời điểm</th>
                    <th className={`${thClass} w-[18%]`}>Người thao tác</th>
                    <th className={`${thClass} w-[23%]`}>Hành động</th>
                    <th className={`${thClass} w-[18%]`}>Đối tượng</th>
                    <th className={`${thClass} w-[19%]`}>Chi tiết</th>
                    <th className={`${thClass} w-[76px]`}>
                      <span className="sr-only">Xem chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((log) => {
                    const mark = severityMark(log.severity);
                    const detail = metadataText(log.metadata);
                    return (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className="cursor-pointer transition-colors duration-[120ms] hover:bg-active/60"
                      >
                        <td className={`${tdClass} tabular text-muted`}>{formatDateTime(log.createdAt)}</td>
                        <td className={tdClass}>
                          <p className="truncate text-ink">{log.actorId ? log.actor : 'Hệ thống'}</p>
                          <p className="truncate text-small text-muted">{ROLE_LABELS[log.role] ?? log.role}</p>
                        </td>
                        <td className={tdClass}>
                          <div className="flex items-center gap-2">
                            <StatusPill tone={mark.tone}>{mark.label}</StatusPill>
                            <span className="truncate text-ink">{log.action}</span>
                          </div>
                        </td>
                        <td className={`${tdClass} truncate text-muted`}>{log.target}</td>
                        <td className={`${tdClass} truncate font-mono text-[12px] text-muted`}>
                          {detail ?? <span className="text-muted">—</span>}
                        </td>
                        <td className={`${tdClass} text-right`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLog(log);
                            }}
                            aria-label={`Xem chi tiết bản ghi ${log.action}`}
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
                  title="Không có bản ghi nào khớp bộ lọc"
                  description="Chọn tab Tất cả hoặc xoá từ khoá tìm kiếm để xem toàn bộ nhật ký."
                />
              ) : null}
            </div>

            {pagination ? (
              <Pager
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                unit="bản ghi"
                onPage={setPage}
              />
            ) : null}
          </>
        )}
      </div>

      <DetailDrawer
        open={Boolean(selectedLog)}
        title={selectedLog?.action ?? ''}
        subtitle={selectedLog ? formatDateTime(selectedLog.createdAt) : undefined}
        onClose={() => setSelectedLog(null)}
        footer={
          <Button tone="secondary" size="sm" onClick={() => setSelectedLog(null)}>
            Đóng
          </Button>
        }
      >
        {selectedLog ? (
          <div className="space-y-5">
            <StatusPill tone={severityMark(selectedLog.severity).tone}>
              {severityMark(selectedLog.severity).label}
            </StatusPill>

            <DetailList
              items={[
                { label: 'ID bản ghi', value: selectedLog.id, copyValue: selectedLog.id, mono: true },
                { label: 'Thời điểm', value: formatDateTime(selectedLog.createdAt) },
                { label: 'Người thao tác', value: selectedLog.actorId ? selectedLog.actor : 'Hệ thống' },
                { label: 'Actor ID', value: selectedLog.actorId ?? '—', copyValue: selectedLog.actorId ?? undefined, mono: true },
                { label: 'Vai trò', value: ROLE_LABELS[selectedLog.role] ?? selectedLog.role },
                { label: 'Hành động', value: selectedLog.action },
                { label: 'Đối tượng', value: selectedLog.target, copyValue: selectedLog.target },
              ]}
            />

            <div>
              <p className="mb-2 text-small font-semibold text-muted">Dữ liệu chi tiết (Metadata JSON)</p>
              <pre className="max-h-72 overflow-auto rounded-card border border-rule bg-raised p-3.5 font-mono text-[12px] leading-5 text-ink">
                {formatMetadataJson(selectedLog.metadata)}
              </pre>
            </div>
          </div>
        ) : null}
      </DetailDrawer>
    </>
  );
}

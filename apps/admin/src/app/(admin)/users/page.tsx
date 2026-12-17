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
  thClass,
} from '@/components/ui';
import { ListTabs } from '@/components/list-tabs';
import { UsersAnalyticsPanel } from '@/components/analytics/users-analytics';
import { UserDetailDrawer } from '@/components/drawers/account-detail-drawer';
import { useAdminSession } from '@/components/session';
import { useApi } from '@/lib/api';
import { useSyncUrlQuery } from '@/lib/use-search-query';
import { downloadCsv } from '@/lib/csv';
import { formatDate } from '@/lib/format';
import { accountMark, roleLabelShort } from '@/lib/status';
import type { AdminUser, ListResponse, UserStatus } from '@/lib/types';

type Filter = 'all' | UserStatus;
type RoleFilter = 'all' | 'ADMIN' | 'OPERATOR' | 'CUSTOMER';

const TABS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'ACTIVE', label: 'Hoạt động' },
  { id: 'PENDING_VERIFICATION', label: 'Chờ xác minh' },
  { id: 'SUSPENDED', label: 'Tạm khoá' },
  { id: 'DELETED', label: 'Đã xoá' },
];

const ROLE_OPTIONS: Array<{ id: RoleFilter; label: string }> = [
  { id: 'all', label: 'Mọi vai trò' },
  { id: 'CUSTOMER', label: 'Khách hàng' },
  { id: 'OPERATOR', label: 'Nhà xe' },
  { id: 'ADMIN', label: 'Quản trị' },
];

const PAGE_SIZE = 20;

export default function UsersPage() {
  const { session } = useAdminSession();
  const [filter, setFilter] = useState<Filter>('all');
  const [role, setRole] = useState<RoleFilter>('all');
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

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
  }, [filter, role, term]);

  const params = useMemo(
    () => ({
      status: filter === 'all' ? undefined : filter,
      role: role === 'all' ? undefined : role,
      q: term || undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [filter, role, term, page]
  );

  const analyticsParams = useMemo(() => ({ q: term || undefined, page: 1, limit: 100 }), [term]);

  const listApi = useApi<ListResponse<AdminUser>>('/users/admin/all', params);
  const analyticsApi = useApi<ListResponse<AdminUser>>('/users/admin/all', analyticsParams);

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
      `vexeviet-users-trang-${page}.csv`,
      ['Họ tên', 'Email', 'Số điện thoại', 'Vai trò', 'Xác minh email', 'Xác minh SĐT', 'Trạng thái', 'Ngày tham gia'],
      exportSource.map((u) => [
        u.name,
        u.email,
        u.phone ?? '',
        roleLabelShort[u.role],
        u.isEmailVerified ? 'Đã xác minh' : 'Chưa',
        u.isPhoneVerified ? 'Đã xác minh' : 'Chưa',
        accountMark(u.status).label,
        u.createdAt,
      ])
    );
  };

  return (
    <>
      <PageHeader
        title="Người dùng"
        description="Tài khoản khách hàng, nhà xe và quản trị viên cùng thao tác duyệt / tạm khóa."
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

      <UsersAnalyticsPanel
        users={analyticsRows}
        totalUsers={analyticsApi.data?.pagination?.total}
        loading={analyticsApi.loading}
        error={analyticsApi.error}
        status={analyticsApi.status}
        onRetry={analyticsApi.reload}
        selectedRole={role}
        onSelectRole={setRole}
      />

      <ListTabs label="Trạng thái người dùng" tabs={TABS} value={filter} onChange={setFilter} />

      <div className="mt-5 border-t border-rule pt-1">
        <Toolbar>
          <SearchField placeholder="Tìm tên, email, số điện thoại…" value={query} onChange={setQuery} />
          <div className="flex flex-wrap items-center gap-4">
            <div role="group" aria-label="Vai trò" className="flex flex-wrap items-center gap-1 rounded-xl bg-raised p-1">
              {ROLE_OPTIONS.map((item) => {
                const active = item.id === role;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRole(item.id)}
                    className={
                      active
                        ? 'h-7 rounded-lg bg-sheet px-2.5 text-[12px] font-semibold text-accent shadow-xs transition-colors duration-[120ms]'
                        : 'h-7 rounded-lg px-2.5 text-[12px] font-medium text-muted transition-colors duration-[120ms] hover:text-ink'
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <span className="text-small text-muted">
              {pagination ? `${pagination.total} người dùng` : listApi.loading ? 'Đang tải…' : '—'}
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
              <table className="w-full min-w-[880px] table-fixed border-collapse">
                <thead>
                  <tr>
                    <th className={`${thClass} w-[22%]`}>Người dùng</th>
                    <th className={`${thClass} w-[24%]`}>Liên hệ</th>
                    <th className={`${thClass} w-[12%]`}>Vai trò</th>
                    <th className={`${thClass} w-[13%]`}>Xác minh</th>
                    <th className={`${thClass} w-[13%]`}>Trạng thái</th>
                    <th className={`${thClass} w-[10%]`}>Tham gia</th>
                    <th className={`${thClass} w-[76px]`}>
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((user) => {
                    const mark = accountMark(user.status);
                    return (
                      <tr
                        key={user.id}
                        onClick={() => setSelectedUser(user)}
                        className="cursor-pointer transition-colors duration-[120ms] hover:bg-active/60"
                      >
                        <td className={`${tdClass} truncate font-semibold`}>{user.name}</td>
                        <td className={tdClass}>
                          <p className="truncate text-ink">{user.email}</p>
                          <p className="truncate text-small tabular text-muted">
                            {user.phone ?? <span className="text-muted">—</span>}
                          </p>
                        </td>
                        <td className={`${tdClass} text-muted`}>{roleLabelShort[user.role]}</td>
                        <td className={`${tdClass} text-muted`}>
                          {user.isEmailVerified ? 'Email' : '—'}
                          <span className="mx-1 text-rule">·</span>
                          {user.isPhoneVerified ? 'SĐT' : '—'}
                        </td>
                        <td className={tdClass}>
                          <StatusPill tone={mark.tone}>{mark.label}</StatusPill>
                        </td>
                        <td className={`${tdClass} tabular text-muted`}>{formatDate(user.createdAt)}</td>
                        <td className={`${tdClass} text-right`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedUser(user);
                            }}
                            aria-label={`Xem chi tiết ${user.name}`}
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
                  title="Không có người dùng nào khớp bộ lọc"
                  description="Chọn tab Tất cả, đặt vai trò về Mọi vai trò hoặc xoá từ khoá tìm kiếm."
                />
              ) : null}
            </div>

            {pagination ? (
              <Pager
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                unit="người dùng"
                onPage={setPage}
              />
            ) : null}
          </>
        )}
      </div>

      <UserDetailDrawer
        user={selectedUser}
        currentUserId={session?.id}
        onClose={() => setSelectedUser(null)}
        onChanged={handleRefresh}
      />
    </>
  );
}

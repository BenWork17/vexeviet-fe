'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CheckCircle2, ImageIcon, KeyRound, Mail, ShieldOff } from 'lucide-react';
import { Button, StatusPill } from '@/components/ui';
import {
  ActionBanner,
  ConfirmActionBox,
  DetailDrawer,
  DetailList,
  formatActionError,
  type ActionFeedback,
} from '@/components/detail-drawer';
import { request } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { accountMark, roleLabelShort } from '@/lib/status';
import type { AdminOperator, AdminUser, OperatorStatus, UserStatus } from '@/lib/types';

export function OperatorDetailDrawer({
  operator,
  onClose,
  onChanged,
}: {
  operator: AdminOperator | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [confirmMode, setConfirmMode] = useState<'activate' | 'suspend' | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [localStatus, setLocalStatus] = useState<OperatorStatus | null>(null);

  useEffect(() => {
    setConfirmMode(null);
    setFeedback(null);
    setLocalStatus(null);
  }, [operator?.id]);

  const effectiveStatus = localStatus ?? operator?.status ?? 'ACTIVE';
  const canActivate = effectiveStatus === 'PENDING_VERIFICATION' || effectiveStatus === 'SUSPENDED';
  const canSuspend = effectiveStatus === 'ACTIVE';

  const handleStatusChange = async (nextStatus: 'ACTIVE' | 'SUSPENDED', _reason: string) => {
    if (!operator) return;
    setBusy(true);
    setFeedback(null);
    try {
      await request(`/users/admin/${operator.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setLocalStatus(nextStatus);
      setConfirmMode(null);
      setFeedback({
        type: 'success',
        message:
          nextStatus === 'ACTIVE'
            ? `Đã kích hoạt / duyệt nhà xe "${operator.name}".`
            : `Đã tạm khóa nhà xe "${operator.name}".`,
      });
      onChanged();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể cập nhật trạng thái nhà xe.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <DetailDrawer
      open={Boolean(operator)}
      title={operator?.name ?? ''}
      subtitle={operator?.contactEmail}
      onClose={onClose}
      footer={
        operator ? (
          <>
            {canActivate ? (
              <Button
                tone="primary"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setFeedback(null);
                  setConfirmMode('activate');
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {effectiveStatus === 'PENDING_VERIFICATION' ? 'Duyệt nhà xe' : 'Kích hoạt lại'}
              </Button>
            ) : null}
            {canSuspend ? (
              <Button
                tone="danger"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setFeedback(null);
                  setConfirmMode('suspend');
                }}
              >
                <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                Tạm khóa
              </Button>
            ) : null}
            <Link
              href={`/operator-images?operatorId=${operator.id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-control border border-control bg-sheet px-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-active"
            >
              <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Quản lý ảnh
            </Link>
            <Button tone="secondary" size="sm" onClick={onClose}>
              Đóng
            </Button>
          </>
        ) : null
      }
    >
      {operator ? (
        <div className="space-y-5">
          <StatusPill tone={accountMark(effectiveStatus).tone}>
            {accountMark(effectiveStatus).label}
          </StatusPill>

          <ActionBanner feedback={feedback} />

          {confirmMode === 'activate' ? (
            <ConfirmActionBox
              title={
                effectiveStatus === 'PENDING_VERIFICATION'
                  ? `Duyệt & kích hoạt nhà xe "${operator.name}"?`
                  : `Mở khóa hoạt động cho "${operator.name}"?`
              }
              description="Nhà xe sẽ có thể đăng nhập bảng quản trị và vận hành các tuyến xe."
              confirmLabel="Xác nhận kích hoạt"
              confirmTone="primary"
              requireReason
              reasonLabel="Lý do duyệt / kích hoạt"
              reasonPlaceholder="VD: Đã đối chiếu giấy phép kinh doanh vận tải…"
              busy={busy}
              onCancel={() => setConfirmMode(null)}
              onConfirm={(reason) => void handleStatusChange('ACTIVE', reason)}
            />
          ) : null}

          {confirmMode === 'suspend' ? (
            <ConfirmActionBox
              title={`Tạm khóa nhà xe "${operator.name}"?`}
              description="Tài khoản nhà xe sẽ bị chặn đăng nhập cho đến khi được quản trị viên mở khóa."
              confirmLabel="Xác nhận tạm khóa"
              confirmTone="danger"
              requireReason
              reasonLabel="Lý do tạm khóa"
              reasonPlaceholder="VD: Vi phạm cam kết vận hành / Tạm ngưng hợp đồng…"
              busy={busy}
              onCancel={() => setConfirmMode(null)}
              onConfirm={(reason) => void handleStatusChange('SUSPENDED', reason)}
            />
          ) : null}

          <DetailList
            items={[
              { label: 'Mã nhà xe', value: operator.id, copyValue: operator.id, mono: true },
              { label: 'Tên nhà xe', value: operator.name },
              { label: 'Email liên hệ', value: operator.contactEmail, copyValue: operator.contactEmail },
              { label: 'Số tuyến đang mở', value: operator.activeRoutes.toLocaleString('vi-VN') },
              { label: 'Booking trong tháng', value: operator.monthlyBookings.toLocaleString('vi-VN') },
              { label: 'Ngày tham gia', value: formatDate(operator.createdAt) },
            ]}
          />
        </div>
      ) : null}
    </DetailDrawer>
  );
}

export function UserDetailDrawer({
  user,
  currentUserId,
  onClose,
  onChanged,
}: {
  user: AdminUser | null;
  currentUserId?: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [confirmMode, setConfirmMode] = useState<'activate' | 'suspend' | null>(null);
  const [busy, setBusy] = useState(false);
  const [utilityBusy, setUtilityBusy] = useState<'verify' | 'reset' | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [localStatus, setLocalStatus] = useState<UserStatus | null>(null);

  useEffect(() => {
    setConfirmMode(null);
    setFeedback(null);
    setLocalStatus(null);
  }, [user?.id]);

  const isSelf = Boolean(user && currentUserId && user.id === currentUserId);
  const effectiveStatus = localStatus ?? user?.status ?? 'ACTIVE';
  const canActivate = !isSelf && (effectiveStatus === 'PENDING_VERIFICATION' || effectiveStatus === 'SUSPENDED');
  const canSuspend = !isSelf && effectiveStatus === 'ACTIVE';

  const handleStatusChange = async (nextStatus: 'ACTIVE' | 'SUSPENDED', _reason: string) => {
    if (!user) return;
    setBusy(true);
    setFeedback(null);
    try {
      await request(`/users/admin/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setLocalStatus(nextStatus);
      setConfirmMode(null);
      setFeedback({
        type: 'success',
        message:
          nextStatus === 'ACTIVE'
            ? `Đã kích hoạt tài khoản ${user.email}.`
            : `Đã tạm khóa tài khoản ${user.email}.`,
      });
      onChanged();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể cập nhật trạng thái tài khoản.'));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setUtilityBusy('verify');
    setFeedback(null);
    try {
      await request(`/users/admin/${user.id}/resend-verification`, { method: 'POST' });
      setFeedback({ type: 'success', message: `Đã gửi lại mã xác minh tới ${user.email}.` });
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể gửi lại email xác minh.'));
    } finally {
      setUtilityBusy(null);
    }
  };

  const handleResetPassword = async () => {
    if (!user) return;
    setUtilityBusy('reset');
    setFeedback(null);
    try {
      await request(`/users/admin/${user.id}/reset-password`, { method: 'POST' });
      setFeedback({ type: 'success', message: `Đã gửi liên kết đặt lại mật khẩu tới ${user.email}.` });
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể gửi liên kết đặt lại mật khẩu.'));
    } finally {
      setUtilityBusy(null);
    }
  };

  return (
    <DetailDrawer
      open={Boolean(user)}
      title={user?.name ?? ''}
      subtitle={user?.email}
      onClose={onClose}
      footer={
        user ? (
          <>
            {canActivate ? (
              <Button
                tone="primary"
                size="sm"
                disabled={busy || utilityBusy !== null}
                onClick={() => {
                  setFeedback(null);
                  setConfirmMode('activate');
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {effectiveStatus === 'PENDING_VERIFICATION' ? 'Duyệt kích hoạt' : 'Mở khóa'}
              </Button>
            ) : null}
            {canSuspend ? (
              <Button
                tone="danger"
                size="sm"
                disabled={busy || utilityBusy !== null}
                onClick={() => {
                  setFeedback(null);
                  setConfirmMode('suspend');
                }}
              >
                <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                Tạm khóa
              </Button>
            ) : null}
            <Button tone="secondary" size="sm" onClick={onClose}>
              Đóng
            </Button>
          </>
        ) : null
      }
    >
      {user ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={accountMark(effectiveStatus).tone}>
              {accountMark(effectiveStatus).label}
            </StatusPill>
            <StatusPill tone="info">{roleLabelShort[user.role]}</StatusPill>
            <StatusPill tone={user.verified ? 'positive' : 'warning'}>
              {user.verified ? 'Đã xác thực' : 'Chưa xác thực đủ'}
            </StatusPill>
            {isSelf ? <StatusPill tone="neutral">Tài khoản hiện tại</StatusPill> : null}
          </div>

          <ActionBanner feedback={feedback} />

          {confirmMode === 'activate' ? (
            <ConfirmActionBox
              title={`Kích hoạt tài khoản ${user.email}?`}
              description="Người dùng sẽ có thể đăng nhập và sử dụng hệ thống bình thường."
              confirmLabel="Xác nhận kích hoạt"
              confirmTone="primary"
              requireReason
              reasonLabel="Lý do kích hoạt / duyệt"
              reasonPlaceholder="VD: Đã xác minh thông tin tài khoản theo yêu cầu hỗ trợ…"
              busy={busy}
              onCancel={() => setConfirmMode(null)}
              onConfirm={(reason) => void handleStatusChange('ACTIVE', reason)}
            />
          ) : null}

          {confirmMode === 'suspend' ? (
            <ConfirmActionBox
              title={`Tạm khóa tài khoản ${user.email}?`}
              description="Tài khoản sẽ bị chặn đăng nhập ngay lập tức."
              confirmLabel="Xác nhận tạm khóa"
              confirmTone="danger"
              requireReason
              reasonLabel="Lý do tạm khóa"
              reasonPlaceholder="VD: Phát hiện đặt vé bất thường / Yêu cầu tạm khóa từ chủ tài khoản…"
              busy={busy}
              onCancel={() => setConfirmMode(null)}
              onConfirm={(reason) => void handleStatusChange('SUSPENDED', reason)}
            />
          ) : null}

          <DetailList
            items={[
              { label: 'ID tài khoản', value: user.id, copyValue: user.id, mono: true },
              { label: 'Họ tên', value: user.name },
              { label: 'Email', value: user.email, copyValue: user.email },
              { label: 'Số điện thoại', value: user.phone ?? '—', copyValue: user.phone ?? undefined },
              { label: 'Vai trò', value: roleLabelShort[user.role] },
              { label: 'Xác minh email', value: user.isEmailVerified ? 'Đã xác minh' : 'Chưa xác minh' },
              { label: 'Xác minh SĐT', value: user.isPhoneVerified ? 'Đã xác minh' : 'Chưa xác minh' },
              { label: 'Ngày tham gia', value: formatDate(user.createdAt) },
            ]}
          />

          <div className="rounded-card border border-rule bg-raised/50 p-3.5">
            <p className="text-small font-semibold text-ink">Hỗ trợ tài khoản nhanh</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {!user.isEmailVerified ? (
                <Button
                  tone="secondary"
                  size="sm"
                  isLoading={utilityBusy === 'verify'}
                  disabled={busy || utilityBusy !== null}
                  onClick={() => void handleResendVerification()}
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Gửi lại mã xác minh
                </Button>
              ) : null}
              <Button
                tone="secondary"
                size="sm"
                isLoading={utilityBusy === 'reset'}
                disabled={busy || utilityBusy !== null}
                onClick={() => void handleResetPassword()}
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                Gửi link đặt lại mật khẩu
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </DetailDrawer>
  );
}

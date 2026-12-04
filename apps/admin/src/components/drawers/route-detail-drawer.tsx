'use client';

import { useEffect, useState } from 'react';
import { Loader2, MapPin, PauseCircle, PlayCircle, Trash2 } from 'lucide-react';
import { Button, StatusPill } from '@/components/ui';
import {
  ActionBanner,
  ConfirmActionBox,
  DetailDrawer,
  DetailList,
  formatActionError,
  type ActionFeedback,
} from '@/components/detail-drawer';
import { request, useApi } from '@/lib/api';
import { formatDateTime, formatVnd } from '@/lib/format';
import { busTypeLabel, routeMark } from '@/lib/status';
import type { AdminRoute, ItemResponse, RouteStatus } from '@/lib/types';

type RawStopPoint = {
  id?: string;
  name?: string;
  address?: string;
  time?: string;
};

type RouteFullDetail = {
  id?: string;
  departureLocation?: string | null;
  arrivalLocation?: string | null;
  arrivalTime?: string | null;
  duration?: number | null;
  licensePlate?: string | null;
  status?: RouteStatus;
  amenities?: unknown;
  pickupPoints?: unknown;
  dropoffPoints?: unknown;
  policies?: unknown;
};

function parseStringList(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          return String(obj.title ?? obj.label ?? obj.description ?? obj.name ?? '');
        }
        return '';
      })
      .filter((text) => text.trim().length > 0);
  }
  if (typeof raw === 'object') {
    return Object.entries(raw as Record<string, unknown>)
      .filter(([, val]) => val !== null && val !== undefined && val !== '')
      .map(([k, val]) => `${k}: ${String(val)}`);
  }
  if (typeof raw === 'string' && raw.trim()) return [raw.trim()];
  return [];
}

function parseStopPoints(raw: unknown): RawStopPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : undefined,
      name: typeof item.name === 'string' ? item.name : typeof item.location === 'string' ? item.location : 'Điểm dừng',
      address: typeof item.address === 'string' ? item.address : undefined,
      time: typeof item.time === 'string' ? item.time : undefined,
    }));
}

function formatDuration(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h <= 0) return `${m} phút`;
  if (m <= 0) return `${h} giờ`;
  return `${h} giờ ${m} phút`;
}

export function RouteDetailDrawer({
  route,
  onClose,
  onChanged,
}: {
  route: AdminRoute | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const detailApi = useApi<ItemResponse<RouteFullDetail>>(route ? `/routes/${route.id}` : null);
  const detail = detailApi.data?.data;

  const [confirmMode, setConfirmMode] = useState<'toggle' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [localStatus, setLocalStatus] = useState<RouteStatus | null>(null);

  useEffect(() => {
    setConfirmMode(null);
    setFeedback(null);
    setLocalStatus(null);
  }, [route?.id]);

  const effectiveStatus = localStatus ?? detail?.status ?? route?.status ?? 'ACTIVE';
  const nextToggleStatus: RouteStatus = effectiveStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
  const canToggle = effectiveStatus !== 'DELETED';
  const canDelete = effectiveStatus !== 'DELETED';

  const handleToggleStatus = async () => {
    if (!route) return;
    setBusy(true);
    setFeedback(null);
    try {
      await request(`/routes/${route.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextToggleStatus }),
      });
      setLocalStatus(nextToggleStatus);
      setConfirmMode(null);
      setFeedback({
        type: 'success',
        message:
          nextToggleStatus === 'ACTIVE'
            ? `Đã mở bán lại tuyến "${route.name}".`
            : `Đã tạm dừng tuyến "${route.name}".`,
      });
      detailApi.reload();
      onChanged();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể cập nhật trạng thái tuyến xe.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRoute = async () => {
    if (!route) return;
    setBusy(true);
    setFeedback(null);
    try {
      await request(`/routes/${route.id}`, { method: 'DELETE' });
      setLocalStatus('DELETED');
      setConfirmMode(null);
      setFeedback({ type: 'success', message: `Đã xóa tuyến "${route.name}".` });
      onChanged();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể xóa tuyến xe.'));
    } finally {
      setBusy(false);
    }
  };

  const amenities = parseStringList(detail?.amenities);
  const policies = parseStringList(detail?.policies);
  const pickupPoints = parseStopPoints(detail?.pickupPoints);
  const dropoffPoints = parseStopPoints(detail?.dropoffPoints);

  return (
    <DetailDrawer
      open={Boolean(route)}
      title={route?.name ?? ''}
      subtitle={route ? `${route.origin} → ${route.destination}` : undefined}
      onClose={onClose}
      footer={
        route ? (
          <>
            {canToggle ? (
              <Button
                tone={effectiveStatus === 'ACTIVE' ? 'secondary' : 'primary'}
                size="sm"
                disabled={busy}
                onClick={() => {
                  setFeedback(null);
                  setConfirmMode('toggle');
                }}
              >
                {effectiveStatus === 'ACTIVE' ? (
                  <>
                    <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Tạm dừng tuyến
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Mở bán lại
                  </>
                )}
              </Button>
            ) : null}
            {canDelete ? (
              <Button
                tone="danger"
                size="sm"
                disabled={busy}
                onClick={() => {
                  setFeedback(null);
                  setConfirmMode('delete');
                }}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Xóa tuyến
              </Button>
            ) : null}
            <Button tone="secondary" size="sm" onClick={onClose}>
              Đóng
            </Button>
          </>
        ) : null
      }
    >
      {route ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={routeMark(effectiveStatus).tone}>
              {routeMark(effectiveStatus).label}
            </StatusPill>
            <StatusPill tone="info">{busTypeLabel[route.busType]}</StatusPill>
            <StatusPill tone={route.hasBusTemplate ? 'positive' : 'neutral'}>
              {route.hasBusTemplate ? 'Có sơ đồ ghế' : 'Chưa gắn mẫu xe'}
            </StatusPill>
            {detailApi.loading ? (
              <span className="inline-flex items-center gap-1 text-small text-muted">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Đang tải…
              </span>
            ) : null}
          </div>

          <ActionBanner feedback={feedback} />

          {confirmMode === 'toggle' ? (
            <ConfirmActionBox
              title={
                nextToggleStatus === 'ACTIVE'
                  ? `Mở bán lại tuyến "${route.name}"?`
                  : `Tạm dừng tuyến "${route.name}"?`
              }
              description={
                nextToggleStatus === 'ACTIVE'
                  ? 'Tuyến xe sẽ hiển thị trở lại trong kết quả tìm kiếm của hành khách.'
                  : 'Hành khách sẽ tạm thời không thể đặt vé mới trên tuyến này.'
              }
              confirmLabel={nextToggleStatus === 'ACTIVE' ? 'Mở bán lại' : 'Tạm dừng'}
              confirmTone={nextToggleStatus === 'ACTIVE' ? 'primary' : 'danger'}
              busy={busy}
              onCancel={() => setConfirmMode(null)}
              onConfirm={() => void handleToggleStatus()}
            />
          ) : null}

          {confirmMode === 'delete' ? (
            <ConfirmActionBox
              title={`Xóa mềm tuyến "${route.name}"?`}
              description="Tuyến sẽ chuyển sang trạng thái Đã xóa và không còn mở bán. Các đơn đặt vé cũ vẫn được bảo toàn."
              confirmLabel="Xác nhận xóa"
              confirmTone="danger"
              busy={busy}
              onCancel={() => setConfirmMode(null)}
              onConfirm={() => void handleDeleteRoute()}
            />
          ) : null}

          {route.totalSeats !== null && route.totalSeats > 0 && route.availableSeats !== null ? (
            <div className="rounded-card border border-rule bg-raised/60 p-3.5">
              <div className="flex items-baseline justify-between text-small">
                <span className="font-semibold text-ink">Tỷ lệ lấp đầy ghế</span>
                <span className="tabular text-muted">
                  Đã đặt {Math.max(0, route.totalSeats - route.availableSeats)}/{route.totalSeats} ghế (
                  {Math.round(
                    (Math.max(0, route.totalSeats - route.availableSeats) / route.totalSeats) * 100
                  )}
                  %)
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-active">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (Math.max(0, route.totalSeats - route.availableSeats) / route.totalSeats) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          ) : null}

          <DetailList
            items={[
              { label: 'Mã tuyến', value: route.id, copyValue: route.id, mono: true },
              { label: 'Nhà xe', value: route.operatorName },
              { label: 'Điểm đi', value: detail?.departureLocation ? `${route.origin} (${detail.departureLocation})` : route.origin },
              { label: 'Điểm đến', value: detail?.arrivalLocation ? `${route.destination} (${detail.arrivalLocation})` : route.destination },
              { label: 'Giờ khởi hành', value: formatDateTime(route.departureTime) },
              ...(detail?.arrivalTime ? [{ label: 'Giờ đến dự kiến', value: formatDateTime(detail.arrivalTime) }] : []),
              ...(detail?.duration ? [{ label: 'Thời gian di chuyển', value: formatDuration(detail.duration) }] : []),
              ...(detail?.licensePlate ? [{ label: 'Biển số xe', value: detail.licensePlate, mono: true }] : []),
              { label: 'Loại xe', value: busTypeLabel[route.busType] },
              { label: 'Giá vé niêm yết', value: <strong>{formatVnd(route.price)}</strong> },
            ]}
          />

          {pickupPoints.length > 0 || dropoffPoints.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-card border border-rule bg-raised/40 p-3">
                <p className="flex items-center gap-1 text-small font-semibold text-ink">
                  <MapPin className="h-3.5 w-3.5 text-positive" aria-hidden="true" />
                  Điểm đón ({pickupPoints.length})
                </p>
                <ul className="mt-2 space-y-1.5 text-small">
                  {pickupPoints.length === 0 ? (
                    <li className="text-muted">Chưa cấu hình</li>
                  ) : (
                    pickupPoints.map((pt, idx) => (
                      <li key={pt.id ?? idx} className="text-ink">
                        <span className="font-medium">{pt.time ? `${pt.time} · ` : ''}{pt.name}</span>
                        {pt.address ? <p className="text-[11px] text-muted">{pt.address}</p> : null}
                      </li>
                    ))
                  )}
                </ul>
              </div>
              <div className="rounded-card border border-rule bg-raised/40 p-3">
                <p className="flex items-center gap-1 text-small font-semibold text-ink">
                  <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  Điểm trả ({dropoffPoints.length})
                </p>
                <ul className="mt-2 space-y-1.5 text-small">
                  {dropoffPoints.length === 0 ? (
                    <li className="text-muted">Chưa cấu hình</li>
                  ) : (
                    dropoffPoints.map((pt, idx) => (
                      <li key={pt.id ?? idx} className="text-ink">
                        <span className="font-medium">{pt.time ? `${pt.time} · ` : ''}{pt.name}</span>
                        {pt.address ? <p className="text-[11px] text-muted">{pt.address}</p> : null}
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          ) : null}

          {amenities.length > 0 ? (
            <div>
              <p className="text-small font-semibold text-ink">Tiện ích trên xe</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {amenities.map((item) => (
                  <span
                    key={item}
                    className="rounded-control border border-border bg-raised px-2 py-0.5 text-[12px] text-ink"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {policies.length > 0 ? (
            <div>
              <p className="text-small font-semibold text-ink">Chính sách tuyến</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-small text-muted">
                {policies.map((pol, idx) => (
                  <li key={idx}>{pol}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </DetailDrawer>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui';
import {
  ActionBanner,
  formatActionError,
  type ActionFeedback,
} from '@/components/detail-drawer';
import { request, useApi } from '@/lib/api';
import { busTypeLabel } from '@/lib/status';
import type { BusType, ItemResponse } from '@/lib/types';

type BusTemplateOption = {
  id: string;
  name: string;
  busType: BusType;
  totalSeats: number;
  floors?: number;
};

const AMENITY_PRESETS = ['Wifi', 'Điều hòa', 'Nước uống', 'Chăn gối', 'Sạc USB', 'Nhà vệ sinh'] as const;

function defaultDateTimeLocal(hoursFromNow: number): string {
  const d = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CreateRouteModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const templatesApi = useApi<ItemResponse<BusTemplateOption[]>>(open ? '/bus-templates' : null);
  const templates = useMemo(() => templatesApi.data?.data ?? [], [templatesApi.data]);

  const [name, setName] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departureLocation, setDepartureLocation] = useState('');
  const [arrivalLocation, setArrivalLocation] = useState('');
  const [departureTime, setDepartureTime] = useState(() => defaultDateTimeLocal(24));
  const [arrivalTime, setArrivalTime] = useState(() => defaultDateTimeLocal(30));
  const [price, setPrice] = useState('250000');
  const [busType, setBusType] = useState<BusType>('SLEEPER');
  const [busTemplateId, setBusTemplateId] = useState('');
  const [amenities, setAmenities] = useState<string[]>(['Wifi', 'Điều hòa', 'Nước uống']);
  const [policyText, setPolicyText] = useState('Hủy miễn phí trước 24h khởi hành; đổi vé miễn phí 1 lần.');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose, submitting]);

  useEffect(() => {
    if (!open || busTemplateId || templates.length === 0) return;
    const first = templates[0];
    if (first) {
      setBusTemplateId(first.id);
      setBusType(first.busType);
    }
  }, [open, busTemplateId, templates]);

  const computedDuration = useMemo(() => {
    const start = new Date(departureTime).getTime();
    const end = new Date(arrivalTime).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
    return Math.round((end - start) / 60_000);
  }, [departureTime, arrivalTime]);

  if (!open) return null;

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim() || `${origin.trim()} – ${destination.trim()}`;
    const parsedPrice = Number(price);

    if (!origin.trim() || !destination.trim()) {
      setFeedback({ type: 'error', message: 'Vui lòng nhập đầy đủ điểm đi và điểm đến.' });
      return;
    }
    if (computedDuration <= 0) {
      setFeedback({ type: 'error', message: 'Giờ đến dự kiến phải sau giờ khởi hành.' });
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFeedback({ type: 'error', message: 'Giá vé phải là số không âm.' });
      return;
    }
    if (!busTemplateId.trim()) {
      setFeedback({ type: 'error', message: 'Vui lòng chọn mẫu xe (busTemplateId).' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const policies = policyText
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);

      await request('/routes', {
        method: 'POST',
        body: JSON.stringify({
          name: trimmedName,
          origin: origin.trim(),
          destination: destination.trim(),
          departureLocation: departureLocation.trim() || undefined,
          arrivalLocation: arrivalLocation.trim() || undefined,
          departureTime: new Date(departureTime).toISOString(),
          arrivalTime: new Date(arrivalTime).toISOString(),
          duration: computedDuration,
          price: parsedPrice,
          busType,
          busTemplateId: busTemplateId.trim(),
          amenities,
          policies: policies.length > 0 ? policies : undefined,
        }),
      });

      setName('');
      setOrigin('');
      setDestination('');
      setDepartureLocation('');
      setArrivalLocation('');
      onCreated();
      onClose();
    } catch (err) {
      setFeedback(formatActionError(err, 'Không thể tạo tuyến xe mới. Kiểm tra lại dữ liệu nhập.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'h-9 w-full rounded-control border border-control bg-sheet px-3 text-[13px] text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:bg-raised disabled:text-muted';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo tuyến xe mới"
    >
      <button
        type="button"
        aria-label="Đóng hộp thoại tạo tuyến"
        onClick={() => {
          if (!submitting) onClose();
        }}
        className="absolute inset-0 bg-ink/30"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-[600px] flex-col rounded-[24px] border border-border/70 bg-sheet shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-rule px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-sans text-[18px] font-bold tracking-tight text-ink">Tạo tuyến xe mới</h2>
            <p className="mt-0.5 text-small text-muted">
              Tổng số ghế và sơ đồ chỗ ngồi được tự động lấy theo mẫu xe đã chọn.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng"
            className="grid h-8 w-8 place-items-center rounded-xl bg-raised text-muted hover:bg-active hover:text-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="space-y-4">
            <ActionBanner feedback={feedback} />

            <div>
              <label htmlFor="route-name" className="mb-1 block text-small font-semibold text-ink">
                Tên tuyến
              </label>
              <input
                id="route-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Sài Gòn – Đà Lạt (Limousine đêm)"
                disabled={submitting}
                className={inputClass}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="route-origin" className="mb-1 block text-small font-semibold text-ink">
                  Điểm đi <span className="text-negative">*</span>
                </label>
                <input
                  id="route-origin"
                  type="text"
                  required
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="VD: Hồ Chí Minh"
                  disabled={submitting}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="route-destination" className="mb-1 block text-small font-semibold text-ink">
                  Điểm đến <span className="text-negative">*</span>
                </label>
                <input
                  id="route-destination"
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="VD: Đà Lạt"
                  disabled={submitting}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="route-dep-loc" className="mb-1 block text-small font-semibold text-ink">
                  Bến / điểm xuất phát
                </label>
                <input
                  id="route-dep-loc"
                  type="text"
                  value={departureLocation}
                  onChange={(e) => setDepartureLocation(e.target.value)}
                  placeholder="VD: Bến xe Miền Đông mới"
                  disabled={submitting}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="route-arr-loc" className="mb-1 block text-small font-semibold text-ink">
                  Bến / điểm đến
                </label>
                <input
                  id="route-arr-loc"
                  type="text"
                  value={arrivalLocation}
                  onChange={(e) => setArrivalLocation(e.target.value)}
                  placeholder="VD: Bến xe liên tỉnh Đà Lạt"
                  disabled={submitting}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="route-dep-time" className="mb-1 block text-small font-semibold text-ink">
                  Giờ khởi hành <span className="text-negative">*</span>
                </label>
                <input
                  id="route-dep-time"
                  type="datetime-local"
                  required
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  disabled={submitting}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="route-arr-time" className="mb-1 block text-small font-semibold text-ink">
                  Giờ đến dự kiến <span className="text-negative">*</span>
                </label>
                <input
                  id="route-arr-time"
                  type="datetime-local"
                  required
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                  disabled={submitting}
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-muted">
                  Thời lượng: {computedDuration > 0 ? `${computedDuration} phút` : 'Chưa hợp lệ'}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="route-template" className="mb-1 block text-small font-semibold text-ink">
                  Mẫu sơ đồ xe <span className="text-negative">*</span>
                </label>
                {templates.length > 0 ? (
                  <select
                    id="route-template"
                    value={busTemplateId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setBusTemplateId(nextId);
                      const matched = templates.find((t) => t.id === nextId);
                      if (matched) setBusType(matched.busType);
                    }}
                    disabled={submitting}
                    className={inputClass}
                  >
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name} ({tpl.totalSeats} ghế · {busTypeLabel[tpl.busType]})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="route-template"
                    type="text"
                    required
                    value={busTemplateId}
                    onChange={(e) => setBusTemplateId(e.target.value)}
                    placeholder={
                      templatesApi.loading
                        ? 'Đang tải danh sách mẫu xe…'
                        : 'Nhập UUID mẫu xe (busTemplateId)'
                    }
                    disabled={submitting}
                    className={inputClass}
                  />
                )}
              </div>

              <div>
                <label htmlFor="route-price" className="mb-1 block text-small font-semibold text-ink">
                  Giá vé (VND) <span className="text-negative">*</span>
                </label>
                <input
                  id="route-price"
                  type="number"
                  min={0}
                  step={10000}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  disabled={submitting}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-small font-semibold text-ink">Tiện ích trên xe</p>
              <div className="flex flex-wrap gap-1.5">
                {AMENITY_PRESETS.map((item) => {
                  const active = amenities.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleAmenity(item)}
                      className={clsx(
                        'rounded-control border px-2.5 py-1 text-[12px] transition-colors',
                        active
                          ? 'border-accent bg-active font-semibold text-ink'
                          : 'border-border bg-sheet text-muted hover:text-ink'
                      )}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="route-policies" className="mb-1 block text-small font-semibold text-ink">
                Chính sách (ngăn cách bằng dấu chấm phẩy ;)
              </label>
              <input
                id="route-policies"
                type="text"
                value={policyText}
                onChange={(e) => setPolicyText(e.target.value)}
                disabled={submitting}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2 border-t border-rule pt-4">
            <Button tone="secondary" size="sm" onClick={onClose} disabled={submitting}>
              Hủy
            </Button>
            <Button tone="primary" size="sm" type="submit" isLoading={submitting}>
              Tạo tuyến xe
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

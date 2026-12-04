'use client';

/**
 * BusTypePreview - Hiển thị preview loại xe và sơ đồ ghế 2D / Cabin 3D (Thử nghiệm)
 * Dùng ở trang chi tiết chuyến xe trước khi vào trang chọn ghế
 */

import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import '@/styles/seatmap-3d.css';
import {
  SeatMap3D,
  SeatMapViewToggle,
  buildPreviewShowcase,
  type PreviewTemplateKey,
  type SeatMapViewMode,
} from './SeatMap/SeatMap3D';

export type BusType = 'STANDARD' | 'VIP' | 'LIMOUSINE' | 'SLEEPER' | 'SLEEPER_BUS';

interface BusTypePreviewProps {
  busType: BusType | string;
  totalSeats?: number;
  className?: string;
}

type SeatPreviewKind = 'sleeper' | 'cabin' | 'limousine' | 'vip' | 'standard';

type BusTypeConfig = {
  name: string;
  description: string;
  amenities: string[];
  seatPreview: SeatPreviewKind;
  defaultShowcaseKey: PreviewTemplateKey;
};

const SLEEPER_CONFIG: BusTypeConfig = {
  name: 'Xe giường nằm',
  description: 'Hai tầng, giường nằm thoải mái, riêng tư từng khoang',
  amenities: ['Giường nằm 2 tầng', 'Điều hòa', 'Wifi', 'Cổng sạc USB'],
  seatPreview: 'sleeper',
  defaultShowcaseKey: 'SLEEPER',
};

const BUS_TYPE_CONFIG: Record<string, BusTypeConfig> = {
  SLEEPER: SLEEPER_CONFIG,
  SLEEPER_BUS: SLEEPER_CONFIG,
  LIMOUSINE: {
    name: 'Limousine',
    description: 'Ghế massage cao cấp hoặc cabin đôi 2 tầng riêng tư',
    amenities: ['Màn hình', 'Wifi', 'Nước uống', 'USB sạc'],
    seatPreview: 'limousine',
    defaultShowcaseKey: 'LIMOUSINE',
  },
  VIP: {
    name: 'Ghế ngồi VIP',
    description: 'Ghế rộng, ngả êm ái cho hành trình ngắn và trung bình',
    amenities: ['Điều hòa', 'Wifi', 'Ngả ghế'],
    seatPreview: 'vip',
    defaultShowcaseKey: 'VIP',
  },
  STANDARD: {
    name: 'Xe ghế ngồi',
    description: 'Tiêu chuẩn, bố trí 2-2 thoáng rộng, giá phải chăng',
    amenities: ['Điều hòa', 'Wifi'],
    seatPreview: 'standard',
    defaultShowcaseKey: 'STANDARD',
  },
};

const DEFAULT_BUS_TYPE_CONFIG: BusTypeConfig = {
  name: 'Xe ghế ngồi',
  description: 'Tiêu chuẩn, giá phải chăng',
  amenities: ['Điều hòa', 'Wifi'],
  seatPreview: 'standard',
  defaultShowcaseKey: 'STANDARD',
};

const SHOWCASE_OPTIONS: Array<{ key: PreviewTemplateKey; label: string }> = [
  { key: 'SLEEPER', label: 'Giường nằm 2 tầng' },
  { key: 'CABIN', label: 'Cabin đôi 2 tầng' },
  { key: 'LIMOUSINE', label: 'Limousine VIP' },
  { key: 'VIP', label: 'Ghế ngồi VIP' },
  { key: 'STANDARD', label: 'Ghế ngồi 45 chỗ' },
];

function MiniSeat({
  variant,
  status = 'available',
}: {
  variant: SeatPreviewKind;
  status?: 'available' | 'booked';
}) {
  const sizeClass =
    variant === 'cabin'
      ? 'h-8 w-6'
      : variant === 'sleeper'
        ? 'h-7 w-5'
        : variant === 'limousine'
          ? 'h-6 w-6'
          : variant === 'vip'
            ? 'h-6 w-5'
            : 'h-5 w-4';

  return (
    <span
      className={cn(
        'inline-block rounded-md border',
        sizeClass,
        status === 'booked'
          ? 'border-border bg-muted'
          : variant === 'vip' || variant === 'cabin'
            ? 'border-primary/40 bg-accent'
            : 'border-border-strong bg-card'
      )}
    />
  );
}

function PreviewRow({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center justify-center gap-1.5">{children}</div>;
}

function Mini2DPreview({ kind }: { kind: SeatPreviewKind }) {
  if (kind === 'sleeper') {
    return (
      <div className="grid justify-items-center gap-2">
        <p className="text-xs font-semibold text-muted-foreground">Tầng trên</p>
        <PreviewRow>
          <MiniSeat variant="sleeper" />
          <MiniSeat variant="sleeper" />
          <MiniSeat variant="sleeper" />
        </PreviewRow>
        <p className="mt-1 text-xs font-semibold text-muted-foreground">Tầng dưới</p>
        <PreviewRow>
          <MiniSeat variant="sleeper" />
          <MiniSeat variant="sleeper" status="booked" />
          <MiniSeat variant="sleeper" />
        </PreviewRow>
      </div>
    );
  }

  if (kind === 'cabin') {
    return (
      <div className="grid justify-items-center gap-2">
        {[1, 2].map((row) => (
          <PreviewRow key={row}>
            <MiniSeat variant="cabin" />
            <MiniSeat variant="cabin" status={row === 1 ? 'booked' : 'available'} />
          </PreviewRow>
        ))}
      </div>
    );
  }

  if (kind === 'limousine') {
    return (
      <div className="grid justify-items-center gap-2">
        {[1, 2, 3].map((row) => (
          <PreviewRow key={row}>
            <MiniSeat variant="limousine" status={row === 2 ? 'booked' : 'available'} />
            <MiniSeat variant="limousine" />
          </PreviewRow>
        ))}
      </div>
    );
  }

  const rows = kind === 'vip' ? [1, 2] : [1, 2, 3];
  return (
    <div className="grid justify-items-center gap-2">
      {rows.map((row) => (
        <PreviewRow key={row}>
          <MiniSeat variant={kind} />
          <MiniSeat variant={kind} status={row === 1 ? 'booked' : 'available'} />
          <MiniSeat variant={kind} />
          <MiniSeat variant={kind} />
        </PreviewRow>
      ))}
    </div>
  );
}

export function BusTypePreview({ busType, totalSeats, className }: BusTypePreviewProps) {
  const type = String(busType || 'STANDARD').toUpperCase();
  const config = BUS_TYPE_CONFIG[type] ?? DEFAULT_BUS_TYPE_CONFIG;

  const initialShowcaseKey: PreviewTemplateKey =
    type === 'LIMOUSINE' && totalSeats === 20
      ? 'CABIN'
      : config.defaultShowcaseKey;

  const [viewMode, setViewMode] = useState<SeatMapViewMode>('3d');
  const [activeTemplateKey, setActiveTemplateKey] =
    useState<PreviewTemplateKey>(initialShowcaseKey);
  const [demoSelected, setDemoSelected] = useState<string[]>([]);

  const showcase = useMemo(
    () => buildPreviewShowcase(activeTemplateKey),
    [activeTemplateKey]
  );

  const handleTemplateSwitch = (nextKey: PreviewTemplateKey) => {
    setActiveTemplateKey(nextKey);
    setDemoSelected([]);
  };

  const handleDemoSelect = (seatId: string) => {
    setDemoSelected((prev) =>
      prev.includes(seatId)
        ? prev.filter((id) => id !== seatId)
        : prev.length >= 3
          ? [...prev.slice(1), seatId]
          : [...prev, seatId]
    );
  };

  const demoSelectedLabels = useMemo(
    () =>
      demoSelected.map((id) => {
        const match = showcase.seats.find((s) => s.id === id);
        return match?.seatLabel || id;
      }),
    [demoSelected, showcase.seats]
  );

  return (
    <section className={cn('sm3d-preview-card', className)}>
      <div className="sm3d-preview-header">
        <div>
          <h3 className="font-display text-lg font-bold text-foreground">{config.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{config.description}</p>
        </div>
        {totalSeats ? (
          <span className="inline-flex items-center rounded-lg bg-accent px-3 py-1 text-xs font-extrabold text-accent-foreground">
            {totalSeats} chỗ
          </span>
        ) : null}
      </div>

      <SeatMapViewToggle
        mode={viewMode}
        onChange={setViewMode}
        title="Xem trước sơ đồ nội thất xe"
        subtitle="Thử xoay 3D, tách 2 tầng hoặc bấm thử vào ghế/giường trước khi đặt vé"
      />

      {viewMode === '3d' ? (
        <div>
          <div
            className="sm3d-preview-tabs"
            role="group"
            aria-label="Chọn cấu hình xe minh họa 3D"
          >
            {SHOWCASE_OPTIONS.map((option) => {
              const isActive = activeTemplateKey === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => handleTemplateSwitch(option.key)}
                  aria-pressed={isActive}
                  className={cn('sm3d-pill', isActive && 'is-active')}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <SeatMap3D
            busTemplate={showcase.busTemplate}
            seats={showcase.seats}
            selectedSeats={demoSelected}
            onSeatSelect={handleDemoSelect}
            compact
            onSwitchTo2D={() => setViewMode('2d')}
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {demoSelectedLabels.length > 0 ? (
                <>
                  Đang xem thử: <strong className="text-foreground">{demoSelectedLabels.join(', ')}</strong>
                </>
              ) : (
                'Sơ đồ 3D minh họa bố cục xe — tình trạng ghế thực tế hiển thị khi bấm "Chọn ghế".'
              )}
            </span>
            {demoSelectedLabels.length > 0 ? (
              <button
                type="button"
                onClick={() => setDemoSelected([])}
                className="sm3d-fallback-link"
              >
                Bỏ chọn thử
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-bold text-foreground">Sơ đồ minh họa 2D</p>
            <div className="rounded-xl border border-border bg-background p-4" aria-hidden="true">
              <Mini2DPreview kind={config.seatPreview} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Sơ đồ minh họa cách bố trí chỗ ngồi của dòng xe này.
            </p>
          </div>

          <div>
            <p className="mb-2 text-sm font-bold text-foreground">Tiện nghi tiêu chuẩn</p>
            <ul className="flex flex-wrap gap-2 p-0 list-none">
              {config.amenities.map((amenity) => (
                <li
                  key={amenity}
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground"
                >
                  {amenity}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

export function BusTypeBadge({
  busType,
  className,
}: {
  busType: BusType | string;
  className?: string;
}) {
  const type = String(busType || 'STANDARD').toUpperCase();
  const config = BUS_TYPE_CONFIG[type] ?? DEFAULT_BUS_TYPE_CONFIG;

  return (
    <span className={cn('booking-bus-badge', className)}>
      {config.name}
    </span>
  );
}

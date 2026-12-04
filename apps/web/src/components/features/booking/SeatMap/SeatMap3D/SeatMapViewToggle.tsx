'use client';

import React from 'react';
import { Box, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SeatMapViewMode = '2d' | '3d';

interface SeatMapViewToggleProps {
  mode: SeatMapViewMode;
  onChange: (mode: SeatMapViewMode) => void;
  title?: string;
  subtitle?: string;
  className?: string;
}

export function SeatMapViewToggle({
  mode,
  onChange,
  title = 'Chế độ hiển thị sơ đồ',
  subtitle = 'Xoay 360°, phóng to và tách 2 tầng trực quan trước khi giữ chỗ',
  className,
}: SeatMapViewToggleProps) {
  return (
    <div className={cn('sm3d-mode-bar', className)}>
      <div className="sm3d-mode-meta">
        <p className="sm3d-mode-title">
          <span>{title}</span>
          <span className="sm3d-beta-badge">3D Thử nghiệm</span>
        </p>
        <p className="sm3d-mode-sub">{subtitle}</p>
      </div>

      <div
        className="sm3d-segmented"
        role="tablist"
        aria-label="Chọn chế độ sơ đồ ghế 2D hoặc 3D"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === '2d'}
          onClick={() => onChange('2d')}
          className={cn('sm3d-segmented-btn', mode === '2d' && 'is-active')}
        >
          <LayoutGrid size={15} aria-hidden="true" />
          <span>Sơ đồ 2D</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === '3d'}
          onClick={() => onChange('3d')}
          className={cn('sm3d-segmented-btn', mode === '3d' && 'is-active')}
        >
          <Box size={15} aria-hidden="true" />
          <span>Cabin 3D</span>
        </button>
      </div>
    </div>
  );
}

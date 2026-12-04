'use client';

import React from 'react';
import type { SeatDetail } from '@vexeviet/types';
import {
  Box,
  Compass,
  Eye,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  SplitSquareVertical,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CAMERA_PRESETS,
  describeSeatLocation,
  getSeatStatusMeta,
  type CameraPresetId,
  type DeckViewMode,
} from './types';

interface SeatMap3DToolbarProps {
  activePreset: CameraPresetId | null;
  onSelectPreset: (preset: CameraPresetId) => void;
  isTwoDeck: boolean;
  deckMode: DeckViewMode;
  onSelectDeckMode: (mode: DeckViewMode) => void;
}

const DECK_OPTIONS: Array<{ id: DeckViewMode; label: string }> = [
  { id: 'exploded', label: 'Tách 2 tầng' },
  { id: 'stacked', label: 'Xếp chồng 3D' },
  { id: 'lower', label: 'Tầng dưới' },
  { id: 'upper', label: 'Tầng trên' },
];

export function SeatMap3DToolbar({
  activePreset,
  onSelectPreset,
  isTwoDeck,
  deckMode,
  onSelectDeckMode,
}: SeatMap3DToolbarProps) {
  return (
    <div className="sm3d-toolbar" role="toolbar" aria-label="Điều khiển góc nhìn 3D">
      {/* Camera presets */}
      <div className="sm3d-control-group" aria-label="Góc camera">
        {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetKey) => {
          const preset = CAMERA_PRESETS[presetKey];
          const Icon =
            presetKey === 'isometric'
              ? Box
              : presetKey === 'top'
                ? Compass
                : Eye;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              aria-pressed={activePreset === preset.id}
              className={cn('sm3d-pill', activePreset === preset.id && 'is-active')}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>

      {/* Multi-deck selector (2-deck sleeper / luxury cabin buses) */}
      {isTwoDeck ? (
        <div className="sm3d-control-group" aria-label="Chế độ hiển thị 2 tầng">
          {DECK_OPTIONS.map((option) => {
            const Icon = option.id === 'exploded' ? SplitSquareVertical : Layers;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onSelectDeckMode(option.id)}
                aria-pressed={deckMode === option.id}
                className={cn('sm3d-pill', deckMode === option.id && 'is-active')}
              >
                {option.id === 'exploded' || option.id === 'stacked' ? (
                  <Icon size={14} aria-hidden="true" />
                ) : null}
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

interface SeatMap3DZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

export function SeatMap3DZoomControls({
  onZoomIn,
  onZoomOut,
  onReset,
}: SeatMap3DZoomControlsProps) {
  return (
    <div className="sm3d-hud-bottom-right" aria-label="Thu phóng sơ đồ 3D">
      <button
        type="button"
        onClick={onZoomOut}
        className="sm3d-zoom-btn"
        aria-label="Thu nhỏ 3D"
        title="Thu nhỏ (-)"
      >
        <Minus size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onZoomIn}
        className="sm3d-zoom-btn"
        aria-label="Phóng to 3D"
        title="Phóng to (+)"
      >
        <Plus size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onReset}
        className="sm3d-zoom-btn"
        aria-label="Đặt lại góc nhìn 3D"
        title="Đặt lại góc nhìn (R)"
      >
        <RotateCcw size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

interface SeatInspectorHUDProps {
  seat: SeatDetail | null;
  isSelected: boolean;
  isRecommended?: boolean;
  columns: string[];
  maxRow: number;
  floors: number;
}

export function SeatInspectorHUD({
  seat,
  isSelected,
  isRecommended = false,
  columns,
  maxRow,
  floors,
}: SeatInspectorHUDProps) {
  if (!seat) return null;

  const statusMeta = getSeatStatusMeta(seat, isSelected);
  const location = describeSeatLocation(seat, columns, maxRow, floors);

  return (
    <div className="sm3d-inspector" role="status" aria-live="polite">
      <div className="sm3d-inspector-head">
        <span className="sm3d-inspector-code">
          {location.seatKindLabel} {seat.seatLabel}
        </span>
        <span className={cn('sm3d-inspector-status', `is-${statusMeta.key}`)}>
          {statusMeta.label}
        </span>
      </div>

      <div className="sm3d-inspector-meta">
        <span>{location.deckLabel}</span>
        <span>·</span>
        <span>{location.positionLabel}</span>
        <span>·</span>
        <span>{location.zoneLabel}</span>
        {isRecommended && statusMeta.key === 'available' ? (
          <span className="sm3d-inspector-rec-pill">★ Gợi ý chuẩn gu</span>
        ) : null}
      </div>

      <div className="sm3d-inspector-foot">
        <span className="sm3d-inspector-price">
          {seat.finalPrice.toLocaleString('vi-VN')}đ
        </span>
        <span className="sm3d-inspector-action">{statusMeta.actionHint}</span>
      </div>
    </div>
  );
}

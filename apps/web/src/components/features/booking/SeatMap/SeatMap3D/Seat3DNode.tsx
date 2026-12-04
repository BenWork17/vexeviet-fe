'use client';

import React from 'react';
import type { SeatDetail } from '@vexeviet/types';
import { cn } from '@/lib/utils';
import {
  describeSeatLocation,
  getSeatStatusMeta,
  type SeatVisualKind,
} from './types';

interface Seat3DNodeProps {
  seat: SeatDetail;
  visualKind: SeatVisualKind;
  isSelected: boolean;
  isRecommended?: boolean;
  columns: string[];
  maxRow: number;
  floors: number;
  compact?: boolean;
  onSelect: (seatId: string) => void;
  onInspect: (seat: SeatDetail | null) => void;
}

export function Seat3DNode({
  seat,
  visualKind,
  isSelected,
  isRecommended = false,
  columns,
  maxRow,
  floors,
  compact = false,
  onSelect,
  onInspect,
}: Seat3DNodeProps) {
  const statusMeta = getSeatStatusMeta(seat, isSelected);
  const locationMeta = describeSeatLocation(seat, columns, maxRow, floors);
  const isAvailable = seat.status === 'AVAILABLE' && seat.isSelectable;
  const canInteract = isAvailable || isSelected;
  const isSleeperPod = visualKind === 'sleeper' || visualKind === 'cabin';
  const isVipTier =
    visualKind === 'vip' ||
    visualKind === 'limo' ||
    visualKind === 'cabin' ||
    String(seat.seatType || '').toUpperCase() === 'VIP';

  const priceK = Math.round(seat.finalPrice / 1000);

  return (
    <button
      type="button"
      data-seat-id={seat.id}
      data-seat-label={seat.seatLabel}
      data-seat-status={statusMeta.key}
      data-recommended={isRecommended && isAvailable ? 'true' : undefined}
      disabled={!canInteract}
      aria-pressed={isSelected}
      aria-label={`${locationMeta.seatKindLabel} ${seat.seatLabel}, ${locationMeta.deckLabel}, ${locationMeta.positionLabel}, ${statusMeta.label}${isRecommended && isAvailable ? ', gợi ý phù hợp' : ''}, ${seat.finalPrice.toLocaleString('vi-VN')} đồng`}
      onClick={() => {
        if (canInteract) {
          onSelect(seat.id);
        }
      }}
      onMouseEnter={() => onInspect(seat)}
      onMouseLeave={() => onInspect(null)}
      onFocus={() => onInspect(seat)}
      onBlur={() => onInspect(null)}
      className={cn(
        'sm3d-seat',
        `sm3d-seat--${visualKind}`,
        isVipTier && 'is-vip-tier',
        isRecommended && isAvailable && !isSelected && 'is-recommended',
        statusMeta.key === 'selected' && 'is-selected',
        statusMeta.key === 'booked' && 'is-booked',
        statusMeta.key === 'held' && 'is-held',
        statusMeta.key === 'blocked' && 'is-blocked'
      )}
    >
      {isRecommended && isAvailable && !isSelected ? (
        <span className="sm3d-seat-rec-star" aria-hidden="true">
          ★
        </span>
      ) : null}
      {isSleeperPod ? (
        <>
          <span className="sm3d-berth-pillow" aria-hidden="true" />
          <span className="sm3d-berth-blanket" aria-hidden="true" />
          <span className="sm3d-cabin-wall sm3d-cabin-wall--left" aria-hidden="true" />
          <span className="sm3d-cabin-wall sm3d-cabin-wall--right" aria-hidden="true" />
          <span className="sm3d-cabin-led" aria-hidden="true" />
        </>
      ) : (
        <>
          <span className="sm3d-seat-backrest" aria-hidden="true">
            <span className="sm3d-seat-headrest" />
          </span>
          <span className="sm3d-seat-armrest sm3d-seat-armrest--left" aria-hidden="true" />
          <span className="sm3d-seat-armrest sm3d-seat-armrest--right" aria-hidden="true" />
        </>
      )}

      <span className="sm3d-seat-code">{seat.seatLabel}</span>
      {!compact ? <span className="sm3d-seat-price">{priceK}k</span> : null}
      {statusMeta.key === 'held' ? (
        <span className="sm3d-seat-tag">Giữ</span>
      ) : visualKind === 'cabin' && !compact ? (
        <span className="sm3d-seat-tag">Cabin</span>
      ) : isVipTier && !isSleeperPod && visualKind === 'vip' && !compact ? (
        <span className="sm3d-seat-tag">VIP</span>
      ) : null}
    </button>
  );
}

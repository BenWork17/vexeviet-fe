'use client';

import React from 'react';
import type { BusTemplate, SeatDetail } from '@vexeviet/types';
import { cn } from '@/lib/utils';
import { Seat3DNode } from './Seat3DNode';
import { resolveSeatVisualKind } from './types';

interface BusDeck3DProps {
  busTemplate: BusTemplate;
  floorNumber: number;
  totalFloors: number;
  rows: number;
  columns: string[];
  seats: SeatDetail[];
  selectedSeats: string[];
  recommendedSeatIds?: string[];
  compact?: boolean;
  onSeatSelect: (seatId: string) => void;
  onInspectSeat: (seat: SeatDetail | null) => void;
}

function SteeringWheelIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.2" />
      <path d="M12 14.2V21" />
      <path d="M3.5 10.5L9.9 11.6" />
      <path d="M20.5 10.5L14.1 11.6" />
    </svg>
  );
}

export function BusDeck3D({
  busTemplate,
  floorNumber,
  totalFloors,
  rows,
  columns,
  seats,
  selectedSeats,
  recommendedSeatIds = [],
  compact = false,
  onSeatSelect,
  onInspectSeat,
}: BusDeck3DProps) {
  const isUpper = floorNumber === 2;
  const isTwoDeck = totalFloors >= 2;
  const sampleSeat = seats[0];
  const baseVisualKind = resolveSeatVisualKind(busTemplate, sampleSeat);
  const isSleeper = baseVisualKind === 'sleeper' || baseVisualKind === 'cabin';
  const isWideRow = baseVisualKind === 'cabin' || baseVisualKind === 'limo';

  const seatLookup = React.useMemo(() => {
    const map = new Map<string, SeatDetail>();
    seats.forEach((seat) => {
      map.set(`${seat.row}-${seat.column}`, seat);
    });
    return map;
  }, [seats]);

  const availableCount = seats.filter((s) => s.status === 'AVAILABLE' && s.isSelectable).length;
  const deckTitle = isTwoDeck
    ? isUpper
      ? `Tầng 2 · Tầng trên (${availableCount} trống)`
      : `Tầng 1 · Tầng dưới (${availableCount} trống)`
    : `${busTemplate.name} (${availableCount} trống)`;

  const emptySlotClass = cn(
    'sm3d-empty-slot',
    baseVisualKind === 'sleeper' && 'sm3d-empty-slot--sleeper',
    baseVisualKind === 'cabin' && 'sm3d-empty-slot--cabin',
    baseVisualKind === 'limo' && 'sm3d-empty-slot--limo'
  );

  return (
    <div
      className={cn('sm3d-deck-shell', isUpper && 'sm3d-deck-shell--upper')}
      data-deck={floorNumber}
    >
      {/* Floating deck header badge */}
      <div className={cn('sm3d-deck-tag', isUpper && 'sm3d-deck-tag--upper')}>
        <span>{deckTitle}</span>
      </div>

      {/* Extruded panoramic side windows & ambient warm LED rails */}
      <span className="sm3d-side-wall sm3d-side-wall--left" aria-hidden="true" />
      <span className="sm3d-side-wall sm3d-side-wall--right" aria-hidden="true" />
      <span className="sm3d-led-rail sm3d-led-rail--left" aria-hidden="true" />
      <span className="sm3d-led-rail sm3d-led-rail--right" aria-hidden="true" />

      {/* Front Windshield + Driver Cockpit (Floor 1) OR Upper Deck Front Header */}
      {!isUpper ? (
        <div className="sm3d-front-cab">
          <span className="sm3d-windshield" aria-hidden="true" />
          <span className="sm3d-headlight sm3d-headlight--left" aria-hidden="true" />
          <span className="sm3d-headlight sm3d-headlight--right" aria-hidden="true" />
          <span className="sm3d-driver-seat">
            <SteeringWheelIcon />
            <span>Tài xế · Đầu xe</span>
          </span>
          <span className="sm3d-door-badge">Cửa lên</span>
        </div>
      ) : (
        <div className="sm3d-upper-front">
          <span>Đầu tầng trên</span>
          <span>Cầu thang lên</span>
        </div>
      )}

      {/* Window / Aisle orientation guide */}
      <div className="sm3d-deck-columns-guide" aria-hidden="true">
        <span>Cửa sổ trái</span>
        <span>Lối đi</span>
        <span>Cửa sổ phải</span>
      </div>

      {/* Volumetric Seat / Berth Grid */}
      <div className={cn('sm3d-rows', isSleeper && 'sm3d-rows--sleeper')}>
        {Array.from({ length: rows }, (_, rowIndex) => {
          const rowNum = rowIndex + 1;
          return (
            <div
              key={`deck-${floorNumber}-row-${rowNum}`}
              className={cn('sm3d-row', isWideRow && 'sm3d-row--wide')}
            >
              <span className="sm3d-row-num" aria-hidden="true">
                {rowNum}
              </span>

              {columns.map((col, colIndex) => {
                if (col === '_') {
                  return (
                    <div
                      key={`deck-${floorNumber}-row-${rowNum}-aisle-${colIndex}`}
                      className={cn('sm3d-aisle', isWideRow && 'sm3d-aisle--wide')}
                      aria-hidden="true"
                    />
                  );
                }

                const seat = seatLookup.get(`${rowNum}-${col}`);
                if (!seat) {
                  return (
                    <div
                      key={`deck-${floorNumber}-row-${rowNum}-empty-${col}`}
                      className={emptySlotClass}
                      aria-hidden="true"
                    />
                  );
                }

                const isSelected = selectedSeats.includes(seat.id);
                const isRecommended = recommendedSeatIds.includes(seat.id);
                const visualKind = resolveSeatVisualKind(busTemplate, seat);

                return (
                  <Seat3DNode
                    key={seat.id}
                    seat={seat}
                    visualKind={visualKind}
                    isSelected={isSelected}
                    isRecommended={isRecommended}
                    columns={columns}
                    maxRow={rows}
                    floors={totalFloors}
                    compact={compact}
                    onSelect={onSeatSelect}
                    onInspect={onInspectSeat}
                  />
                );
              })}

              <span className="sm3d-row-num" aria-hidden="true">
                {rowNum}
              </span>
            </div>
          );
        })}
      </div>

      {/* Rear wall with taillights */}
      <div className="sm3d-rear-wall" aria-hidden="true">
        <span>Cuối xe</span>
        {!isUpper ? (
          <>
            <span className="sm3d-taillight sm3d-taillight--left" />
            <span className="sm3d-taillight sm3d-taillight--right" />
          </>
        ) : null}
      </div>
    </div>
  );
}

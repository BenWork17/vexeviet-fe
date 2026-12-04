'use client';

import React, { useMemo, useState } from 'react';
import { Seat, SeatStatus, SeatType } from './Seat';
import { BusFrame } from './layouts/SeatButton';
import {
  SeatMap3D,
  SeatMapViewToggle,
  convertLegacySeatsTo3D,
  type SeatMapViewMode,
} from './SeatMap3D';

export interface SeatData {
  id: string;
  status: SeatStatus;
  type: SeatType;
}

interface SeatMapProps {
  busType: 'Standard' | 'Limousine';
  seats: SeatData[];
  selectedSeats: string[];
  recommendedSeatIds?: string[];
  onSeatSelect: (id: string) => void;
  maxSeats?: number;
  basePrice?: number;
  viewMode?: SeatMapViewMode;
  onViewModeChange?: (mode: SeatMapViewMode) => void;
  showViewToggle?: boolean;
}

export function SeatMap({
  busType,
  seats,
  selectedSeats,
  recommendedSeatIds = [],
  onSeatSelect,
  basePrice = 250000,
  viewMode,
  onViewModeChange,
  showViewToggle = false,
}: SeatMapProps) {
  const [internalMode, setInternalMode] = useState<SeatMapViewMode>('2d');
  const activeMode = viewMode ?? internalMode;
  const handleModeChange = onViewModeChange ?? setInternalMode;

  const isLimousine = busType === 'Limousine';

  // Group seats by rows for 2D grid
  const seatRows = useMemo(() => {
    const rows: { [key: string]: SeatData[] } = {};
    seats.forEach((seat) => {
      const rowLabel = seat.id.charAt(0);
      if (!rows[rowLabel]) rows[rowLabel] = [];
      rows[rowLabel].push(seat);
    });
    return Object.entries(rows).sort(([a], [b]) => a.localeCompare(b));
  }, [seats]);

  const mapped3D = useMemo(
    () => convertLegacySeatsTo3D(busType, seats, basePrice),
    [busType, seats, basePrice]
  );

  return (
    <div className={activeMode === '3d' ? 'w-full' : 'booking-bus'}>
      {showViewToggle ? (
        <SeatMapViewToggle mode={activeMode} onChange={handleModeChange} />
      ) : null}

      {activeMode === '3d' ? (
        <SeatMap3D
          busTemplate={mapped3D.busTemplate}
          seats={mapped3D.seats}
          selectedSeats={selectedSeats}
          recommendedSeatIds={recommendedSeatIds}
          onSeatSelect={onSeatSelect}
          onSwitchTo2D={() => handleModeChange('2d')}
        />
      ) : (
        <BusFrame>
          <div className="booking-bus-rows">
            {seatRows.map(([label, rowSeats]) => (
              <div key={label} className="booking-bus-row">
                <div className="booking-seat-pair">
                  {rowSeats.slice(0, isLimousine ? 1 : 2).map((seat) => (
                    <Seat
                      key={seat.id}
                      id={seat.id}
                      status={selectedSeats.includes(seat.id) ? 'selected' : seat.status}
                      type={seat.type}
                      isRecommended={recommendedSeatIds.includes(seat.id)}
                      onClick={onSeatSelect}
                    />
                  ))}
                </div>

                <div className="booking-bus-aisle" aria-hidden="true" />

                <div className="booking-seat-pair">
                  {rowSeats.slice(isLimousine ? 1 : 2).map((seat) => (
                    <Seat
                      key={seat.id}
                      id={seat.id}
                      status={selectedSeats.includes(seat.id) ? 'selected' : seat.status}
                      type={seat.type}
                      isRecommended={recommendedSeatIds.includes(seat.id)}
                      onClick={onSeatSelect}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </BusFrame>
      )}
    </div>
  );
}

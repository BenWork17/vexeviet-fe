'use client';

import { cn } from '@/lib/utils';

export type SeatStatus = 'available' | 'occupied' | 'selected';
export type SeatType = 'standard' | 'vip';

interface SeatProps {
  id: string;
  status: SeatStatus;
  type: SeatType;
  isRecommended?: boolean;
  onClick?: (id: string) => void;
}

const stateLabels: Record<SeatStatus, string> = {
  available: 'còn trống',
  occupied: 'đã đặt',
  selected: 'đang chọn',
};

export function Seat({ id, status, type, isRecommended = false, onClick }: SeatProps) {
  const isOccupied = status === 'occupied';
  const isSelected = status === 'selected';
  const isAvailable = status === 'available';
  const showRecommended = isRecommended && isAvailable && !isSelected;

  const handleActivate = () => {
    if (isAvailable || isSelected) onClick?.(id);
  };

  return (
    <button
      type="button"
      data-recommended={showRecommended ? 'true' : undefined}
      className={cn(
        'booking-seat',
        type === 'vip' && 'booking-seat--vip',
        showRecommended && 'is-recommended',
        isSelected && 'is-selected',
        isOccupied && 'is-booked'
      )}
      onClick={handleActivate}
      disabled={isOccupied}
      aria-pressed={isSelected}
      aria-label={`Ghế ${id}, ${stateLabels[status]}${type === 'vip' ? ', VIP' : ''}${showRecommended ? ', gợi ý phù hợp' : ''}`}
    >
      {showRecommended ? (
        <span className="booking-seat-rec-star" aria-hidden="true">
          ★
        </span>
      ) : null}
      <span className="booking-seat-label">{id}</span>
      {type === 'vip' ? <span className="booking-seat-note">VIP</span> : null}
    </button>
  );
}

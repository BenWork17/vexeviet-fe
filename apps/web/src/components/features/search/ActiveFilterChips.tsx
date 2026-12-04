'use client';

import * as React from 'react';
import { Star, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/lib/hooks/redux';
import {
  resetFilters,
  setFilters,
  type DepartureTimeSlotId,
} from '@/store/slices/searchSlice';
import {
  AMENITY_LABELS,
  BUS_TYPE_LABELS,
  DEPARTURE_TIME_SLOTS,
} from './searchUtils';

export interface ActiveFilterChipsProps {
  priceRange?: { min: number; max: number };
}

function formatCompactPrice(price: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(price)}đ`;
}

export function ActiveFilterChips({
  priceRange = { min: 0, max: 2000000 },
}: ActiveFilterChipsProps) {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((state) => state.search.filters);

  const chips: Array<{ key: string; label: string; onRemove: () => void; icon?: React.ReactNode }> =
    [];

  const hasPriceFilter =
    (filters.minPrice !== undefined && filters.minPrice > priceRange.min) ||
    (filters.maxPrice !== undefined && filters.maxPrice < priceRange.max);

  if (hasPriceFilter) {
    const minVal = filters.minPrice ?? priceRange.min;
    const maxVal = filters.maxPrice ?? priceRange.max;
    chips.push({
      key: 'price',
      label: `Giá: ${formatCompactPrice(minVal)} – ${formatCompactPrice(maxVal)}`,
      onRemove: () => dispatch(setFilters({ minPrice: undefined, maxPrice: undefined })),
    });
  }

  for (const slotId of filters.departureTimeSlots ?? []) {
    const slot = DEPARTURE_TIME_SLOTS.find((item) => item.id === slotId);
    chips.push({
      key: `slot-${slotId}`,
      label: slot ? `${slot.label} (${slot.rangeLabel})` : slotId,
      onRemove: () => {
        const remaining = (filters.departureTimeSlots ?? []).filter(
          (id: DepartureTimeSlotId) => id !== slotId
        );
        dispatch(
          setFilters({
            departureTimeSlots: remaining.length > 0 ? remaining : undefined,
          })
        );
      },
    });
  }

  if (!filters.departureTimeSlots?.length && filters.departureTimeRange) {
    chips.push({
      key: 'time-range',
      label: `Giờ chạy: ${filters.departureTimeRange.start} - ${filters.departureTimeRange.end}`,
      onRemove: () => dispatch(setFilters({ departureTimeRange: undefined })),
    });
  }

  for (const busType of filters.busTypes ?? []) {
    chips.push({
      key: `bus-${busType}`,
      label: `Loại xe: ${BUS_TYPE_LABELS[busType] ?? busType}`,
      onRemove: () => {
        const remaining = (filters.busTypes ?? []).filter((t) => t !== busType);
        dispatch(setFilters({ busTypes: remaining.length > 0 ? remaining : undefined }));
      },
    });
  }

  for (const operatorName of filters.operators ?? []) {
    chips.push({
      key: `op-${operatorName}`,
      label: `Nhà xe: ${operatorName}`,
      onRemove: () => {
        const remaining = (filters.operators ?? []).filter((o) => o !== operatorName);
        dispatch(setFilters({ operators: remaining.length > 0 ? remaining : undefined }));
      },
    });
  }

  if (filters.minRating && filters.minRating > 0) {
    chips.push({
      key: 'rating',
      label: `Từ ${filters.minRating.toFixed(1)}★ trở lên`,
      icon: <Star size={12} className="fill-amber-500 text-amber-500" aria-hidden="true" />,
      onRemove: () => dispatch(setFilters({ minRating: undefined })),
    });
  }

  for (const amenity of filters.amenities ?? []) {
    chips.push({
      key: `amenity-${amenity}`,
      label: AMENITY_LABELS[amenity] ?? amenity,
      onRemove: () => {
        const remaining = (filters.amenities ?? []).filter((a) => a !== amenity);
        dispatch(setFilters({ amenities: remaining.length > 0 ? remaining : undefined }));
      },
    });
  }

  if (chips.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Bộ lọc đang áp dụng"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-card/80 px-3.5 py-2.5"
    >
      <span className="text-xs font-bold text-muted-foreground">Đang lọc ({chips.length}):</span>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          aria-label={`Bỏ lọc ${chip.label}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
        >
          {chip.icon}
          <span>{chip.label}</span>
          <X size={12} aria-hidden="true" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => dispatch(resetFilters())}
        className="ml-auto text-xs font-bold text-primary transition-colors hover:text-primary-deep hover:underline"
      >
        Xóa tất cả
      </button>
    </div>
  );
}

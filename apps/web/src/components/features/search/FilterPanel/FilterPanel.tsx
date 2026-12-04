'use client';

import * as React from 'react';
import { Slider } from '@vexeviet/ui';
import { Star } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/lib/hooks/redux';
import {
  setFilters,
  resetFilters,
  type DepartureTimeSlotId,
} from '@/store/slices/searchSlice';
import { cn } from '@/lib/utils';
import { CardWatermark } from '@/components/brand';
import {
  AMENITY_LABELS,
  BUS_TYPE_LABELS,
  countActiveSearchFilters,
  DEPARTURE_TIME_SLOTS,
} from '../searchUtils';

export interface OperatorFilterOption {
  name: string;
  count: number;
}

export interface FilterPanelProps {
  priceRange?: { min: number; max: number };
  availableBusTypes?: string[];
  availableAmenities?: string[];
  availableOperators?: OperatorFilterOption[];
  className?: string;
}

const DEFAULT_BUS_TYPES = ['STANDARD', 'VIP', 'LIMOUSINE', 'SLEEPER'];
const DEFAULT_AMENITIES = ['wifi', 'ac', 'toilet', 'water', 'blanket', 'massage-seat'];

function formatPrice(price: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    minimumFractionDigits: 0,
  }).format(price);
}

export function FilterPanel({
  priceRange = { min: 0, max: 2000000 },
  availableBusTypes = DEFAULT_BUS_TYPES,
  availableAmenities = DEFAULT_AMENITIES,
  availableOperators = [],
  className = '',
}: FilterPanelProps) {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((state) => state.search.filters);

  const [localPriceRange, setLocalPriceRange] = React.useState<[number, number]>([
    filters.minPrice ?? priceRange.min,
    filters.maxPrice ?? priceRange.max,
  ]);
  const debounceTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    setLocalPriceRange([
      filters.minPrice ?? priceRange.min,
      filters.maxPrice ?? priceRange.max,
    ]);
  }, [filters.minPrice, filters.maxPrice, priceRange.min, priceRange.max]);

  React.useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, []);

  const commitPrice = React.useCallback(
    (value: number[]) => {
      if (value.length < 2) return;
      const nextMin = value[0]! <= priceRange.min ? undefined : value[0];
      const nextMax = value[1]! >= priceRange.max ? undefined : value[1];
      dispatch(setFilters({ minPrice: nextMin, maxPrice: nextMax }));
    },
    [dispatch, priceRange.min, priceRange.max]
  );

  const handlePriceChange = React.useCallback((value: number[]) => {
    if (value.length >= 2) {
      setLocalPriceRange([value[0]!, value[1]!]);
    }
  }, []);

  const debouncedPriceUpdate = React.useCallback(
    (value: number[]) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        commitPrice(value);
      }, 300);
    },
    [commitPrice]
  );

  const handlePriceCommit = React.useCallback(
    (value: number[]) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      commitPrice(value);
    },
    [commitPrice]
  );

  const handleTimeSlotToggle = React.useCallback(
    (slotId: DepartureTimeSlotId, checked: boolean) => {
      const current = filters.departureTimeSlots || [];
      const next = checked
        ? Array.from(new Set([...current, slotId]))
        : current.filter((id) => id !== slotId);

      dispatch(
        setFilters({
          departureTimeSlots: next.length > 0 ? next : undefined,
          departureTimeRange: undefined,
        })
      );
    },
    [dispatch, filters.departureTimeSlots]
  );

  const handleBusTypeToggle = React.useCallback(
    (busType: string, checked: boolean) => {
      const currentTypes = filters.busTypes || [];
      const newTypes = checked
        ? [...currentTypes, busType]
        : currentTypes.filter((t) => t !== busType);

      dispatch(
        setFilters({
          busTypes: newTypes.length > 0 ? newTypes : undefined,
        })
      );
    },
    [dispatch, filters.busTypes]
  );

  const handleOperatorToggle = React.useCallback(
    (operatorName: string, checked: boolean) => {
      const current = filters.operators || [];
      const next = checked
        ? [...current, operatorName]
        : current.filter((name) => name !== operatorName);

      dispatch(
        setFilters({
          operators: next.length > 0 ? next : undefined,
        })
      );
    },
    [dispatch, filters.operators]
  );

  const handleRatingToggle = React.useCallback(
    (minRating: number) => {
      const isCurrentlySelected = filters.minRating === minRating;
      dispatch(
        setFilters({
          minRating: isCurrentlySelected ? undefined : minRating,
        })
      );
    },
    [dispatch, filters.minRating]
  );

  const handleAmenityToggle = React.useCallback(
    (amenity: string, checked: boolean) => {
      const currentAmenities = filters.amenities || [];
      const newAmenities = checked
        ? [...currentAmenities, amenity]
        : currentAmenities.filter((a) => a !== amenity);

      dispatch(
        setFilters({
          amenities: newAmenities.length > 0 ? newAmenities : undefined,
        })
      );
    },
    [dispatch, filters.amenities]
  );

  const handleClearFilters = React.useCallback(() => {
    setLocalPriceRange([priceRange.min, priceRange.max]);
    dispatch(resetFilters());
  }, [dispatch, priceRange.min, priceRange.max]);

  const activeCount = countActiveSearchFilters(filters, priceRange);

  return (
    <div
      className={cn(
        'group relative overflow-hidden filter-panel bg-card! border! border-border! rounded-2xl! p-5! shadow-xs',
        className
      )}
    >
      <CardWatermark variant="heritage-lattice" position="top-right" />

      <div className="relative z-10 space-y-4">
        <div className="filter-panel-header border-b! border-border! pb-3.5! mb-0!">
          <h3>
            Bộ lọc
            {activeCount > 0 && (
              <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                {activeCount}
              </span>
            )}
          </h3>
          {activeCount > 0 && (
            <button type="button" onClick={handleClearFilters} className="filter-panel-clear">
              Xóa tất cả
            </button>
          )}
        </div>

        {/* Price range */}
        <fieldset className="filter-group border-b! border-border/70! pb-4!">
          <legend>Khoảng giá</legend>
          <Slider
            min={priceRange.min}
            max={priceRange.max}
            step={50000}
            value={localPriceRange}
            onValueChange={(value: number[]) => {
              handlePriceChange(value);
              debouncedPriceUpdate(value);
            }}
            onValueCommit={handlePriceCommit}
            className="w-full"
            aria-label="Bộ lọc khoảng giá"
          />
          <div className="filter-price-values gap-2!">
            <span className="rounded-lg border border-input bg-field px-2.5 py-1.5 text-xs font-semibold tabular-nums text-foreground">
              {formatPrice(localPriceRange[0])}
            </span>
            <span className="filter-price-separator" aria-hidden="true">
              đến
            </span>
            <span className="rounded-lg border border-input bg-field px-2.5 py-1.5 text-xs font-semibold tabular-nums text-foreground">
              {formatPrice(localPriceRange[1])}
            </span>
          </div>
        </fieldset>

        {/* Multi-select Departure Time Slots */}
        <fieldset className="filter-group border-b! border-border/70! pb-4!">
          <legend>Giờ khởi hành (chọn nhiều)</legend>
          <div className="filter-toggles filter-toggles-two grid! grid-cols-2! gap-2!">
            {DEPARTURE_TIME_SLOTS.map((slot) => {
              const isChecked = filters.departureTimeSlots?.includes(slot.id) ?? false;
              return (
                <button
                  key={slot.id}
                  type="button"
                  aria-pressed={isChecked}
                  onClick={() => handleTimeSlotToggle(slot.id, !isChecked)}
                  className={cn(
                    'filter-toggle filter-toggle-slot rounded-lg! border! px-2.5! py-2! text-left! transition-colors',
                    isChecked
                      ? 'is-active border-primary! bg-accent! text-accent-foreground! ring-1 ring-primary/20'
                      : 'border-input! bg-card! text-foreground! hover:border-primary/50! hover:bg-accent/50!'
                  )}
                >
                  <span className="filter-toggle-label block text-xs font-bold leading-tight">
                    {slot.label}
                  </span>
                  <span className="filter-toggle-meta mt-0.5 block whitespace-nowrap text-[11px] font-medium tabular-nums text-muted-foreground">
                    {slot.rangeLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Rating 4★+ */}
        <fieldset className="filter-group border-b! border-border/70! pb-4!">
          <legend>Đánh giá nhà xe</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {[
              { value: 4, label: 'Từ 4.0★ trở lên' },
              { value: 4.5, label: 'Từ 4.5★ trở lên' },
            ].map((option) => {
              const isChecked = filters.minRating === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isChecked}
                  onClick={() => handleRatingToggle(option.value)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors',
                    isChecked
                      ? 'border-primary bg-accent text-accent-foreground ring-1 ring-primary/20'
                      : 'border-input bg-card text-foreground hover:border-primary/50 hover:bg-accent/50'
                  )}
                >
                  <Star
                    size={13}
                    className={cn(
                      isChecked ? 'fill-amber-500 text-amber-500' : 'text-amber-500'
                    )}
                    aria-hidden="true"
                  />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Operators Filter (dynamic from results) */}
        {availableOperators.length > 0 && (
          <fieldset className="filter-group border-b! border-border/70! pb-4!">
            <legend>Nhà xe ({availableOperators.length})</legend>
            <div className="mt-2.5 flex max-h-44 flex-col gap-1.5 overflow-y-auto pr-1">
              {availableOperators.map((op) => {
                const isChecked = filters.operators?.includes(op.name) ?? false;
                return (
                  <label
                    key={op.name}
                    className={cn(
                      'flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors',
                      isChecked
                        ? 'border-primary bg-accent text-accent-foreground'
                        : 'border-input bg-card text-foreground hover:border-primary/50 hover:bg-accent/40'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => handleOperatorToggle(op.name, e.target.checked)}
                        className="h-3.5 w-3.5 rounded accent-primary"
                      />
                      <span className="truncate">{op.name}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-muted-foreground">
                      {op.count}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {/* Bus Types */}
        <fieldset className="filter-group border-b! border-border/70! pb-4!">
          <legend>Loại xe</legend>
          <div className="filter-toggles">
            {availableBusTypes.map((busType) => {
              const isChecked = filters.busTypes?.includes(busType) ?? false;
              return (
                <button
                  key={busType}
                  type="button"
                  aria-pressed={isChecked}
                  onClick={() => handleBusTypeToggle(busType, !isChecked)}
                  className={cn(
                    'filter-toggle rounded-lg! border! transition-colors',
                    isChecked
                      ? 'is-active border-primary! bg-accent! text-accent-foreground! ring-1 ring-primary/20'
                      : 'border-input! bg-card! text-foreground! hover:border-primary/50! hover:bg-accent/50!'
                  )}
                >
                  {BUS_TYPE_LABELS[busType] ?? busType}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Amenities */}
        <fieldset className="filter-group pb-0!">
          <legend>Tiện ích</legend>
          <div className="filter-toggles">
            {availableAmenities.map((amenity) => {
              const isChecked = filters.amenities?.includes(amenity) ?? false;
              return (
                <button
                  key={amenity}
                  type="button"
                  aria-pressed={isChecked}
                  onClick={() => handleAmenityToggle(amenity, !isChecked)}
                  className={cn(
                    'filter-toggle rounded-lg! border! transition-colors',
                    isChecked
                      ? 'is-active border-primary! bg-accent! text-accent-foreground! ring-1 ring-primary/20'
                      : 'border-input! bg-card! text-foreground! hover:border-primary/50! hover:bg-accent/50!'
                  )}
                >
                  {AMENITY_LABELS[amenity] ?? amenity.replace('-', ' ')}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>
    </div>
  );
}

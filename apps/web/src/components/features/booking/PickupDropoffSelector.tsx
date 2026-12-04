'use client';

import React from 'react';
import { Bus, Clock, ExternalLink, MapPin } from 'lucide-react';
import type { BookingStopPoint } from '@/store/slices/bookingSlice';
import { cn } from '@/lib/utils';
import { buildGoogleMapsUrl, hasFreeShuttle } from './passenger-utils';

interface PickupDropoffSelectorProps {
  pickupPoints: BookingStopPoint[];
  dropoffPoints: BookingStopPoint[];
  selectedPickupId?: string;
  selectedDropoffId?: string;
  onSelectPickup: (id: string) => void;
  onSelectDropoff: (id: string) => void;
  disabled?: boolean;
  isLoading?: boolean;
}

function StopPointColumn({
  title,
  groupName,
  points,
  selectedId,
  onSelect,
  disabled,
  emptyLabel,
}: {
  title: string;
  groupName: string;
  points: BookingStopPoint[];
  selectedId?: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
  emptyLabel: string;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        <span className="text-xs font-medium text-muted-foreground">
          {points.length} điểm
        </span>
      </div>

      {points.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-background px-4 py-5 text-center text-xs text-muted-foreground">
          {emptyLabel}
        </div>
      ) : (
        <div className="space-y-2" role="radiogroup" aria-label={title}>
          {points.map((point) => {
            const isSelected = selectedId === point.id;
            const freeShuttle = hasFreeShuttle(point);
            const mapsUrl = buildGoogleMapsUrl(point.location, point.address);

            return (
              <div
                key={point.id}
                className={cn(
                  'rounded-xl border p-3.5 transition-colors duration-150',
                  isSelected
                    ? 'border-primary bg-accent shadow-hn-sm'
                    : 'border-border bg-card hover:border-primary/60',
                  disabled && 'opacity-60'
                )}
              >
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="radio"
                    name={groupName}
                    value={point.id}
                    checked={isSelected}
                    onChange={() => onSelect(point.id)}
                    disabled={disabled}
                    className="mt-1 h-4 w-4 shrink-0 accent-primary"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {point.time ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-primary/12 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {point.time}
                        </span>
                      ) : null}
                      <span className="text-sm font-bold text-foreground">
                        {point.location}
                      </span>
                    </div>

                    {point.address ? (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {point.address}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {freeShuttle ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-bold text-success-ink">
                          <Bus className="h-3 w-3" aria-hidden="true" />
                          Trung chuyển miễn phí
                        </span>
                      ) : null}
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        Xem Google Maps
                        <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </label>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PickupDropoffSelector({
  pickupPoints,
  dropoffPoints,
  selectedPickupId,
  selectedDropoffId,
  onSelectPickup,
  onSelectDropoff,
  disabled = false,
  isLoading = false,
}: PickupDropoffSelectorProps) {
  if (isLoading) {
    return (
      <section className="booking-panel booking-panel--paper mb-6" aria-label="Điểm đón và điểm trả">
        <h2 className="booking-section-title mb-3 flex items-center gap-2">
          <MapPin size={18} aria-hidden="true" />
          Điểm đón &amp; Điểm trả
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-28 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
          <div className="h-28 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
        </div>
      </section>
    );
  }

  return (
    <section
      className="booking-panel booking-panel--paper mb-6"
      aria-labelledby="pickup-dropoff-section-title"
    >
      <div className="mb-4">
        <h2 id="pickup-dropoff-section-title" className="booking-section-title flex items-center gap-2">
          <MapPin size={18} className="text-primary" aria-hidden="true" />
          Chọn điểm đón &amp; điểm trả
        </h2>
        <p className="booking-section-hint">
          Chọn điểm thuận tiện nhất để nhà xe đón đúng giờ. Bạn có thể xem vị trí trên Google Maps trước khi xác nhận.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <StopPointColumn
          title="Điểm đón khách"
          groupName="booking-pickup-point"
          points={pickupPoints}
          selectedId={selectedPickupId}
          onSelect={onSelectPickup}
          disabled={disabled}
          emptyLabel="Nhà xe đón tại bến xuất phát mặc định của chuyến."
        />
        <StopPointColumn
          title="Điểm trả khách"
          groupName="booking-dropoff-point"
          points={dropoffPoints}
          selectedId={selectedDropoffId}
          onSelect={onSelectDropoff}
          disabled={disabled}
          emptyLabel="Nhà xe trả tại bến đến mặc định của chuyến."
        />
      </div>
    </section>
  );
}

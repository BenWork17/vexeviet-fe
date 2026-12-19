'use client';

import { Check, Plus, X } from 'lucide-react';
import type { ExploreDestination } from '@/lib/data/explore-destinations';

export interface CameraHotspotCardProps {
  destination: ExploreDestination;
  activeHotspotId: string | null;
  selectedHighlightIds: string[];
  onToggleHighlight?: (highlightId: string, destinationId?: string) => void;
  onDismiss: () => void;
}

export function CameraHotspotCard({
  destination,
  activeHotspotId,
  selectedHighlightIds,
  onToggleHighlight,
  onDismiss,
}: CameraHotspotCardProps) {
  if (!activeHotspotId) return null;

  const spot =
    destination.highlights.find((h) => h.id === activeHotspotId) ??
    destination.highlights[0];
  if (!spot) return null;

  const isChecked = selectedHighlightIds.includes(spot.id);

  return (
    <div className="absolute right-3 bottom-20 z-30 w-[min(16.5rem,calc(100%-1.5rem))] rounded-2xl border border-white/15 bg-slate-950/80 p-3 text-xs text-white shadow-2xl backdrop-blur-md sm:right-4 sm:bottom-20 sm:w-68">
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">{spot.title}</p>
            <p className="text-[11px] text-white/65">
              {spot.estimatedCost} • {spot.goldenHour}
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Đóng thẻ thông tin điểm nổi bật"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <p className="line-clamp-2 text-[11px] leading-relaxed text-white/80">
          {spot.description}
        </p>

        {onToggleHighlight && (
          <button
            type="button"
            onClick={() => onToggleHighlight(spot.id, destination.id)}
            aria-pressed={isChecked}
            className={`mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              isChecked
                ? 'bg-[#f97316] text-white'
                : 'border border-white/20 bg-white/10 text-white hover:bg-[#f97316] hover:border-[#f97316]'
            }`}
          >
            {isChecked ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đã lưu vào lịch trình</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Thêm vào lịch trình</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

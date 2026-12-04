'use client';

import { CheckSquare, Square, X } from 'lucide-react';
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
    <div className="absolute right-3 bottom-16 z-30 w-[min(17.5rem,calc(100%-1.5rem))] rounded-xl border border-primary/50 bg-card/95 p-3 text-xs text-foreground shadow-xl backdrop-blur-md sm:right-4 sm:bottom-4 sm:w-72">
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-extrabold uppercase text-primary">
              ĐIỂM VUI CHƠI TRONG TẦM NHÌN
            </span>
            <span className="rounded bg-accent px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary">
              {spot.estimatedCost}
            </span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Đóng thẻ thông tin điểm vui chơi"
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <p className="font-bold text-foreground">{spot.title}</p>
        <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
          {spot.description}
        </p>
        <p className="font-mono text-[10px] text-muted-foreground">
          {spot.duration} • Giờ vàng: <strong className="text-foreground">{spot.goldenHour}</strong>
        </p>

        {onToggleHighlight && (
          <button
            type="button"
            onClick={() => onToggleHighlight(spot.id, destination.id)}
            aria-pressed={isChecked}
            className={`mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
              isChecked
                ? 'bg-primary text-primary-foreground'
                : 'border border-primary/40 bg-accent text-accent-foreground hover:bg-primary hover:text-primary-foreground'
            }`}
          >
            {isChecked ? (
              <>
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đã ghim vào lịch trình</span>
              </>
            ) : (
              <>
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tích chọn điểm vui chơi</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

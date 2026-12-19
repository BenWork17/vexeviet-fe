'use client';

import React, { useState } from 'react';
import { Compass, RotateCcw, Sparkles } from 'lucide-react';
import {
  EXPLORE_DESTINATIONS,
  type ExploreDestination,
  type ScoredExploreDestination,
} from '@/lib/data/explore-destinations';
import { EditorialArticleCard } from './EditorialArticleCard';
import { Destination3DCameraModal } from './Destination3DCameraModal';

export interface EditorialNewspaperGridProps {
  destinations?: Array<ExploreDestination | ScoredExploreDestination>;
  articles?: Array<ExploreDestination | ScoredExploreDestination>;
  selectedDestinationIds?: string[];
  onToggleSelectDestination?: (destinationId: string) => void;
  onReadArticle?: (destination: ExploreDestination) => void;
  onOpen3DCamera?: (destination: ExploreDestination) => void;
  onShareArticle?: (destination: ExploreDestination) => void;
  selectedHighlightIds?: string[];
  onToggleHighlight?: (highlightId: string, destinationId?: string) => void;
  showAiMatchBadge?: boolean;
  onResetFilters?: () => void;
  sectionTitle?: string;
  sectionSubtitle?: string;
}

export type EditorialBentoGridProps = EditorialNewspaperGridProps;

export function EditorialNewspaperGrid({
  destinations,
  articles,
  selectedDestinationIds = [],
  onToggleSelectDestination,
  onReadArticle,
  onOpen3DCamera,
  onShareArticle,
  selectedHighlightIds = [],
  onToggleHighlight,
  showAiMatchBadge = false,
  onResetFilters,
  sectionTitle = 'Điểm đến nổi bật',
}: EditorialNewspaperGridProps) {
  const items = destinations ?? articles ?? EXPLORE_DESTINATIONS;
  const [fallback3DDest, setFallback3DDest] = useState<ExploreDestination | null>(null);

  const handleOpen3D = (dest: ExploreDestination) => {
    if (onOpen3DCamera) {
      onOpen3DCamera(dest);
    } else {
      setFallback3DDest(dest);
    }
  };

  return (
    <section
      aria-labelledby="newspaper-grid-heading"
      className="w-full bg-background pt-4 pb-12 sm:pt-5 sm:pb-16"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Clean Minimal Section Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2
              id="newspaper-grid-heading"
              className="text-xl tracking-tight text-foreground sm:text-2xl"
            >
              {sectionTitle}
            </h2>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
              {items.length}
            </span>
          </div>

          {showAiMatchBadge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Đã sắp xếp theo gợi ý AI</span>
            </span>
          )}
        </div>

        {/* Empty State */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border/80 bg-card px-6 py-16 text-center shadow-hn-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
              <Compass className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg text-foreground">
              Chưa tìm thấy điểm đến phù hợp
            </h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Thử đổi vùng miền, từ khóa hoặc xóa bộ lọc để xem toàn bộ điểm đến.
            </p>
            {onResetFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-2xs transition-colors hover:bg-primary-deep"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Xem tất cả điểm đến</span>
              </button>
            )}
          </div>
        ) : (
          /* Clean Visual-First 1 / 2 / 3 Column Grid */
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <EditorialArticleCard
                key={item.id}
                destination={item}
                isSelected={selectedDestinationIds.includes(item.id)}
                onToggleSelect={onToggleSelectDestination}
                onReadArticle={onReadArticle}
                onOpen3DCamera={handleOpen3D}
                onShareArticle={onShareArticle}
                selectedHighlightIds={selectedHighlightIds}
                onToggleHighlight={onToggleHighlight}
                showAiMatchBadge={showAiMatchBadge}
              />
            ))}
          </div>
        )}
      </div>

      {fallback3DDest && (
        <Destination3DCameraModal
          destination={fallback3DDest}
          isOpen={Boolean(fallback3DDest)}
          onClose={() => setFallback3DDest(null)}
          selectedHighlightIds={selectedHighlightIds}
          onToggleHighlight={onToggleHighlight}
        />
      )}
    </section>
  );
}

export const EditorialBentoGrid = EditorialNewspaperGrid;

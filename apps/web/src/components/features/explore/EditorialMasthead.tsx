'use client';

import React from 'react';
import {
  ArrowUpDown,
  Bookmark,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  EXPLORE_CATEGORIES,
  EXPLORE_REGIONS,
  type ExploreCategory,
  type ExploreRegion,
} from '@/lib/data/explore-destinations';

export type RegionFilterValue = 'Tất cả' | ExploreRegion;
export type CategoryFilterValue = 'Tất cả' | ExploreCategory;
export type ExploreSortValue = 'editorial' | 'price-asc' | 'budget-asc' | 'read-time';

export interface EditorialMastheadProps {
  selectedRegion?: RegionFilterValue;
  onRegionChange?: (region: RegionFilterValue) => void;
  selectedCategory?: CategoryFilterValue;
  onCategoryChange?: (category: CategoryFilterValue) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  sortBy?: ExploreSortValue;
  onSortChange?: (sort: ExploreSortValue) => void;
  onlyClipped?: boolean;
  onToggleOnlyClipped?: () => void;
  totalArticlesCount?: number;
  filteredArticlesCount?: number;
  selectedTripCount?: number;
  onOpenTripDrawer?: () => void;
  onScrollToAiConcierge?: () => void;
  onToggleAiPanel?: () => void;
  isAiPanelOpen?: boolean;
  onResetFilters?: () => void;
  onClearAiFilter?: () => void;
  onTickerClick?: (tickerIndex: number) => void;
  activeAiFilterLabel?: string | null;
}

export function EditorialMasthead({
  selectedRegion = 'Tất cả',
  onRegionChange,
  selectedCategory = 'Tất cả',
  onCategoryChange,
  searchQuery = '',
  onSearchChange,
  sortBy = 'editorial',
  onSortChange,
  onlyClipped = false,
  onToggleOnlyClipped,
  totalArticlesCount = 12,
  selectedTripCount = 0,
  onOpenTripDrawer,
  onScrollToAiConcierge,
  onToggleAiPanel,
  isAiPanelOpen = false,
  onResetFilters,
  onClearAiFilter,
  activeAiFilterLabel,
}: EditorialMastheadProps) {
  const hasActiveFilters =
    selectedRegion !== 'Tất cả' ||
    selectedCategory !== 'Tất cả' ||
    searchQuery.trim().length > 0 ||
    onlyClipped ||
    sortBy !== 'editorial' ||
    Boolean(activeAiFilterLabel);

  const regions: RegionFilterValue[] = ['Tất cả', ...EXPLORE_REGIONS];
  const categories: CategoryFilterValue[] = ['Tất cả', ...EXPLORE_CATEGORIES];

  const handleAiTrigger = () => {
    if (onToggleAiPanel) {
      onToggleAiPanel();
    } else {
      onScrollToAiConcierge?.();
    }
  };

  return (
    <header className="w-full border-b border-border/70 bg-background py-2.5 sm:py-3">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Row 1: Concise Title + Search & Primary Utility Actions */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-0.5">
            <h1 className="text-2xl leading-tight tracking-tight text-foreground sm:text-3xl">
              Khám phá Việt Nam
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Chọn điểm đến qua ảnh thực tế &amp; góc nhìn 360°.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            {/* Clean Search Input */}
            <div className="relative min-w-[200px] flex-1 sm:w-64 lg:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Tìm điểm đến, tỉnh thành..."
                aria-label="Tìm kiếm điểm đến"
                className="h-10 w-full rounded-full border border-border bg-card pr-9 pl-10 text-sm text-foreground shadow-2xs transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring-focus focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange?.('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Compact AI Trigger */}
            {(onToggleAiPanel || onScrollToAiConcierge) && (
              <button
                type="button"
                onClick={handleAiTrigger}
                aria-expanded={onToggleAiPanel ? isAiPanelOpen : undefined}
                className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-all ${
                  isAiPanelOpen || activeAiFilterLabel
                    ? 'bg-primary text-primary-foreground shadow-2xs hover:bg-primary-deep'
                    : 'border border-primary/30 bg-accent text-accent-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gợi ý AI</span>
              </button>
            )}

            {/* Compact Saved Notebook Trigger */}
            {onOpenTripDrawer && (
              <button
                type="button"
                onClick={onOpenTripDrawer}
                aria-label={`Mở sổ tay hành trình (${selectedTripCount} điểm đã lưu)`}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-bold text-foreground shadow-2xs transition-colors hover:border-primary/50 hover:text-primary"
              >
                <Bookmark className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span className="hidden sm:inline">Sổ tay</span>
                {selectedTripCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[11px] font-bold text-primary-foreground">
                    {selectedTripCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Airy Filter Strip (Region Pills + Category / Sort / Saved) */}
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          {/* Region Pills */}
          <div
            className="explore-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
            role="tablist"
            aria-label="Lọc điểm đến theo vùng miền"
          >
            {regions.map((region) => {
              const isActive = selectedRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onRegionChange?.(region)}
                  className={`inline-flex h-9 shrink-0 items-center rounded-full px-4 text-xs font-bold transition-all sm:text-sm ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-2xs'
                      : 'border border-border/80 bg-card text-foreground/80 hover:border-primary/40 hover:bg-accent/50 hover:text-foreground'
                  }`}
                >
                  {region}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Category + Sort + Saved Filter + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Select */}
            <label className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/40">
              <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">Lọc theo chủ đề</span>
              <select
                value={selectedCategory}
                onChange={(e) => onCategoryChange?.(e.target.value as CategoryFilterValue)}
                aria-label="Lọc theo chủ đề"
                className="cursor-pointer bg-transparent pr-1 text-xs font-semibold text-foreground focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'Tất cả' ? 'Mọi chủ đề' : cat}
                  </option>
                ))}
              </select>
            </label>

            {/* Sort Select */}
            {onSortChange && (
              <label className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/40">
                <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span className="sr-only">Sắp xếp điểm đến</span>
                <select
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value as ExploreSortValue)}
                  aria-label="Sắp xếp điểm đến"
                  className="cursor-pointer bg-transparent pr-1 text-xs font-semibold text-foreground focus:outline-none"
                >
                  <option value="editorial">Nổi bật</option>
                  <option value="price-asc">Vé xe rẻ nhất</option>
                  <option value="budget-asc">Chi phí tiết kiệm</option>
                  <option value="read-time">Xem nhanh</option>
                </select>
              </label>
            )}

            {/* Saved-Only Toggle */}
            {onToggleOnlyClipped && (
              <button
                type="button"
                aria-pressed={onlyClipped}
                onClick={onToggleOnlyClipped}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors ${
                  onlyClipped
                    ? 'border border-primary bg-accent text-accent-foreground'
                    : 'border border-border/80 bg-card text-foreground/80 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${onlyClipped ? 'fill-primary text-primary' : 'text-muted-foreground'}`}
                  aria-hidden="true"
                />
                <span>Đã lưu{selectedTripCount > 0 ? ` (${selectedTripCount})` : ''}</span>
              </button>
            )}

            {/* Active AI Chip (only when active) */}
            {activeAiFilterLabel && onClearAiFilter && (
              <button
                type="button"
                onClick={onClearAiFilter}
                className="inline-flex h-9 max-w-[200px] items-center gap-1.5 rounded-full border border-primary/35 bg-accent px-3 text-xs font-bold text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                title="Xóa bộ lọc AI"
              >
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{activeAiFilterLabel}</span>
                <X className="h-3 w-3 shrink-0" aria-hidden="true" />
              </button>
            )}

            {/* Reset Filters */}
            {hasActiveFilters && onResetFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

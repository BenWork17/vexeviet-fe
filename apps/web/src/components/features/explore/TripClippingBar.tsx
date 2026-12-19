'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Bus,
  Calendar,
  Check,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  MapPin,
  Orbit,
  Share2,
  Sparkles,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import {
  EXPLORE_DESTINATIONS,
  formatVndCurrency,
  generateAiTripPlanFromSelection,
  type AiGeneratedTripPlan,
  type ExploreDestination,
} from '@/lib/data/explore-destinations';
import { getShortDestinationName } from './EditorialArticleCard';
import {
  buildExploreSearchUrl,
  buildExploreTravelUrl,
  buildTripShareUrl,
  copyTextToClipboard,
  formatTripPlanForClipboard,
  shareOrCopyUrl,
} from './hooks/useExploreStorage';

const POPULAR_DEPARTURE_ORIGINS = [
  'Hà Nội',
  'TP. Hồ Chí Minh',
  'Đà Nẵng',
  'Huế',
  'Hải Phòng',
  'Cần Thơ',
  'Nha Trang',
  'Đà Lạt',
] as const;

export interface TripClippingBarProps {
  selectedDestinationIds: string[];
  selectedHighlightIds?: string[];
  onRemoveDestination?: (destinationId: string) => void;
  onToggleSelectDestination?: (destinationId: string) => void;
  onClearAll?: () => void;
  onReadArticle?: (destination: ExploreDestination) => void;
  onOpen3DCamera?: (destination: ExploreDestination) => void;
  onCopySuccess?: (message: string) => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  customTripPlan?: AiGeneratedTripPlan;
}

export type TripClippingDrawerProps = TripClippingBarProps;

export function TripClippingBar({
  selectedDestinationIds = [],
  selectedHighlightIds = [],
  onRemoveDestination,
  onToggleSelectDestination,
  onClearAll,
  onReadArticle,
  onOpen3DCamera,
  onCopySuccess,
  isOpen: controlledIsOpen,
  onOpenChange,
  customTripPlan,
}: TripClippingBarProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [customOrigin, setCustomOrigin] = useState<string>('');
  const [copiedItinerary, setCopiedItinerary] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const isDrawerOpen =
    controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;

  const setDrawerOpen = (next: boolean) => {
    setInternalIsOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setInternalIsOpen(false);
        onOpenChange?.(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDrawerOpen, onOpenChange]);

  const plan = useMemo(() => {
    if (customTripPlan) return customTripPlan;
    return generateAiTripPlanFromSelection(
      selectedDestinationIds,
      selectedHighlightIds,
    );
  }, [customTripPlan, selectedDestinationIds, selectedHighlightIds]);

  const effectiveOrigin = customOrigin.trim() || plan.primaryOrigin;
  const effectiveDestination = plan.primaryDestination;
  const effectiveSearchUrl = buildExploreSearchUrl(effectiveDestination, effectiveOrigin);
  const effectiveTravelUrl = buildExploreTravelUrl(effectiveDestination, effectiveOrigin);

  const handleRemove = (id: string) => {
    if (onRemoveDestination) onRemoveDestination(id);
    else onToggleSelectDestination?.(id);
  };

  const handleCopyItinerary = async () => {
    const ok = await copyTextToClipboard(formatTripPlanForClipboard(plan, customOrigin));
    if (ok) {
      setCopiedItinerary(true);
      onCopySuccess?.('Đã sao chép lịch trình vào clipboard.');
      window.setTimeout(() => setCopiedItinerary(false), 2000);
    }
  };

  const handleShareTripLink = async () => {
    const targetDestIds =
      selectedDestinationIds.length > 0
        ? selectedDestinationIds
        : plan.selectedDestinations.map((d) => d.id);
    const url = buildTripShareUrl(targetDestIds, selectedHighlightIds);
    const result = await shareOrCopyUrl({
      title: plan.editorialTitle,
      text: plan.editorialOverview,
      url,
    });
    if (result !== 'failed') {
      setCopiedShareLink(true);
      onCopySuccess?.(
        result === 'shared'
          ? 'Đã chia sẻ sổ tay hành trình.'
          : 'Đã sao chép liên kết sổ tay hành trình.',
      );
      window.setTimeout(() => setCopiedShareLink(false), 2000);
    }
  };

  const hasSelection =
    selectedDestinationIds.length > 0 || selectedHighlightIds.length > 0;

  if (!hasSelection && !isDrawerOpen) {
    return null;
  }

  return (
    <>
      {/* Spacious Trip Itinerary Drawer */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-[var(--z-sheet)] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="trip-clipping-drawer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="hn-sheet-up flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-border bg-background text-foreground shadow-2xl sm:rounded-3xl">
            {/* Clean Drawer Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-card px-5 py-4 sm:px-7">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Sổ tay hành trình AI
                </span>
                <h2
                  id="trip-clipping-drawer-title"
                  className="truncate text-lg text-foreground sm:text-xl"
                >
                  {plan.editorialTitle}
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyItinerary}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface-soft px-3 text-xs font-bold text-foreground hover:border-primary"
                >
                  {copiedItinerary ? (
                    <Check className="h-3.5 w-3.5 text-success-ink" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">Sao chép</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareTripLink}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface-soft px-3 text-xs font-bold text-foreground hover:border-primary"
                >
                  {copiedShareLink ? (
                    <Check className="h-3.5 w-3.5 text-success-ink" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">Chia sẻ</span>
                </button>

                {hasSelection && onClearAll && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    aria-label="Xóa tất cả điểm đã lưu"
                    title="Xóa tất cả"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface-soft text-muted-foreground hover:border-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Đóng sổ tay hành trình"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface-soft text-foreground hover:border-primary hover:text-primary"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
              {!hasSelection && (
                <div className="rounded-2xl border border-primary/25 bg-accent/55 p-4 text-xs">
                  <p className="font-bold text-foreground">
                    Chưa có điểm đến nào được lưu — xem trước lịch trình mẫu hoặc chọn nhanh:
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {EXPLORE_DESTINATIONS.slice(0, 4).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onToggleSelectDestination?.(d.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-card px-3 py-1 text-xs font-bold text-foreground hover:bg-primary hover:text-primary-foreground"
                      >
                        <Bookmark className="h-3 w-3 text-primary" aria-hidden="true" />
                        <span>+ {getShortDestinationName(d)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Compact Summary & Origin Selector */}
              <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground">Dự toán ({plan.totalDays} ngày)</span>
                    <p className="font-mono text-base font-extrabold text-primary">
                      {plan.totalEstimatedCostFormatted}
                    </p>
                  </div>
                  <div className="h-7 w-px bg-border" aria-hidden="true" />
                  <div>
                    <span className="text-muted-foreground">Vé xe khách</span>
                    <p className="font-mono text-sm font-bold text-foreground">
                      {formatVndCurrency(plan.totalBusCost)}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Vui chơi &amp; lưu trú</span>
                    <p className="font-mono text-sm font-bold text-foreground">
                      {formatVndCurrency(plan.totalActivityCost + plan.totalLivingCost)}
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Xuất phát:</span>
                  <select
                    value={customOrigin}
                    onChange={(e) => setCustomOrigin(e.target.value)}
                    aria-label="Chọn điểm xuất phát"
                    className="rounded-full border border-input bg-field px-3 py-1 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="">Tự động ({plan.primaryOrigin})</option>
                    {POPULAR_DEPARTURE_ORIGINS.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Saved Destinations Chips */}
              {hasSelection && (
                <div className="flex flex-wrap items-center gap-2">
                  {plan.selectedDestinations.map((dest) => (
                    <span
                      key={dest.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-bold text-foreground"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onReadArticle?.(dest);
                        }}
                        className="hover:text-primary"
                      >
                        {getShortDestinationName(dest)}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(dest.id)}
                        aria-label={`Bỏ lưu ${getShortDestinationName(dest)}`}
                        className="rounded-full p-0.5 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Day-by-Day Clean Timeline */}
              <div className="space-y-4">
                {plan.days.map((day) => {
                  const dayDest = plan.selectedDestinations.find((d) => d.id === day.destinationId);
                  const dayLegOrigin =
                    day.dayNumber === 1 && customOrigin.trim()
                      ? customOrigin.trim()
                      : day.suggestedOrigin;
                  const daySearchUrl = buildExploreSearchUrl(day.province, dayLegOrigin);

                  return (
                    <div
                      key={day.dayNumber}
                      className="overflow-hidden rounded-2xl border border-border/80 bg-card"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-surface-soft px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 font-mono text-[11px] font-bold text-primary-foreground">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            Ngày {day.dayNumber}
                          </span>
                          <h3 className="text-sm font-bold text-foreground sm:text-base">
                            {day.destinationName}
                          </h3>
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Bus className="h-3 w-3 text-primary" aria-hidden="true" />
                            {dayLegOrigin} → {day.province} ({formatVndCurrency(day.busPriceVnd)})
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {dayDest && onOpen3DCamera && (
                            <button
                              type="button"
                              onClick={() => {
                                setDrawerOpen(false);
                                onOpen3DCamera(dayDest);
                              }}
                              className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-card px-2.5 text-[11px] font-bold text-foreground hover:border-primary hover:text-primary"
                            >
                              <Orbit className="h-3 w-3 text-primary" aria-hidden="true" />
                              <span>360°</span>
                            </button>
                          )}
                          <Link
                            href={daySearchUrl}
                            className="inline-flex h-7 items-center gap-1 rounded-full bg-accent px-2.5 text-[11px] font-bold text-accent-foreground hover:bg-primary hover:text-primary-foreground"
                          >
                            <Ticket className="h-3 w-3" aria-hidden="true" />
                            <span>Đặt vé</span>
                          </Link>
                        </div>
                      </div>

                      <div className="grid gap-3 p-4 sm:grid-cols-3">
                        {day.slots.map((slot, sIdx) => (
                          <div
                            key={sIdx}
                            className="flex flex-col justify-between rounded-xl bg-surface-soft/65 p-3"
                          >
                            <div>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-primary">{slot.timeOfDay}</span>
                                <span className="inline-flex items-center gap-1 text-muted-foreground">
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  {slot.timeRange}
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs font-bold text-foreground">
                                {slot.activityTitle}
                              </p>
                              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                                {slot.description}
                              </p>
                            </div>
                            <div className="mt-2.5 text-right font-mono text-[11px] font-bold text-foreground">
                              {slot.estimatedCostVnd === 0
                                ? 'Miễn phí'
                                : formatVndCurrency(slot.estimatedCostVnd)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="flex flex-col gap-2.5 border-t border-border/80 bg-card px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <div className="text-xs text-muted-foreground">
                Tổng dự kiến:{' '}
                <strong className="font-mono text-sm text-primary">
                  {plan.totalEstimatedCostFormatted}
                </strong>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={effectiveTravelUrl}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-surface-soft px-4 text-xs font-bold text-foreground hover:border-primary hover:bg-accent sm:flex-initial"
                >
                  <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Xem bản đồ</span>
                </Link>
                <Link
                  href={effectiveSearchUrl}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-xs font-bold text-primary-foreground shadow-2xs hover:bg-primary-deep sm:flex-initial"
                >
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  <span>Đặt vé xe</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slim Floating Bottom Pill (Clears MobileBottomNav + Trợ lý AI FAB on mobile with zero overlap) */}
      {hasSelection && !isDrawerOpen && (
        <aside
          aria-label="Sổ tay hành trình đã lưu"
          className="pointer-events-none fixed inset-x-3 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-[var(--z-floating)] flex justify-center md:inset-x-6 md:bottom-6"
        >
          <div className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full border border-white/10 bg-slate-900/95 py-2 pr-2 pl-3.5 text-white shadow-xl backdrop-blur-md sm:gap-3.5 dark:border-border dark:bg-card/95 dark:text-foreground">
            {/* Left: Count + Compact Estimate */}
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold">
                <Bookmark className="h-3.5 w-3.5 fill-primary text-primary" aria-hidden="true" />
                <span>
                  {plan.selectedDestinations.length} điểm
                  {selectedHighlightIds.length > 0 ? ` • ${selectedHighlightIds.length} hoạt động` : ''}
                </span>
              </span>

              <div className="hidden min-w-0 items-center gap-1.5 md:flex">
                {plan.selectedDestinations.slice(0, 2).map((dest) => (
                  <span
                    key={dest.id}
                    className="inline-flex max-w-[115px] items-center gap-1 rounded-full bg-white/12 px-2.5 py-0.5 text-xs font-medium text-white/90 dark:bg-surface-soft dark:text-foreground"
                  >
                    <span className="truncate">{dest.province}</span>
                    <button
                      type="button"
                      onClick={() => handleRemove(dest.id)}
                      aria-label={`Bỏ lưu ${dest.province}`}
                      className="shrink-0 opacity-70 hover:text-primary hover:opacity-100"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
                {plan.selectedDestinations.length > 2 && (
                  <span className="text-xs text-white/70 dark:text-muted-foreground">
                    +{plan.selectedDestinations.length - 2}
                  </span>
                )}
              </div>

              <span className="hidden font-mono text-xs font-bold text-primary-soft sm:inline">
                {plan.totalEstimatedCostFormatted}
              </span>
            </div>

            {/* Right: 2 Crisp Actions */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/14 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/25 dark:bg-surface-soft dark:text-foreground dark:hover:bg-accent"
              >
                <Sparkles className="h-3.5 w-3.5 text-primary-soft" aria-hidden="true" />
                <span>Lịch trình</span>
                <ChevronUp className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
              </button>

              <Link
                href={effectiveSearchUrl}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground shadow-2xs transition-colors hover:bg-primary-deep"
              >
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đặt xe</span>
              </Link>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}

export const TripClippingDrawer = TripClippingBar;

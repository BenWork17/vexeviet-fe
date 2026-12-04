'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EXPLORE_DESTINATIONS,
  type AiGeneratedTripPlan,
  type ExploreDestination,
  formatVndCurrency,
} from '@/lib/data/explore-destinations';

const STORAGE_KEY_DESTINATIONS = 'vexeviet_explore_clipped_destinations_v1';
const STORAGE_KEY_HIGHLIGHTS = 'vexeviet_explore_clipped_highlights_v1';

const VALID_DESTINATION_IDS = new Set(EXPLORE_DESTINATIONS.map((d) => d.id));
const VALID_HIGHLIGHT_IDS = new Set(
  EXPLORE_DESTINATIONS.flatMap((d) => d.highlights.map((h) => h.id)),
);

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildExploreSearchUrl(
  destinationProvince: string,
  origin: string,
  passengers = 1,
): string {
  const params = new URLSearchParams({
    origin,
    destination: destinationProvince,
    departureDate: getTodayIsoDate(),
    passengers: String(passengers),
  });
  return `/search?${params.toString()}`;
}

export function buildExploreTravelUrl(
  destinationProvince: string,
  origin: string,
): string {
  const params = new URLSearchParams({
    origin,
    destination: destinationProvince,
    departureDate: getTodayIsoDate(),
  });
  return `/travel?${params.toString()}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function shareOrCopyUrl(options: {
  title: string;
  text: string;
  url: string;
}): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(options);
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
      // Fall back to clipboard copy
    }
  }
  const copied = await copyTextToClipboard(options.url);
  return copied ? 'copied' : 'failed';
}

export function formatTripPlanForClipboard(
  plan: AiGeneratedTripPlan,
  customOrigin?: string,
): string {
  const originLabel = customOrigin?.trim() || plan.primaryOrigin;
  const lines: string[] = [
    `[VeXeViet Discovery] ${plan.editorialTitle}`,
    `Trục di chuyển: ${originLabel} → ${plan.selectedDestinations.map((d) => d.province).join(' → ')}`,
    `Tổng dự toán (${plan.totalDays} ngày): ${plan.totalEstimatedCostFormatted}`,
    `  • Vé xe khách: ${formatVndCurrency(plan.totalBusCost)}`,
    `  • Vui chơi & giải trí: ${formatVndCurrency(plan.totalActivityCost)}`,
    `  • Ăn uống & lưu trú: ${formatVndCurrency(plan.totalLivingCost)}`,
    '',
  ];

  plan.days.forEach((day) => {
    const legOrigin = day.dayNumber === 1 && customOrigin?.trim() ? customOrigin.trim() : day.suggestedOrigin;
    lines.push(
      `Ngày ${day.dayNumber}: ${day.destinationName} (${legOrigin} → ${day.province}, ~${day.busDurationHours}h, xe từ ${formatVndCurrency(day.busPriceVnd)})`,
    );
    day.slots.forEach((slot) => {
      const costText = slot.estimatedCostVnd === 0 ? 'Miễn phí' : formatVndCurrency(slot.estimatedCostVnd);
      lines.push(`  - ${slot.timeOfDay} (${slot.timeRange}): ${slot.activityTitle} [${costText}]`);
    });
    lines.push(`  Mẹo AI: ${day.aiTip}`);
    lines.push('');
  });

  if (typeof window !== 'undefined') {
    const shareParams = new URLSearchParams({
      trip: plan.selectedDestinations.map((d) => d.id).join(','),
    });
    lines.push(`Xem lại lịch trình: ${window.location.origin}/explore?${shareParams.toString()}`);
  }

  return lines.join('\n');
}

export function buildArticleShareUrl(destination: ExploreDestination): string {
  if (typeof window === 'undefined') {
    return `/explore?article=${encodeURIComponent(destination.slug)}`;
  }
  return `${window.location.origin}/explore?article=${encodeURIComponent(destination.slug)}`;
}

export function buildTripShareUrl(
  destinationIds: string[],
  highlightIds: string[],
): string {
  const params = new URLSearchParams();
  if (destinationIds.length > 0) {
    params.set('trip', destinationIds.join(','));
  }
  if (highlightIds.length > 0) {
    params.set('spots', highlightIds.join(','));
  }
  const qs = params.toString();
  if (typeof window === 'undefined') {
    return qs ? `/explore?${qs}` : '/explore';
  }
  return qs ? `${window.location.origin}/explore?${qs}` : `${window.location.origin}/explore`;
}

/**
 * Hydrates and persists Explore clipped destinations & highlights in localStorage
 * without SSR hydration mismatches.
 */
export function useExplorePersistence(
  initialTripFromUrl?: string[],
  initialSpotsFromUrl?: string[],
) {
  const [selectedDestinationIds, setSelectedDestinationIds] = useState<string[]>([]);
  const [selectedHighlightIds, setSelectedHighlightIds] = useState<string[]>([]);
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    if (hasHydratedRef.current) return;
    hasHydratedRef.current = true;

    const validUrlTrips = (initialTripFromUrl ?? []).filter((id) => VALID_DESTINATION_IDS.has(id));
    const validUrlSpots = (initialSpotsFromUrl ?? []).filter((id) => VALID_HIGHLIGHT_IDS.has(id));

    if (validUrlTrips.length > 0 || validUrlSpots.length > 0) {
      const parentIdsFromSpots = validUrlSpots
        .map((spotId) => EXPLORE_DESTINATIONS.find((d) => d.highlights.some((h) => h.id === spotId))?.id)
        .filter((id): id is string => Boolean(id));
      setSelectedDestinationIds(Array.from(new Set([...validUrlTrips, ...parentIdsFromSpots])));
      setSelectedHighlightIds(Array.from(new Set(validUrlSpots)));
      return;
    }

    try {
      const rawDest = window.localStorage.getItem(STORAGE_KEY_DESTINATIONS);
      const rawHighlights = window.localStorage.getItem(STORAGE_KEY_HIGHLIGHTS);
      if (rawDest) {
        const parsed = JSON.parse(rawDest) as unknown;
        if (Array.isArray(parsed)) {
          setSelectedDestinationIds(
            parsed.filter((id): id is string => typeof id === 'string' && VALID_DESTINATION_IDS.has(id)),
          );
        }
      }
      if (rawHighlights) {
        const parsed = JSON.parse(rawHighlights) as unknown;
        if (Array.isArray(parsed)) {
          setSelectedHighlightIds(
            parsed.filter((id): id is string => typeof id === 'string' && VALID_HIGHLIGHT_IDS.has(id)),
          );
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, [initialTripFromUrl, initialSpotsFromUrl]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY_DESTINATIONS, JSON.stringify(selectedDestinationIds));
      window.localStorage.setItem(STORAGE_KEY_HIGHLIGHTS, JSON.stringify(selectedHighlightIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedDestinationIds, selectedHighlightIds]);

  const resetPersistence = useCallback(() => {
    setSelectedDestinationIds([]);
    setSelectedHighlightIds([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY_DESTINATIONS);
      window.localStorage.removeItem(STORAGE_KEY_HIGHLIGHTS);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return {
    selectedDestinationIds,
    setSelectedDestinationIds,
    selectedHighlightIds,
    setSelectedHighlightIds,
    resetPersistence,
  };
}

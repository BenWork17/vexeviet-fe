'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bookmark,
  Clock,
  Orbit,
  Sparkles,
} from 'lucide-react';
import {
  type ExploreDestination,
  type ScoredExploreDestination,
} from '@/lib/data/explore-destinations';
import { buildExploreSearchUrl } from './hooks/useExploreStorage';

export interface EditorialArticleCardProps {
  destination: ExploreDestination | ScoredExploreDestination;
  article?: ExploreDestination | ScoredExploreDestination;
  isSelected?: boolean;
  onToggleSelect?: (destinationId: string) => void;
  onReadArticle?: (destination: ExploreDestination) => void;
  onOpen3DCamera?: (destination: ExploreDestination) => void;
  onShareArticle?: (destination: ExploreDestination) => void;
  selectedHighlightIds?: string[];
  onToggleHighlight?: (highlightId: string, destinationId?: string) => void;
  featured?: boolean;
  showAiMatchBadge?: boolean;
}

const FALLBACK_CARD_IMG =
  'https://placehold.co/800x600/faf9f7/c2410c?text=VeXeViet+Discovery';

function isScoredDestination(
  dest: ExploreDestination | ScoredExploreDestination,
): dest is ScoredExploreDestination {
  return 'matchPercentage' in dest && typeof dest.matchPercentage === 'number';
}

/**
 * Extracts a crisp, scannable destination name from `displayLocation`
 * (e.g. "Vịnh Hạ Long • Quảng Ninh" -> "Vịnh Hạ Long").
 */
export function getShortDestinationName(dest: ExploreDestination): string {
  const primary = dest.displayLocation?.split('•')[0]?.trim();
  return primary && primary.length > 0 ? primary : dest.province;
}

/**
 * Extracts a concise single-line tagline from the destination's title or subtitle.
 */
export function getConciseTagline(dest: ExploreDestination): string {
  const colonIdx = dest.title.indexOf(':');
  if (colonIdx !== -1) {
    const afterColon = dest.title.slice(colonIdx + 1).trim();
    if (afterColon.length > 0) return afterColon;
  }
  return dest.subtitle || dest.standfirst || dest.seasonalPulse;
}

/**
 * Formats bus travel duration concisely for visual cards (e.g. "2.5 giờ").
 */
export function formatCompactDuration(dest: ExploreDestination): string {
  if (typeof dest.busDurationHours === 'number' && dest.busDurationHours > 0) {
    return `${dest.busDurationHours} giờ`;
  }
  return dest.busDurationLabel;
}

export function EditorialArticleCard({
  destination: propDestination,
  article,
  isSelected = false,
  onToggleSelect,
  onReadArticle,
  onOpen3DCamera,
  showAiMatchBadge = false,
}: EditorialArticleCardProps) {
  const destination = propDestination ?? article!;
  const [imgSrc, setImgSrc] = useState(destination.heroImage);

  useEffect(() => {
    setImgSrc(destination.heroImage);
  }, [destination.heroImage]);

  const scored = isScoredDestination(destination) ? destination : null;
  const shortName = getShortDestinationName(destination);
  const tagline = getConciseTagline(destination);
  const compactDuration = formatCompactDuration(destination);
  const searchUrl = buildExploreSearchUrl(destination.province, destination.suggestedOrigin);

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-all duration-300 ${
        isSelected
          ? 'border-primary/70 shadow-hn ring-1 ring-primary/20'
          : 'border-border/80 shadow-hn-sm hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-hn-md'
      }`}
    >
      {/* Photo-Dominant Cover (4:3) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        <button
          type="button"
          onClick={() => onReadArticle?.(destination)}
          aria-label={`Xem chi tiết ${shortName}`}
          className="block h-full w-full cursor-pointer text-left focus-visible:outline-none"
        >
          <img
            src={imgSrc}
            alt={shortName}
            loading="lazy"
            onError={() => setImgSrc(FALLBACK_CARD_IMG)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div className="explore-card-scrim pointer-events-none absolute inset-0" />
        </button>

        {/* Top-Left Subtle Region Pill (+ AI Match % if active) */}
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
          <span className="inline-flex items-center rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-2xs backdrop-blur-sm">
            {destination.region}
          </span>
          {showAiMatchBadge && scored && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-1 text-[11px] font-bold text-primary-foreground shadow-2xs">
              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
              {scored.matchPercentage}%
            </span>
          )}
        </div>

        {/* Top-Right Compact 360° Quick-Launch + Bookmark */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpen3DCamera?.(destination)}
            aria-label={`Xem góc 360° tại ${shortName}`}
            title="Xem góc 360°"
            className="inline-flex h-8 items-center gap-1 rounded-full bg-slate-950/70 px-2.5 text-[11px] font-bold text-white backdrop-blur-sm transition-colors hover:bg-primary"
          >
            <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
            <span>360°</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSelect?.(destination.id)}
            aria-pressed={isSelected}
            aria-label={isSelected ? `Bỏ lưu ${shortName}` : `Lưu ${shortName}`}
            title={isSelected ? 'Đã lưu' : 'Lưu vào sổ tay'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition-all ${
              isSelected
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-white/90 text-slate-700 hover:bg-white hover:text-primary'
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${isSelected ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Card Body: Strictly 3 Crisp Elements */}
      <div className="flex flex-1 flex-col p-4">
        {/* 1. Title + Duration */}
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="min-w-0 truncate text-lg leading-snug text-foreground">
            <button
              type="button"
              onClick={() => onReadArticle?.(destination)}
              className="w-full truncate text-left transition-colors hover:text-primary"
            >
              {shortName}
            </button>
          </h3>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-primary/80" aria-hidden="true" />
            {compactDuration}
          </span>
        </div>

        {/* 2. Single Short Line */}
        <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
          {tagline}
        </p>

        {/* 3. Clean Bottom Footer Row */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
          <div className="flex items-baseline gap-1">
            <span className="text-xs text-muted-foreground">Từ</span>
            <span className="font-mono text-sm font-extrabold text-primary-deep">
              {destination.busPriceFormatted}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onReadArticle?.(destination)}
              className="inline-flex h-8 items-center rounded-full px-2.5 text-xs font-bold text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
            >
              Xem chi tiết
            </button>

            <Link
              href={searchUrl}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-accent px-3 text-xs font-bold text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              <span>Đặt xe</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  Bus,
  Check,
  MapPin,
  Orbit,
  Share2,
  Sparkles,
} from 'lucide-react';
import {
  getLeadDestination,
  type ExploreDestination,
} from '@/lib/data/explore-destinations';
import { Destination3DCameraModal } from './Destination3DCameraModal';
import {
  formatCompactDuration,
  getConciseTagline,
  getShortDestinationName,
} from './EditorialArticleCard';
import {
  buildArticleShareUrl,
  buildExploreSearchUrl,
  shareOrCopyUrl,
} from './hooks/useExploreStorage';

export interface LeadStoryHeroProps {
  destination?: ExploreDestination;
  article?: ExploreDestination;
  isSelected?: boolean;
  onToggleSelect?: (destinationId: string) => void;
  onReadArticle?: (destination: ExploreDestination) => void;
  onOpen3DCamera?: (destination: ExploreDestination) => void;
  onShareArticle?: (destination: ExploreDestination) => void;
  selectedHighlightIds?: string[];
  onToggleHighlight?: (highlightId: string, destinationId?: string) => void;
  aiMatchPercentage?: number;
  aiMatchReasons?: string[];
}

const FALLBACK_HERO_IMG =
  'https://placehold.co/1600x900/faf9f7/c2410c?text=VeXeViet+Discovery';

export function LeadStoryHero({
  destination,
  article,
  isSelected = false,
  onToggleSelect,
  onReadArticle,
  onOpen3DCamera,
  onShareArticle,
  selectedHighlightIds = [],
  onToggleHighlight,
  aiMatchPercentage,
}: LeadStoryHeroProps) {
  const lead = destination ?? article ?? getLeadDestination();
  const [imgSrc, setImgSrc] = useState(lead.heroImage);
  const [fallback3DOpen, setFallback3DOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    setImgSrc(lead.heroImage);
    setCopiedShare(false);
  }, [lead.heroImage]);

  const handleOpen3D = () => {
    if (onOpen3DCamera) {
      onOpen3DCamera(lead);
    } else {
      setFallback3DOpen(true);
    }
  };

  const handleShare = async () => {
    if (onShareArticle) {
      onShareArticle(lead);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
      return;
    }
    const status = await shareOrCopyUrl({
      title: lead.title,
      text: lead.standfirst || lead.subtitle,
      url: buildArticleShareUrl(lead),
    });
    if (status !== 'failed') {
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
    }
  };

  const shortName = getShortDestinationName(lead);
  const tagline = getConciseTagline(lead);
  const durationLabel = formatCompactDuration(lead);
  const searchUrl = buildExploreSearchUrl(lead.province, lead.suggestedOrigin);

  return (
    <section
      aria-labelledby="lead-story-heading"
      className="w-full bg-background pt-5 pb-3 sm:pt-6 sm:pb-4"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <article className="group relative overflow-hidden rounded-3xl border border-border/60 bg-muted shadow-hn">
          <div className="relative aspect-[4/3] min-h-[340px] w-full overflow-hidden sm:aspect-[16/9] lg:aspect-[21/9] lg:min-h-[400px] lg:max-h-[480px]">
            <img
              src={imgSrc}
              alt={shortName}
              onError={() => setImgSrc(FALLBACK_HERO_IMG)}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />

            {/* Smooth Cinematic Gradient Scrim */}
            <div className="explore-hero-scrim pointer-events-none absolute inset-0" />

            {/* Top Floating Row: Region Pill + Quick Save/Share */}
            <div className="absolute top-4 right-4 left-4 flex items-center justify-between gap-2 sm:top-6 sm:right-6 sm:left-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                  <MapPin className="h-3.5 w-3.5 text-primary-soft" aria-hidden="true" />
                  <span>
                    {lead.region} • {lead.province}
                  </span>
                </span>

                {aiMatchPercentage && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-sm">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>{aiMatchPercentage}% hợp gu</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={`Chia sẻ ${shortName}`}
                  title="Chia sẻ điểm đến"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-slate-950/45 text-white backdrop-blur-md transition-colors hover:bg-slate-950/70"
                >
                  {copiedShare ? (
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSelect?.(lead.id)}
                  aria-pressed={isSelected}
                  aria-label={isSelected ? `Bỏ lưu ${shortName}` : `Lưu ${shortName} vào sổ tay`}
                  title={isSelected ? 'Đã lưu vào sổ tay' : 'Lưu vào sổ tay'}
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-all ${
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground shadow-md'
                      : 'border-white/20 bg-slate-950/45 text-white hover:bg-slate-950/70'
                  }`}
                >
                  <Bookmark
                    className={`h-4 w-4 ${isSelected ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {/* Bottom Content Overlay: Title, 1-line Tagline, Price Pill & 2 Clean Buttons */}
            <div className="absolute right-4 bottom-4 left-4 flex flex-col gap-4 sm:right-7 sm:bottom-7 sm:left-7 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl space-y-2">
                <h2
                  id="lead-story-heading"
                  className="text-3xl leading-[1.08] tracking-tight text-white drop-shadow-xs sm:text-4xl lg:text-5xl"
                >
                  {shortName}
                </h2>

                <p className="line-clamp-1 text-sm font-medium text-white/90 sm:text-base">
                  {tagline}
                </p>

                <div className="pt-1">
                  <Link
                    href={searchUrl}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25"
                  >
                    <Bus className="h-3.5 w-3.5 text-primary-soft" aria-hidden="true" />
                    <span>
                      Từ {lead.busPriceFormatted} • {durationLabel} từ {lead.suggestedOrigin}
                    </span>
                    <ArrowRight className="h-3 w-3 opacity-80" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* 2 Clean Action Buttons */}
              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleOpen3D}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-md transition-all hover:bg-primary-deep"
                >
                  <Orbit className="h-4 w-4" aria-hidden="true" />
                  <span>Xem góc 360°</span>
                </button>

                <button
                  type="button"
                  onClick={() => onReadArticle?.(lead)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/30 bg-white/15 px-5 text-sm font-bold text-white shadow-md backdrop-blur-md transition-all hover:bg-white/25"
                >
                  <span>Khám phá</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>

      {fallback3DOpen && (
        <Destination3DCameraModal
          destination={lead}
          isOpen={fallback3DOpen}
          onClose={() => setFallback3DOpen(false)}
          selectedHighlightIds={selectedHighlightIds}
          onToggleHighlight={onToggleHighlight}
        />
      )}
    </section>
  );
}

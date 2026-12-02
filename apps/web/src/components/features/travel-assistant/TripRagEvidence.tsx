'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookOpen, Bus, ChevronDown, Layers, Star } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import type { RagCitation, RagRetrievalMeta, RecommendedBusRoute } from '@vexeviet/types';
import { formatVND } from './utils/itinerary-helpers';

export function RagModeBadge({ rag }: { rag?: RagRetrievalMeta | null }) {
  if (!rag) return null;
  const totalSources = rag.retrievedDocs + rag.liveRoutesFound;
  const isHybrid = rag.retrievalMode === 'hybrid';

  return (
    <span
      title={
        isHybrid
          ? `Hybrid RAG (Vector ${rag.embeddingModel ?? 'Gemini'} + BM25) · ${rag.indexedCorpusSize} tài liệu`
          : `Lexical RAG (BM25 tiếng Việt) · ${rag.indexedCorpusSize} tài liệu`
      }
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
        isHybrid ? 'bg-info-soft text-info-ink' : 'bg-muted text-muted-foreground',
      )}
    >
      <Layers className="h-3 w-3" aria-hidden="true" />
      {isHybrid ? 'RAG Hybrid' : 'RAG Lexical'} · {totalSources} nguồn
    </span>
  );
}

export function RecommendedBusRoutesList({ routes }: { routes?: RecommendedBusRoute[] }) {
  if (!routes || routes.length === 0) return null;

  return (
    <div className="space-y-2">
      {routes.map((route) => (
        <div
          key={route.routeId}
          className="rounded-lg border border-border bg-background/80 p-3 transition-colors hover:border-primary/40"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary">
                  {route.refId}
                </span>
                <p className="truncate text-sm font-bold text-foreground">{route.operatorName}</p>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {route.origin} → {route.destination} · {route.busType} · {route.departureTime}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-sm font-bold text-primary">
                {formatVND(route.priceVnd)}
              </p>
              {route.reviewCount > 0 && (
                <p className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground">
                  <Star
                    className="h-3 w-3 fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                  {route.averageRating.toFixed(1)} ({route.reviewCount})
                </p>
              )}
            </div>
          </div>

          {route.reason && (
            <p className="mt-1.5 text-xs leading-relaxed text-foreground/90">{route.reason}</p>
          )}
          {route.recentReviewSnippet && (
            <p className="mt-1 line-clamp-2 text-[11px] italic text-muted-foreground">
              “{route.recentReviewSnippet}”
            </p>
          )}

          <div className="mt-2 flex justify-end">
            <Link
              href={`/routes/${route.routeId}`}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Bus className="h-3.5 w-3.5" aria-hidden="true" />
              Xem &amp; Đặt vé
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

export function RagCitationsDisclosure({
  citations,
  defaultOpen = false,
}: {
  citations?: RagCitation[];
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (!citations || citations.length === 0) return null;

  return (
    <div className="rounded-lg border border-border bg-background/60">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold text-foreground transition-colors hover:bg-accent/40"
      >
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          Nguồn tri thức RAG đã tham chiếu ({citations.length})
        </span>
        <ChevronDown
          className={cn('h-4 w-4 text-muted-foreground transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul className="space-y-2 border-t border-border p-3">
          {citations.map((citation) => (
            <li
              key={`${citation.refId}-${citation.title}`}
              className="rounded-md border border-border/70 bg-card p-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold',
                      citation.sourceType === 'bus_route'
                        ? 'bg-primary/10 text-primary'
                        : 'bg-info-soft text-info-ink',
                    )}
                  >
                    {citation.refId}
                  </span>
                  <span className="font-semibold text-foreground">{citation.title}</span>
                </div>
                {citation.category && (
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {citation.category}
                  </span>
                )}
              </div>
              <p className="mt-1 line-clamp-3 leading-relaxed text-muted-foreground">
                {citation.snippet}
              </p>
              {citation.routeId && (
                <Link
                  href={`/routes/${citation.routeId}`}
                  className="mt-1 inline-block text-[11px] font-semibold text-primary hover:underline"
                >
                  Mở chi tiết tuyến xe →
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

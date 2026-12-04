'use client';

import Link from 'next/link';
import { ArrowLeftRight, Bus, ChevronDown, Cpu, Database, Sparkles } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import {
  ANALYSIS_STEPS,
  type AnalysisMeta,
  type AnalysisResult,
  type AnalysisState,
  type DeparturePoint,
  type LocalTransportOption,
  type RouteDirectionStep,
  type TravelPlace,
} from './types';
import { formatMoney, formatVND } from './utils/itinerary-helpers';
import { buildBusSearchUrl, buildRoundTripBusSearchUrl } from './hooks/useTripPlanner';
import {
  RagCitationsDisclosure,
  RagModeBadge,
  RecommendedBusRoutesList,
} from './TripRagEvidence';

interface TripAnalysisResultsProps {
  analysisState: AnalysisState;
  analysisStepIndex: number;
  analysisResult: AnalysisResult | null;
  analysisMeta?: AnalysisMeta | null;
  origin?: string;
  destination?: string;
  departureDate?: string | null;
  dayCount?: number;
  localTransport: LocalTransportOption | null;
  selectedPlaces: TravelPlace[];
  activeDayPlaces: TravelPlace[];
  departurePoint: DeparturePoint;
  routeDirections: RouteDirectionStep[][];
  directionsExpanded: boolean;
  onToggleDirectionsExpanded: () => void;
  expandedStopIndexes: number[];
  onToggleStopDetails: (index: number) => void;
  onHoverDirectionStep: (stepId: string | null) => void;
}

function getSourceBadge(meta?: AnalysisMeta | null) {
  if (!meta) return null;
  if (meta.source === 'cache') {
    return {
      label: 'Từ bộ nhớ đệm',
      Icon: Database,
      className: 'bg-info-soft text-info-ink',
    };
  }
  if (meta.source === 'fallback') {
    return {
      label: 'Ước tính nhanh',
      Icon: Cpu,
      className: 'bg-warning-soft text-warning-ink',
    };
  }
  return {
    label: 'Gemini AI',
    Icon: Sparkles,
    className: 'bg-success-soft text-success-ink',
  };
}

export function TripAnalysisResults({
  analysisState,
  analysisStepIndex,
  analysisResult,
  analysisMeta,
  origin,
  destination,
  departureDate,
  dayCount = 1,
  localTransport,
  selectedPlaces,
  activeDayPlaces,
  departurePoint,
  routeDirections,
  directionsExpanded,
  onToggleDirectionsExpanded,
  expandedStopIndexes,
  onToggleStopDetails,
  onHoverDirectionStep,
}: TripAnalysisResultsProps) {
  const searchUrl = buildBusSearchUrl(origin, destination, departureDate);
  const roundTripUrl = buildRoundTripBusSearchUrl(origin, destination, departureDate, dayCount);

  if (analysisState === 'idle') {
    return (
      <div className="tm-empty-box">
        Bấm <strong>Phân tích lộ trình AI</strong> để nhận thứ tự tham quan tối ưu, bảng dự toán
        chi phí chi tiết và gợi ý chuyến xe VeXeViet phù hợp.
      </div>
    );
  }

  if (analysisState === 'loading') {
    return (
      <div className="tm-panel" role="status" aria-live="polite">
        <h2 className="tm-panel-title">Đang phân tích lộ trình</h2>
        <p className="tm-panel-note">{ANALYSIS_STEPS[analysisStepIndex]}</p>
        <div className="tm-analysis-progress" aria-hidden="true">
          <span
            style={{ transform: `scaleX(${(analysisStepIndex + 1) / ANALYSIS_STEPS.length})` }}
          />
        </div>
      </div>
    );
  }

  const sourceBadge = getSourceBadge(analysisMeta);

  return (
    <div className="tm-tab-stack">
      <div className="tm-panel">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="tm-panel-title">Lộ trình đề xuất</h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {sourceBadge && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                  sourceBadge.className,
                )}
              >
                <sourceBadge.Icon className="h-3 w-3" aria-hidden="true" />
                {sourceBadge.label}
              </span>
            )}
            <RagModeBadge rag={analysisMeta?.rag} />
          </div>
        </div>
        <dl className="tm-ledger">
          <div className="tm-ledger-row">
            <dt>Ngày đi</dt>
            <dd>{departureDate || 'Linh hoạt'}</dd>
          </div>
          <div className="tm-ledger-row">
            <dt>Phương tiện nội đô</dt>
            <dd>{localTransport ? localTransport.label : 'Chưa chọn'}</dd>
          </div>
          {analysisResult && (
            <div className="tm-ledger-row">
              <dt>Tổng quãng đường</dt>
              <dd>{analysisResult.totalDistanceKm.toFixed(1)} km</dd>
            </div>
          )}
        </dl>
      </div>

      {selectedPlaces.map((place, index) => (
        <div key={place.id} className="tm-analysis-place">
          <span className="tm-analysis-index">{index + 1}</span>
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-bold text-foreground">{place.name}</h3>
              <span className="shrink-0 text-xs font-bold text-primary">{place.bestTime}</span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">{place.description}</p>
            <p className="mt-1 flex gap-3 text-xs text-muted-foreground">
              <span>{place.durationHours} giờ</span>
              <span>{place.cost === 0 ? 'Miễn phí' : formatMoney(place.cost)}</span>
            </p>
          </div>
        </div>
      ))}

      {analysisResult && (
        <>
          <div className="tm-panel">
            <h2 className="tm-panel-title">Nhận xét &amp; Tối ưu lộ trình</h2>
            <p className="mt-2 text-xs leading-relaxed text-foreground/90">
              {analysisResult.routeExplanation}
            </p>
          </div>

          {analysisResult.days.length > 0 && (
            <div className="tm-panel">
              <h2 className="tm-panel-title">Kế hoạch theo ngày</h2>
              <div className="mt-2.5 space-y-2">
                {analysisResult.days.map((day) => (
                  <div
                    key={day.day}
                    className="rounded-lg border border-border bg-background/70 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-foreground">{day.title}</p>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-muted-foreground">
                        {day.startTime} · {day.totalDistanceKm.toFixed(1)} km
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {day.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="tm-panel">
            <h2 className="tm-panel-title">Dự toán chi phí</h2>
            <dl className="tm-cost-list">
              <div className="tm-cost-row">
                <dt>Tham quan &amp; dịch vụ</dt>
                <dd>
                  {formatVND(analysisResult.totalSummary.activityCostTotal.min)} –{' '}
                  {formatVND(analysisResult.totalSummary.activityCostTotal.max)}
                </dd>
              </div>
              <div className="tm-cost-row">
                <dt>Di chuyển nội đô</dt>
                <dd>
                  {formatVND(analysisResult.totalSummary.transportCostTotal.min)} –{' '}
                  {formatVND(analysisResult.totalSummary.transportCostTotal.max)}
                </dd>
              </div>
              <div className="tm-cost-row tm-cost-total">
                <dt>Tổng ước tính / người</dt>
                <dd>
                  {formatVND(analysisResult.totalSummary.grandTotal.min)} –{' '}
                  {formatVND(analysisResult.totalSummary.grandTotal.max)}
                </dd>
              </div>
            </dl>

            {analysisResult.stops.length > 0 && (
              <div className="mt-3 space-y-2 border-t border-border pt-2.5">
                {analysisResult.stops.map((stop, index) => (
                  <div
                    key={stop.placeId || `${stop.place}-${index}`}
                    className="rounded-lg bg-muted/45 px-2.5 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-foreground">
                        {stop.order}. {stop.place}
                      </span>
                      {stop.suggestedTimeSlot && (
                        <span className="text-[11px] text-muted-foreground">
                          Ngày {stop.day} · {stop.suggestedTimeSlot}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap justify-between gap-1 text-[11px] text-muted-foreground">
                      <span>
                        Chặng: {stop.transportFromPrevious.distanceKm.toFixed(1)} km
                      </span>
                      {stop.activityCost.entranceFee.max > 0 && (
                        <span>
                          Vé: {formatVND(stop.activityCost.entranceFee.min)}–
                          {formatVND(stop.activityCost.entranceFee.max)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {analysisResult.transportTips && (
            <div className="tm-panel">
              <h2 className="tm-panel-title">Mẹo di chuyển nội đô</h2>
              <p className="tm-tip-box mt-2">{analysisResult.transportTips}</p>
            </div>
          )}

          {analysisResult.recommendedBusRoutes &&
          analysisResult.recommendedBusRoutes.length > 0 ? (
            <div className="tm-panel">
              <h2 className="tm-panel-title mb-2">Chuyến xe VeXeViet đề xuất</h2>
              <RecommendedBusRoutesList routes={analysisResult.recommendedBusRoutes} />
            </div>
          ) : (
            <div className="tm-panel">
              <div className="space-y-2.5">
                <div>
                  <h2 className="tm-panel-title">Sẵn sàng đặt vé xe khách?</h2>
                  <p className="tm-panel-note">
                    So sánh nhà xe và đặt luôn cặp vé khứ hồi khớp lịch {dayCount} ngày trên VeXeViet.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={roundTripUrl} className="tm-btn tm-btn--primary tm-btn--sm flex-1">
                    <ArrowLeftRight size={13} aria-hidden="true" />
                    Tìm vé khứ hồi ({dayCount} ngày)
                  </Link>
                  <Link href={searchUrl} className="tm-btn tm-btn--quiet tm-btn--sm shrink-0">
                    <Bus size={13} aria-hidden="true" />
                    Một chiều
                  </Link>
                </div>
              </div>
            </div>
          )}

          {analysisResult.citations && analysisResult.citations.length > 0 && (
            <RagCitationsDisclosure citations={analysisResult.citations} />
          )}
        </>
      )}

      {routeDirections.length > 0 && (
        <div className="tm-panel tm-directions">
          <button
            type="button"
            onClick={onToggleDirectionsExpanded}
            className="tm-directions-toggle"
            aria-expanded={directionsExpanded}
          >
            <span className="tm-panel-title">Hướng dẫn từng chặng đường</span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
              {activeDayPlaces.length} chặng
              <ChevronDown
                className={cn('transition-transform', directionsExpanded && 'rotate-180')}
                size={16}
                aria-hidden="true"
              />
            </span>
          </button>

          {directionsExpanded && (
            <div className="tm-directions-body">
              <div className="tm-direction-start">
                <span className="tm-direction-badge">Đi</span>
                <div>
                  <p className="text-xs font-bold text-foreground">Xuất phát</p>
                  <p className="text-[11px] text-muted-foreground">{departurePoint.label}</p>
                </div>
              </div>

              {activeDayPlaces.map((place, stopIndex) => {
                const steps = routeDirections[stopIndex] ?? [];
                const expanded = expandedStopIndexes.includes(stopIndex);
                const legDistance = steps.reduce((total, step) => total + step.distance, 0);
                const speedKmh =
                  localTransport?.id === 'walk'
                    ? 5
                    : localTransport?.id === 'bus'
                      ? 20
                      : localTransport?.id === 'car4' || localTransport?.id === 'car7'
                        ? 28
                        : 24;
                const minutes = Math.max(3, Math.round((legDistance / 1000 / speedKmh) * 60));

                return (
                  <div key={place.id} className="tm-direction-item">
                    <button
                      type="button"
                      onClick={() => onToggleStopDetails(stopIndex)}
                      className="tm-direction-item-btn"
                      aria-expanded={expanded}
                    >
                      <span className="tm-direction-num">{stopIndex + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-foreground">{place.name}</span>
                          <span className="shrink-0 text-[11px] font-bold text-primary">
                            ~{minutes} phút
                          </span>
                        </span>
                        <span className="mt-1 flex flex-col gap-0.5">
                          {steps.slice(0, expanded ? 6 : 2).map((step) => (
                            <span
                              key={step.id}
                              onMouseEnter={() => onHoverDirectionStep(step.id)}
                              onMouseLeave={() => onHoverDirectionStep(null)}
                              className="tm-direction-step"
                            >
                              {step.instruction} {step.streetName}
                            </span>
                          ))}
                          {steps.length === 0 && (
                            <span className="tm-direction-step">
                              Đang cập nhật hướng dẫn đường phố
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

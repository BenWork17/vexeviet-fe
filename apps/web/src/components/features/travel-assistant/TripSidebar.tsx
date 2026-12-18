'use client';

import Link from 'next/link';
import {
  ArrowLeftRight,
  CalendarRange,
  Check,
  Compass,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { cn } from '@vexeviet/ui';
import type { PlannerTab } from './types';
import { resolveBusProvinceName } from './data/city-guides';
import { formatMoney } from './utils/itinerary-helpers';
import {
  buildBusSearchUrl,
  buildRoundTripBusSearchUrl,
  computeReturnDate,
  type TripPlannerController,
} from './hooks/useTripPlanner';
import { TripDiscoverTab } from './TripDiscoverTab';
import { TripItineraryTab } from './TripItineraryTab';
import { TripAnalysisResults } from './TripAnalysisResults';
import { TripRagAssistant } from './TripRagAssistant';

const PREFERENCE_PRESETS = [
  'Ẩm thực địa phương',
  'Tiết kiệm chi phí',
  'Gia đình có trẻ nhỏ',
  'Tránh đông & săn ảnh',
] as const;

interface TripSidebarProps {
  planner: TripPlannerController;
  origin?: string;
  destination?: string;
  departureDate?: string | null;
  onPlaceFocusedOnMap?: () => void;
}

export function TripSidebar({
  planner,
  origin,
  destination,
  departureDate,
  onPlaceFocusedOnMap,
}: TripSidebarProps) {
  const {
    guide,
    selectedIds,
    selectedPlaces,
    filteredPlaces,
    categoryFilter,
    setCategoryFilter,
    setHoveredPlaceId,
    activeTab,
    setActiveTab,
    selectedPlace,
    setSelectedPlace,
    userPreference,
    setUserPreference,
    placeCost,
    dayCount,
    activeDayIndex,
    routeDistance,
    departurePoint,
    clearSelectedPlaces,
    applyStarterItinerary,
    togglePlace,
    activeDayPlaces,
    selectedPlaceDayMeta,
    localTransport,
    transportError,
    landmarkError,
    departurePointError,
    analysisState,
    startAnalysis,
    analysisStepIndex,
    analysisResult,
    analysisMeta,
    routeDirections,
    directionsExpanded,
    setDirectionsExpanded,
    expandedStopIndexes,
    setExpandedStopIndexes,
    setActiveDirectionId,
  } = planner;

  const resolvedDestination = destination || guide.provinceName || guide.center;
  const bookingDestination = resolveBusProvinceName(resolvedDestination);
  const busSearchUrl = buildBusSearchUrl(origin, bookingDestination, departureDate);
  const roundTripBusSearchUrl = buildRoundTripBusSearchUrl(
    origin,
    bookingDestination,
    departureDate,
    dayCount,
  );
  const returnDate = computeReturnDate(departureDate, dayCount);

  const tabs: Array<{ id: PlannerTab; label: string; count?: number; hasDot?: boolean }> = [
    { id: 'discover', label: 'Khám phá', count: guide.places.length },
    { id: 'itinerary', label: 'Lịch trình', count: selectedPlaces.length },
    { id: 'ai', label: 'AI & Chi phí', hasDot: analysisState === 'complete' },
  ];

  const handleFocusPlace = (place: (typeof guide.places)[number]) => {
    setSelectedPlace(place);
    onPlaceFocusedOnMap?.();
  };

  return (
    <aside className="tm-rail" aria-label="Bảng lập lịch trình du lịch">
      {/* Sticky Segmented Tab Switcher */}
      <nav className="tm-rail-tabs" role="tablist" aria-label="Khu vực lập kế hoạch">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={cn('tm-rail-tab', isActive && 'is-active')}
            >
              {tab.id === 'discover' && <Compass size={15} aria-hidden="true" />}
              {tab.id === 'itinerary' && <CalendarRange size={15} aria-hidden="true" />}
              {tab.id === 'ai' && <Sparkles size={15} aria-hidden="true" />}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="tm-rail-tab-badge">{tab.count}</span>
              )}
              {tab.hasDot && <span className="tm-rail-tab-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </nav>

      {/* Scrollable Tab Body */}
      <div className="tm-rail-scroll">
        {activeTab === 'discover' && (
          <TripDiscoverTab
            key={guide.center}
            guide={guide}
            filteredPlaces={filteredPlaces}
            selectedIds={selectedIds}
            selectedPlaceId={selectedPlace?.id ?? null}
            selectedPlaceDayMeta={selectedPlaceDayMeta}
            categoryFilter={categoryFilter}
            onChangeCategoryFilter={setCategoryFilter}
            onSelectPlace={handleFocusPlace}
            onHoverPlace={setHoveredPlaceId}
            onTogglePlace={togglePlace}
            onApplyStarter={applyStarterItinerary}
            onClearAll={clearSelectedPlaces}
          />
        )}

        {activeTab === 'itinerary' && (
          <TripItineraryTab
            planner={planner}
            onFocusPlace={handleFocusPlace}
            onOpenDiscover={() => setActiveTab('discover')}
          />
        )}

        {activeTab === 'ai' && (
          <div className="tm-tab-stack">
            <section className="tm-panel tm-panel--ai" aria-labelledby="travel-analysis-title">
              <div className="tm-panel-head">
                <div>
                  <h2 id="travel-analysis-title" className="tm-panel-title flex items-center gap-1.5">
                    <Sparkles size={16} className="text-primary" aria-hidden="true" />
                    Phân tích lịch trình AI
                  </h2>
                  <p className="tm-panel-note">
                    Tối ưu thứ tự điểm, dự toán chi phí và trích dẫn nguồn VeXeViet RAG.
                  </p>
                </div>
              </div>

              <ul className="tm-checklist">
                <li className={localTransport ? 'is-done' : undefined}>
                  <Check size={14} aria-hidden="true" />
                  Phương tiện: <strong>{localTransport?.label ?? 'Chưa chọn'}</strong>
                </li>
                {transportError && (
                  <li className="tm-checklist-error" role="alert">
                    {transportError}
                  </li>
                )}
                <li className={selectedPlaces.length >= 2 ? 'is-done' : undefined}>
                  <Check size={14} aria-hidden="true" />
                  <strong>{selectedPlaces.length}</strong> địa điểm đã chọn (cần tối thiểu 2)
                </li>
                {landmarkError && (
                  <li className="tm-checklist-error" role="alert">
                    {landmarkError}
                  </li>
                )}
                <li className={departurePoint ? 'is-done' : undefined}>
                  <Check size={14} aria-hidden="true" />
                  Xuất phát: <strong>{departurePoint.name}</strong>
                </li>
                {departurePointError && (
                  <li className="tm-checklist-error" role="alert">
                    {departurePointError}
                  </li>
                )}
              </ul>

              <div className="mt-3 space-y-2">
                <label className="tm-field">
                  <span className="tm-field-label">Sở thích / Ghi chú cho AI (tuỳ chọn)</span>
                  <input
                    type="text"
                    value={userPreference}
                    onChange={(event) => setUserPreference(event.target.value)}
                    maxLength={200}
                    placeholder="VD: thích hải sản, đi cùng gia đình, tránh nắng gắt…"
                    className="tm-input"
                  />
                </label>

                <div className="flex flex-wrap gap-1.5">
                  {PREFERENCE_PRESETS.map((preset) => {
                    const active = userPreference.trim().toLowerCase() === preset.toLowerCase();
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setUserPreference(active ? '' : preset)}
                        aria-pressed={active}
                        className={cn('tm-preset-chip', active && 'is-active')}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={analysisState === 'loading'}
                onClick={startAnalysis}
                aria-busy={analysisState === 'loading'}
                className="tm-btn tm-btn--primary mt-3 w-full"
              >
                <Sparkles size={15} aria-hidden="true" />
                {analysisState === 'loading' ? 'Đang phân tích lộ trình…' : 'Phân tích lộ trình AI'}
              </button>
            </section>

            <TripAnalysisResults
              analysisState={analysisState}
              analysisStepIndex={analysisStepIndex}
              analysisResult={analysisResult}
              analysisMeta={analysisMeta}
              origin={origin}
              destination={resolvedDestination}
              departureDate={departureDate}
              dayCount={dayCount}
              localTransport={localTransport}
              selectedPlaces={selectedPlaces}
              activeDayPlaces={activeDayPlaces}
              departurePoint={departurePoint}
              routeDirections={routeDirections}
              directionsExpanded={directionsExpanded}
              onToggleDirectionsExpanded={() => setDirectionsExpanded((current) => !current)}
              expandedStopIndexes={expandedStopIndexes}
              onToggleStopDetails={(index) =>
                setExpandedStopIndexes((current) =>
                  current.includes(index)
                    ? current.filter((item) => item !== index)
                    : [...current, index],
                )
              }
              onHoverDirectionStep={setActiveDirectionId}
            />

            <TripRagAssistant
              origin={origin}
              destination={destination || guide.center}
              departureDate={departureDate}
            />
          </div>
        )}
      </div>

      {/* Persistent Sticky Bottom Trip Ledger & VeXeViet Bus Ticket CTA */}
      <div className="tm-rail-footer">
        <div className="tm-rail-ledger">
          <div className="tm-rail-ledger-item">
            <span>Dự kiến điểm đến</span>
            <strong>{formatMoney(placeCost)}</strong>
          </div>
          <div className="tm-rail-ledger-divider" aria-hidden="true" />
          <div className="tm-rail-ledger-item">
            <span>
              {dayCount} ngày · Ngày {activeDayIndex + 1}
            </span>
            <strong>
              {activeDayPlaces.length} điểm · {routeDistance.toFixed(1)} km
            </strong>
          </div>
          {activeTab !== 'ai' && (
            <button
              type="button"
              onClick={() => setActiveTab('ai')}
              className="tm-rail-ai-pill"
              title="Phân tích chi phí và tối ưu lộ trình bằng AI"
            >
              <Sparkles size={12} aria-hidden="true" />
              AI
            </button>
          )}
        </div>

        <div className="tm-rail-footer-actions">
          <Link
            href={busSearchUrl}
            className="tm-btn tm-btn--quiet tm-rail-oneway-btn"
            title={`Tìm vé một chiều ${origin ? `${origin} → ` : ''}${resolvedDestination}`}
          >
            <Ticket size={14} aria-hidden="true" />
            <span>Một chiều</span>
          </Link>
          <Link
            href={roundTripBusSearchUrl}
            className="tm-btn tm-btn--primary tm-rail-roundtrip-btn flex-1"
            title={`Tìm vé khứ hồi ${origin ? `${origin} ⇄ ` : ''}${resolvedDestination} (về ${returnDate})`}
          >
            <ArrowLeftRight size={14} aria-hidden="true" />
            <span>Tìm vé khứ hồi khớp lịch trình</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}

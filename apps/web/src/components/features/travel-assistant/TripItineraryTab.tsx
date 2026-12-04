'use client';

import type { CSSProperties } from 'react';
import {
  Bike,
  Bus,
  Car,
  Check,
  Footprints,
  GripVertical,
  LocateFixed,
  Minus,
  Plus,
} from 'lucide-react';
import { cn } from '@vexeviet/ui';
import { DAY_TIME_LIMIT_HOURS, MAX_TRIP_DAYS, type TravelPlace } from './types';
import { CITY_TRANSPORT_OPTIONS } from './data/city-guides';
import type { TripPlannerController } from './hooks/useTripPlanner';
import { TripSelectedPlacesSection } from './TripSelectedPlacesSection';

function TransportIcon({ id }: { id: string }) {
  switch (id) {
    case 'walk':
      return <Footprints size={16} aria-hidden="true" />;
    case 'motorbike':
      return <Bike size={16} aria-hidden="true" />;
    case 'bus':
      return <Bus size={16} aria-hidden="true" />;
    default:
      return <Car size={16} aria-hidden="true" />;
  }
}

interface TripItineraryTabProps {
  planner: TripPlannerController;
  onFocusPlace: (place: TravelPlace) => void;
  onOpenDiscover: () => void;
}

export function TripItineraryTab({
  planner,
  onFocusPlace,
  onOpenDiscover,
}: TripItineraryTabProps) {
  const {
    guide,
    selectedPlaces,
    activeDayIndex,
    setActiveDayIndex,
    routeDistance,
    departureQuery,
    setDepartureQuery,
    setDepartureError,
    departureLoading,
    departureSuggestions,
    updateDepartureMarker,
    useCurrentLocation,
    isLocating,
    departureError,
    departurePoint,
    dayCount,
    updateDayCount,
    dayRoutePreviews,
    autoDistributeSelectedPlaces,
    handlePlaceDrop,
    updateDayStartTime,
    draggedPlaceId,
    setDraggedPlaceId,
    togglePlace,
    activeDayPlaces,
    activeDayPreview,
    selectedPlaceDayMeta,
    expandedPlaceId,
    setExpandedPlaceId,
    selectedLocalTransportIndex,
    setSelectedLocalTransportIndex,
    resetAnalysis,
  } = planner;

  return (
    <div className="tm-tab-stack">
      {/* Departure Point Panel */}
      <section className="tm-panel" aria-labelledby="travel-departure-title">
        <div className="tm-panel-head">
          <div>
            <h2 id="travel-departure-title" className="tm-panel-title">
              Điểm xuất phát nội đô
            </h2>
            <p className="tm-panel-note">
              Khách sạn, bến xe hoặc vị trí hiện tại để tính lộ trình.
            </p>
          </div>
        </div>

        <label className="tm-field">
          <span className="tm-field-label">Tìm địa chỉ xuất phát</span>
          <input
            type="text"
            value={departureQuery}
            onChange={(event) => {
              setDepartureQuery(event.target.value);
              setDepartureError(null);
            }}
            placeholder="Nhập khách sạn, bến xe hoặc địa chỉ…"
            className="tm-input"
          />
        </label>

        {departureLoading && (
          <p className="tm-inline-status" role="status" aria-live="polite">
            Đang tìm địa chỉ…
          </p>
        )}

        {departureSuggestions.length > 0 && (
          <div className="tm-suggestions">
            {departureSuggestions.map((suggestion) => (
              <button
                key={suggestion.place_id}
                type="button"
                onClick={() =>
                  updateDepartureMarker(
                    Number(suggestion.lat),
                    Number(suggestion.lon),
                    suggestion.display_name,
                  )
                }
                className="tm-suggestion-item"
              >
                {suggestion.display_name}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={isLocating}
          className="tm-btn tm-btn--quiet mt-2.5 w-full"
        >
          <LocateFixed size={15} className={cn(isLocating && 'animate-spin')} aria-hidden="true" />
          {isLocating ? 'Đang lấy vị trí…' : 'Dùng vị trí GPS hiện tại'}
        </button>

        {departureError && (
          <p className="tm-error" role="alert">
            {departureError}
          </p>
        )}
        <p className="tm-current-point">Đang xuất phát từ: {departurePoint.label}</p>
      </section>

      {/* Day-by-Day Drag & Drop Scheduler */}
      <section className="tm-panel" aria-labelledby="travel-days-title">
        <div className="tm-panel-head">
          <div>
            <h2 id="travel-days-title" className="tm-panel-title">
              Lịch trình theo ngày
            </h2>
            <p className="tm-panel-note">
              {dayCount} ngày · tối đa {DAY_TIME_LIMIT_HOURS}h/ngày
            </p>
          </div>

          <div className="tm-stepper" role="group" aria-label="Số ngày du lịch">
            <button
              type="button"
              onClick={() => updateDayCount(dayCount - 1)}
              disabled={dayCount <= 1}
              aria-label="Giảm số ngày"
            >
              <Minus size={15} aria-hidden="true" />
            </button>
            <span aria-live="polite">{dayCount}</span>
            <button
              type="button"
              onClick={() => updateDayCount(dayCount + 1)}
              disabled={dayCount >= MAX_TRIP_DAYS}
              aria-label="Tăng số ngày"
            >
              <Plus size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="tm-day-tabs">
          {dayRoutePreviews.map((day) => {
            const active = activeDayIndex === day.day - 1;
            return (
              <button
                key={day.day}
                type="button"
                onClick={() => setActiveDayIndex(day.day - 1)}
                aria-pressed={active}
                className={cn('tm-day-tab', active && 'is-active')}
                style={{ '--tm-day-color': day.color } as CSSProperties}
              >
                <span className="tm-day-tab-name">
                  <span
                    className="tm-day-dot"
                    style={{ backgroundColor: day.color }}
                    aria-hidden="true"
                  />
                  Ngày {day.day}
                </span>
                <span
                  className={cn(
                    'tm-day-tab-meta',
                    day.totalHours > DAY_TIME_LIMIT_HOURS && 'is-over',
                  )}
                >
                  {day.places.length} điểm · {day.totalHours.toFixed(1)}h
                </span>
              </button>
            );
          })}
        </div>

        <div className="tm-day-toolbar">
          <button
            type="button"
            onClick={autoDistributeSelectedPlaces}
            disabled={selectedPlaces.length === 0}
            className="tm-btn tm-btn--quiet tm-btn--sm"
          >
            Chia đều theo ngày
          </button>
          <button
            type="button"
            onClick={onOpenDiscover}
            className="tm-btn tm-btn--teal-soft tm-btn--sm"
          >
            <Plus size={14} aria-hidden="true" />
            Thêm điểm
          </button>
        </div>

        <div className="tm-day-list">
          {dayRoutePreviews.map((day) => {
            const isActiveDay = activeDayIndex === day.day - 1;
            return (
              <div
                key={`day-plan-${day.day}`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => handlePlaceDrop(day.day - 1)}
                className={cn('tm-day-card', isActiveDay && 'is-active')}
                style={{ '--tm-day-color': day.color } as CSSProperties}
              >
                <div className="tm-day-card-head">
                  <button
                    type="button"
                    onClick={() => setActiveDayIndex(day.day - 1)}
                    className="tm-day-select"
                  >
                    <span className="tm-day-name">
                      <span
                        className="tm-day-dot"
                        style={{ backgroundColor: day.color }}
                        aria-hidden="true"
                      />
                      Ngày {day.day}
                    </span>
                    <span className="tm-day-meta">
                      {day.distanceKm.toFixed(1)} km · {day.visitHours.toFixed(1)}h chơi ·{' '}
                      {day.travelHours.toFixed(1)}h đi
                    </span>
                  </button>
                  <span
                    className={cn(
                      'tm-hours-pill',
                      day.totalHours > DAY_TIME_LIMIT_HOURS && 'is-over',
                    )}
                  >
                    {day.totalHours.toFixed(1)}h
                  </span>
                </div>

                <label className="tm-time-row">
                  <span>Giờ xuất phát</span>
                  <input
                    type="time"
                    value={day.startTime}
                    onChange={(event) => updateDayStartTime(day.day - 1, event.target.value)}
                    className="tm-time-input"
                  />
                </label>

                <div className="tm-stop-list">
                  {day.places.length === 0 ? (
                    <p className="tm-empty-row">Kéo địa điểm vào ngày này hoặc bấm Thêm điểm</p>
                  ) : (
                    day.places.map((place, index) => (
                      <div
                        key={`${day.day}-${place.id}`}
                        draggable
                        onDragStart={() => setDraggedPlaceId(place.id)}
                        onDragEnd={() => setDraggedPlaceId(null)}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => {
                          event.stopPropagation();
                          handlePlaceDrop(day.day - 1, index);
                        }}
                        className={cn('tm-stop-row', draggedPlaceId === place.id && 'is-dragging')}
                      >
                        <GripVertical size={13} className="tm-stop-grip" aria-hidden="true" />
                        <span className="tm-stop-num" style={{ backgroundColor: day.color }}>
                          {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => onFocusPlace(place)}
                          className="tm-stop-copy"
                        >
                          <span className="tm-stop-title">{place.name}</span>
                          <span className="tm-stop-sub">
                            {place.durationHours}h · {place.bestTime}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePlace(place.id)}
                          className="tm-icon-btn tm-icon-btn--xs tm-icon-btn--danger"
                          aria-label={`Bỏ ${place.name} khỏi lịch`}
                        >
                          <Minus size={14} aria-hidden="true" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="tm-day-summary">
          <div>
            <h3>
              {activeDayPlaces.length > 0
                ? `Ngày ${activeDayIndex + 1}: ${activeDayPlaces.length} điểm dừng`
                : 'Chưa có địa điểm'}
            </h3>
            <p>Quãng đường khứ hồi ~{routeDistance.toFixed(1)} km</p>
          </div>
          <dl className="tm-metrics">
            <div>
              <dt>Tham quan</dt>
              <dd>{activeDayPreview?.visitHours.toFixed(1) ?? '0.0'}h</dd>
            </div>
            <div>
              <dt>Di chuyển</dt>
              <dd>{activeDayPreview?.travelHours.toFixed(1) ?? '0.0'}h</dd>
            </div>
            <div>
              <dt>Tổng</dt>
              <dd
                className={cn(
                  (activeDayPreview?.totalHours ?? 0) > DAY_TIME_LIMIT_HOURS && 'is-over',
                )}
              >
                {activeDayPreview?.totalHours.toFixed(1) ?? '0.0'}h
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Local Transport Selector */}
      <section className="tm-panel" aria-labelledby="travel-transport-title">
        <div className="tm-panel-head">
          <div>
            <h2 id="travel-transport-title" className="tm-panel-title">
              Phương tiện trong thành phố
            </h2>
            <p className="tm-panel-note">Dùng để tính thời gian di chuyển &amp; chi phí nội đô.</p>
          </div>
        </div>

        <div className="tm-transport-grid">
          {CITY_TRANSPORT_OPTIONS.map((item, index) => {
            const selected = selectedLocalTransportIndex === index;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedLocalTransportIndex(index);
                  resetAnalysis();
                }}
                aria-pressed={selected}
                className={cn('tm-transport-card', selected && 'is-selected')}
              >
                <span className="tm-transport-icon">
                  <TransportIcon id={item.id} />
                </span>
                <span className="tm-transport-copy">
                  <span className="tm-transport-name">{item.label}</span>
                  <span className="tm-transport-note">{item.note}</span>
                </span>
                {selected && <Check size={15} className="tm-transport-check" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Expandable Selected Place Cards */}
      <TripSelectedPlacesSection
        centerName={guide.center}
        selectedPlaces={selectedPlaces}
        selectedPlaceDayMeta={selectedPlaceDayMeta}
        activeDayIndex={activeDayIndex}
        expandedPlaceId={expandedPlaceId}
        onToggleExpand={(placeId) =>
          setExpandedPlaceId((current) => (current === placeId ? null : placeId))
        }
        onTogglePlace={togglePlace}
        onFocusPlace={onFocusPlace}
      />
    </div>
  );
}

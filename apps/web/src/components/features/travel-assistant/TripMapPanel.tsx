'use client';

import { useCallback, useEffect, useMemo, useState, type CSSProperties, type MutableRefObject, type ReactNode } from 'react';
import {
  Map as MapIcon,
  Mountain,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Route as RouteIcon,
  Satellite,
  SkipForward,
  Sparkles,
  SunMedium,
} from 'lucide-react';
import { cn } from '@vexeviet/ui';
import {
  Map as MapView,
  MapMarker,
  MapPopup,
  MapRoute,
  MarkerContent,
  MarkerLabel,
  MarkerTooltip,
} from '@/components/ui/map';
import {
  DEFAULT_DAY_ROUTE_COLOR,
  type CityGuide,
  type DayRoutePreview,
  type DeparturePoint,
  type PlaceCategory,
  type RouteSimulationStatus,
  type TravelPlace,
} from './types';
import {
  CATEGORY_ORDER,
  CATEGORY_THEMES,
  MAP_BASEMAP_OPTIONS,
  getBasemapById,
  type MapStyleId,
} from './data/map-styles';
import { formatMoney, getPlaceRating } from './utils/itinerary-helpers';
import {
  CategoryIcon,
  LandmarkImage,
  MapHudControls,
  MapStyleErrorGuard,
  MapViewportSync,
  SimulatedDayRoute,
  type MapColors,
} from './TripMapPrimitives';

interface TripMapPanelProps {
  origin: string;
  destination: string;
  guide: CityGuide;
  mapFocusCenter: { lat: number; lng: number };
  mapFocusZoom: number;
  selectedPlace: TravelPlace | null;
  onSelectPlace: (place: TravelPlace | null) => void;
  hoveredPlaceId: string | null;
  onHoverPlace: (placeId: string | null) => void;
  categoryFilter: PlaceCategory | 'all';
  onChangeCategoryFilter: (category: PlaceCategory | 'all') => void;
  selectedPlaceDetail: ReactNode;
  compactMap: boolean;
  mapColors: MapColors | null;
  activeDayColor: string;
  activeDirectionLngLat: Array<[number, number]>;
  roadRouteLngLat: Array<[number, number]>;
  canSimulateRoute: boolean;
  getSimulationProgress: () => number;
  subscribeSimulationProgress: (listener: (progress: number) => void) => () => void;
  departurePoint: DeparturePoint;
  selectedIds: string[];
  selectedPlaceDayMeta: Map<string, { day: number; color: string; order: number }>;
  activeSimulationPlace: TravelPlace | null;
  dayRoutePreviews: DayRoutePreview[];
  activeDayIndex: number;
  onSelectSimulationDay: (dayIndex: number) => void;
  routeSimulationStatus: RouteSimulationStatus;
  onToggleRouteSimulation: () => void;
  onResetRouteSimulation: () => void;
  onSkipToNextSimulationStop: () => void;
  onApplyStarterItinerary: () => void;
  onLocateUser: () => void;
  isLocating: boolean;
  routeDistance: number;
  routeLoading: boolean;
  routeError: string | null;
  hasSimulationProgress: boolean;
  isSimulationComplete: boolean;
  routeSimulationSpeed: 1 | 2;
  onChangeSimulationSpeed: (speed: 1 | 2) => void;
  routeSimulationBarRef: MutableRefObject<HTMLSpanElement | null>;
  activeDayPlaces: TravelPlace[];
}

function BasemapIcon({ id }: { id: MapStyleId }) {
  if (id === 'terrain') return <Mountain size={14} aria-hidden="true" />;
  if (id === 'satellite') return <Satellite size={14} aria-hidden="true" />;
  return <MapIcon size={14} aria-hidden="true" />;
}

export function TripMapPanel({
  origin,
  destination,
  guide,
  mapFocusCenter,
  mapFocusZoom,
  selectedPlace,
  onSelectPlace,
  hoveredPlaceId,
  onHoverPlace,
  categoryFilter,
  onChangeCategoryFilter,
  selectedPlaceDetail,
  compactMap,
  mapColors,
  activeDayColor,
  activeDirectionLngLat,
  roadRouteLngLat,
  canSimulateRoute,
  getSimulationProgress,
  subscribeSimulationProgress,
  departurePoint,
  selectedIds,
  selectedPlaceDayMeta,
  activeSimulationPlace,
  dayRoutePreviews,
  activeDayIndex,
  onSelectSimulationDay,
  routeSimulationStatus,
  onToggleRouteSimulation,
  onResetRouteSimulation,
  onSkipToNextSimulationStop,
  onApplyStarterItinerary,
  onLocateUser,
  isLocating,
  routeDistance,
  routeLoading,
  routeError,
  hasSimulationProgress,
  isSimulationComplete,
  routeSimulationSpeed,
  onChangeSimulationSpeed,
  routeSimulationBarRef,
  activeDayPlaces,
}: TripMapPanelProps) {
  const [mapStyleId, setMapStyleId] = useState<MapStyleId>('vivid');
  const [useFallbackStyle, setUseFallbackStyle] = useState(false);
  const [is3D, setIs3D] = useState(false);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);

  // Reset selected-only filter when switching destination city
  useEffect(() => {
    setShowSelectedOnly(false);
  }, [guide.center]);

  const activeBasemap = useMemo(() => getBasemapById(mapStyleId), [mapStyleId]);

  const displayedPlaces = useMemo(() => {
    if (!showSelectedOnly) return guide.places;
    const selectedSet = new Set(selectedIds);
    return guide.places.filter(
      (place) => selectedSet.has(place.id) || selectedPlace?.id === place.id,
    );
  }, [guide.places, selectedIds, selectedPlace?.id, showSelectedOnly]);

  const isDenseMap = displayedPlaces.length > 20;

  const resolvedMapStyles = useMemo(() => {
    const chosen =
      useFallbackStyle && activeBasemap.fallbackStyle
        ? activeBasemap.fallbackStyle
        : activeBasemap.style;
    // Pass colorful style for BOTH light and dark themes so OS dark mode never
    // reverts the map to monochrome dark-matter.
    return { light: chosen, dark: chosen };
  }, [activeBasemap, useFallbackStyle]);

  const handleSelectBasemap = useCallback((nextId: MapStyleId) => {
    setMapStyleId(nextId);
    setUseFallbackStyle(false);
  }, []);

  const handleStyleFallback = useCallback(() => {
    setUseFallbackStyle(true);
  }, []);

  const boundsPoints = useMemo(() => {
    const points: Array<{ lat: number; lng: number }> = [departurePoint];
    guide.places.forEach((place) => points.push({ lat: place.lat, lng: place.lng }));
    return points;
  }, [departurePoint, guide.places]);

  const presentCategories = useMemo(() => {
    const counts = new Map<PlaceCategory, number>();
    guide.places.forEach((place) => {
      counts.set(place.category, (counts.get(place.category) ?? 0) + 1);
    });
    return CATEGORY_ORDER.filter((cat) => (counts.get(cat) ?? 0) > 0).map((cat) => ({
      theme: CATEGORY_THEMES[cat],
      count: counts.get(cat) ?? 0,
    }));
  }, [guide.places]);

  const activeRouteColor = activeDayColor || DEFAULT_DAY_ROUTE_COLOR;
  const activeProgressColor = mapColors?.progress || '#0D9488';

  return (
    <div className="tm-map-column">
      <div
        className={cn(
          'tm-map-frame',
          activeBasemap.isDarkBackdrop && 'is-satellite-backdrop',
        )}
      >
        <MapView
          center={[mapFocusCenter.lng, mapFocusCenter.lat]}
          zoom={mapFocusZoom}
          styles={resolvedMapStyles}
          attributionControl={{ compact: true }}
          className="tm-map-canvas"
        >
          <MapStyleErrorGuard styleKey={mapStyleId} onStyleFallback={handleStyleFallback} />

          <MapViewportSync
            center={mapFocusCenter}
            zoom={mapFocusZoom}
            boundsPoints={boundsPoints}
            fitTrigger={fitTrigger}
            focusedPlace={selectedPlace ? { lat: selectedPlace.lat, lng: selectedPlace.lng } : null}
          />

          <MapHudControls
            is3D={is3D}
            onToggle3D={() => setIs3D((prev) => !prev)}
            onFitBounds={() => setFitTrigger((count) => count + 1)}
            onLocateUser={onLocateUser}
            isLocating={isLocating}
          />

          {/* Highlighted hovered direction segment from Turn-by-Turn list */}
          {activeDirectionLngLat.length > 1 && (
            <MapRoute
              id="active-direction"
              coordinates={activeDirectionLngLat}
              color="#0D9488"
              width={7}
              opacity={0.95}
              interactive={false}
            />
          )}

          {/* Multi-layer glowing route polyline */}
          {roadRouteLngLat.length > 1 && (
            <SimulatedDayRoute
              coordinates={roadRouteLngLat}
              routeColor={activeRouteColor}
              progressColor={activeProgressColor}
              canSimulateRoute={canSimulateRoute}
              getProgress={getSimulationProgress}
              subscribeProgress={subscribeSimulationProgress}
            />
          )}

          {/* Departure / Bus Hub Origin Marker */}
          <MapMarker longitude={departurePoint.lng} latitude={departurePoint.lat} anchor="center">
            <MarkerContent className="tm-departure-pin">
              <span className="tm-departure-pulse" aria-hidden="true" />
              <span className="tm-departure-core">
                <Navigation size={13} aria-hidden="true" />
              </span>
            </MarkerContent>
            <MarkerLabel className="tm-departure-label" position="top">
              Điểm xuất phát
            </MarkerLabel>
          </MapMarker>

          {/* Color-coded Category Landmark Markers */}
          {displayedPlaces.map((place) => {
            const selected = selectedIds.includes(place.id);
            const dayMeta = selectedPlaceDayMeta.get(place.id);
            const catTheme = CATEGORY_THEMES[place.category];
            const simulationActive = activeSimulationPlace?.id === place.id;
            const isHovered = hoveredPlaceId === place.id;
            const isFocused = selectedPlace?.id === place.id;
            const isDimmed = categoryFilter !== 'all' && place.category !== categoryFilter;

            return (
              <MapMarker
                key={place.id}
                longitude={place.lng}
                latitude={place.lat}
                anchor="center"
                onMouseEnter={() => onHoverPlace(place.id)}
                onMouseLeave={() => onHoverPlace(null)}
              >
                <MarkerContent className="tm-pin-anchor">
                  <button
                    type="button"
                    onClick={() => onSelectPlace(place)}
                    aria-label={`${place.name} (${catTheme.shortLabel})${selected ? ' — đã thêm vào lịch' : ''}`}
                    className={cn(
                      'tm-pin',
                      isDenseMap && 'is-dense',
                      selected && 'is-selected',
                      simulationActive && 'is-simulating',
                      isHovered && 'is-hovered',
                      (isHovered || isFocused) && 'is-highlighted',
                      isDimmed && 'is-dimmed',
                    )}
                    style={
                      {
                        '--tm-pin-color': catTheme.color,
                        '--tm-pin-gradient': catTheme.gradient,
                        '--tm-day-color': dayMeta?.color ?? catTheme.color,
                      } as CSSProperties
                    }
                  >
                    <span className="tm-pin-badge" aria-hidden="true">
                      {dayMeta ? (
                        <span className="tm-pin-order">{dayMeta.order}</span>
                      ) : (
                        <CategoryIcon category={place.category} size={isDenseMap ? 12 : 14} />
                      )}
                    </span>
                    {dayMeta && (
                      <span
                        className="tm-pin-cat-dot"
                        style={{ backgroundColor: catTheme.color }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="tm-pin-label">{place.name}</span>
                  </button>
                </MarkerContent>

                {!compactMap && selectedPlace?.id !== place.id && (
                  <MarkerTooltip offset={28} className="tm-hover-tooltip">
                    <div className="tm-tooltip-card">
                      <div className="tm-tooltip-thumb">
                        <LandmarkImage
                          name={place.name}
                          wikiSlug={place.wikiSlug}
                          imageUrl={place.imageUrl}
                          category={place.category}
                        />
                      </div>
                      <div className="tm-tooltip-body">
                        <span
                          className="tm-tooltip-cat"
                          style={{
                            backgroundColor: catTheme.softBg,
                            color: catTheme.textColor,
                            borderColor: catTheme.softBorder,
                          }}
                        >
                          {catTheme.shortLabel}
                        </span>
                        <p className="tm-tooltip-name">{place.name}</p>
                        <p className="tm-tooltip-meta">
                          ★ {getPlaceRating(place)} · {place.bestTime} ·{' '}
                          {place.cost === 0 ? 'Miễn phí' : formatMoney(place.cost)}
                        </p>
                      </div>
                    </div>
                  </MarkerTooltip>
                )}
              </MapMarker>
            );
          })}

          {/* Rich Click Popup */}
          {selectedPlace && !compactMap && (
            <MapPopup
              longitude={selectedPlace.lng}
              latitude={selectedPlace.lat}
              offset={22}
              anchor="bottom"
              closeOnClick={false}
              onClose={() => onSelectPlace(null)}
              className="tm-place-popup"
            >
              {selectedPlaceDetail}
            </MapPopup>
          )}
        </MapView>

        {/* TOP-LEFT GLASS ROUTE & SEASON BADGE */}
        <div className="tm-hud-card tm-hud-route-badge">
          <div className="tm-hud-route-top">
            <span className="tm-hud-route-dot" style={{ backgroundColor: guide.accentColor || '#F97316' }} aria-hidden="true" />
            <p className="tm-hud-route-title">
              {origin || 'Xuất phát'} → {destination || guide.center}
            </p>
          </div>
          <div className="tm-hud-route-pills">
            {guide.avgTemp && (
              <span className="tm-hud-pill tm-hud-pill--warm">
                <SunMedium size={12} aria-hidden="true" />
                {guide.avgTemp}
              </span>
            )}
            <span className="tm-hud-pill">
              <RouteIcon size={12} aria-hidden="true" />
              {selectedIds.length} điểm · {routeDistance.toFixed(1)} km
            </span>
          </div>
        </div>

        {/* TOP-CENTER / RIGHT GLASS BASEMAP STYLE SWITCHER */}
        <div
          className="tm-hud-basemap-switcher"
          role="group"
          aria-label="Chọn kiểu bản đồ màu"
        >
          {MAP_BASEMAP_OPTIONS.map((option) => {
            const active = mapStyleId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => handleSelectBasemap(option.id)}
                aria-pressed={active}
                title={option.description}
                className={cn('tm-basemap-btn', active && 'is-active')}
              >
                <BasemapIcon id={option.id} />
                <span>{option.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* ROUTE LOADING / FALLBACK STATUS TOAST */}
        {(routeLoading || routeError) && activeDayPlaces.length > 0 && (
          <div className="tm-hud-card tm-hud-status" role="status">
            {routeLoading ? 'Đang dựng tuyến đường thực tế…' : routeError}
          </div>
        )}

        {/* BOTTOM-LEFT GLASS ROUTE SIMULATION DECK */}
        <div className="tm-hud-card tm-hud-sim">
          <div className="tm-sim-header">
            <div className="tm-sim-days" role="tablist" aria-label="Chọn ngày mô phỏng">
              {dayRoutePreviews.map((day) => {
                const isActive = activeDayIndex === day.day - 1;
                return (
                  <button
                    key={`simulation-day-${day.day}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectSimulationDay(day.day - 1)}
                    className={cn('tm-sim-day-pill', isActive && 'is-active')}
                    style={{ '--tm-day-color': day.color } as CSSProperties}
                  >
                    <span className="tm-day-dot" style={{ backgroundColor: day.color }} aria-hidden="true" />
                    Ngày {day.day}
                    <span className="tm-sim-day-count">({day.places.length})</span>
                  </button>
                );
              })}
            </div>
            {activeDayPlaces.length === 0 && (
              <button
                type="button"
                onClick={onApplyStarterItinerary}
                className="tm-quick-seed-btn"
              >
                <Sparkles size={13} aria-hidden="true" />
                Gợi ý 3 điểm
              </button>
            )}
          </div>

          <div className="tm-sim-controls">
            <button
              type="button"
              onClick={onToggleRouteSimulation}
              disabled={!canSimulateRoute}
              className="tm-btn tm-btn--primary tm-sim-play"
              aria-label={routeSimulationStatus === 'playing' ? 'Tạm dừng đi thử lộ trình' : 'Đi thử lộ trình'}
            >
              {routeSimulationStatus === 'playing' ? (
                <Pause size={15} aria-hidden="true" />
              ) : (
                <Play size={15} aria-hidden="true" />
              )}
              <span>
                {routeLoading
                  ? 'Đang dựng đường…'
                  : routeSimulationStatus === 'playing'
                    ? 'Tạm dừng'
                    : 'Đi thử lộ trình'}
              </span>
            </button>

            <button
              type="button"
              onClick={onResetRouteSimulation}
              disabled={!canSimulateRoute || !hasSimulationProgress}
              className="tm-icon-btn"
              aria-label="Chạy lại lộ trình"
              title="Chạy lại"
            >
              <RotateCcw size={15} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onSkipToNextSimulationStop}
              disabled={!canSimulateRoute || isSimulationComplete}
              className="tm-icon-btn"
              aria-label="Tới điểm tiếp theo"
              title="Điểm tiếp theo"
            >
              <SkipForward size={15} aria-hidden="true" />
            </button>

            <div className="tm-speed-group" role="group" aria-label="Tốc độ mô phỏng">
              {([1, 2] as const).map((speed) => {
                const isActiveSpeed = routeSimulationSpeed === speed;
                return (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => onChangeSimulationSpeed(speed)}
                    aria-pressed={isActiveSpeed}
                    className={cn('tm-speed-btn', isActiveSpeed && 'is-active')}
                  >
                    {speed}x
                  </button>
                );
              })}
            </div>
          </div>

          {activeSimulationPlace && hasSimulationProgress && (
            <p className="tm-sim-current" role="status">
              Đang tới: <strong>{activeSimulationPlace.name}</strong>
            </p>
          )}

          <div className="tm-sim-progress" aria-hidden="true">
            <span
              ref={routeSimulationBarRef}
              style={{ background: `linear-gradient(90deg, ${activeRouteColor}, ${activeProgressColor})` }}
            />
          </div>
        </div>

        {/* BOTTOM-RIGHT INTERACTIVE CATEGORY LEGEND & PIN SCOPE TOGGLE */}
        <div className="tm-hud-card tm-hud-legend" aria-label="Chú giải màu sắc địa điểm">
          <div className="tm-legend-scope" role="group" aria-label="Phạm vi hiển thị ghim trên bản đồ">
            <button
              type="button"
              onClick={() => {
                setShowSelectedOnly(false);
                onChangeCategoryFilter('all');
              }}
              aria-pressed={!showSelectedOnly && categoryFilter === 'all'}
              className={cn(
                'tm-legend-chip tm-legend-chip--scope',
                !showSelectedOnly && categoryFilter === 'all' && 'is-active',
              )}
              data-testid="map-pins-all-btn"
            >
              Tất cả ({guide.places.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSelectedOnly((prev) => !prev);
                onChangeCategoryFilter('all');
              }}
              aria-pressed={showSelectedOnly}
              className={cn(
                'tm-legend-chip tm-legend-chip--scope',
                showSelectedOnly && 'is-active-itinerary',
              )}
              data-testid="map-pins-selected-only-btn"
              title="Thu gọn bản đồ chỉ hiển thị các điểm đã thêm vào lịch trình"
            >
              Chỉ lịch trình ({selectedIds.length})
            </button>
          </div>
          {!showSelectedOnly &&
            presentCategories.map(({ theme, count }) => {
              const active = categoryFilter === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onChangeCategoryFilter(active ? 'all' : theme.id)}
                  aria-pressed={active}
                  className={cn('tm-legend-chip', active && 'is-active')}
                  style={{ '--tm-cat-color': theme.color } as CSSProperties}
                >
                  <span
                    className="tm-legend-dot"
                    style={{ backgroundColor: theme.color }}
                    aria-hidden="true"
                  />
                  <span>{theme.shortLabel}</span>
                  <span className="tm-legend-count">{count}</span>
                </button>
              );
            })}
        </div>

        {/* MOBILE BOTTOM SHEET PLACE DETAIL */}
        {compactMap && selectedPlaceDetail && (
          <div className="tm-place-sheet">{selectedPlaceDetail}</div>
        )}
      </div>
    </div>
  );
}

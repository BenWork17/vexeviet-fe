'use client';

import { useState } from 'react';
import { ListChecks, Map as MapIcon } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import type { TripPlannerProps } from './types';
import { resolveBusProvinceName } from './data/city-guides';
import { useTripPlanner } from './hooks/useTripPlanner';
import { TripPlaceModal } from './TripPlaceModal';
import { TripSidebar } from './TripSidebar';
import { TripMapPanel } from './TripMapPanel';
import { TripMatchedRoutesStrip } from './TripMatchedRoutesStrip';

export type { TripPlannerProps };

export function TripPlanner({
  origin,
  destination,
  departureDate,
  routes,
  controls,
  className,
}: TripPlannerProps) {
  const planner = useTripPlanner(destination, departureDate, origin);
  const [mobileView, setMobileView] = useState<'map' | 'planner'>('map');

  const assignedDay = planner.selectedPlace
    ? planner.selectedPlaceDayMeta.get(planner.selectedPlace.id)?.day
    : undefined;

  const selectedPlaceDetail = planner.selectedPlace ? (
    <TripPlaceModal
      key={planner.selectedPlace.id}
      place={planner.selectedPlace}
      selected={planner.selectedIds.includes(planner.selectedPlace.id)}
      assignedDay={assignedDay}
      dayCount={planner.dayCount}
      activeDayIndex={planner.activeDayIndex}
      selectedActivities={
        planner.selectedActivitiesByPlace[planner.selectedPlace.id] ?? []
      }
      onClose={() => planner.setSelectedPlace(null)}
      onToggleActivity={planner.togglePlaceActivity}
      onAddPlace={planner.addPlaceToTrip}
      onRemovePlace={planner.togglePlace}
    />
  ) : null;

  return (
    <section className={cn('tm-shell', className)}>
      <div className="tm-shell-inner">
        {controls ? <header className="tm-hero-wrap">{controls}</header> : null}

        {routes.length > 0 && (
          <TripMatchedRoutesStrip
            routes={routes}
            origin={origin}
            destination={resolveBusProvinceName(destination)}
            departureDate={departureDate}
            dayCount={planner.dayCount}
          />
        )}

        {/* Mobile View Switcher: cleanly flip between Full Map and Full Planner */}
        <div className="tm-mobile-switcher" role="tablist" aria-label="Chế độ xem trên di động">
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'map'}
            onClick={() => setMobileView('map')}
            className={cn('tm-mobile-tab', mobileView === 'map' && 'is-active')}
          >
            <MapIcon size={16} aria-hidden="true" />
            <span>Bản đồ màu</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'planner'}
            onClick={() => setMobileView('planner')}
            className={cn('tm-mobile-tab', mobileView === 'planner' && 'is-active')}
          >
            <ListChecks size={16} aria-hidden="true" />
            <span>Lịch trình ({planner.selectedPlaces.length})</span>
          </button>
        </div>

        <div
          className={cn(
            'tm-workspace',
            mobileView === 'map' ? 'is-mobile-map' : 'is-mobile-planner',
          )}
        >
          <TripSidebar
            planner={planner}
            origin={origin}
            destination={destination}
            departureDate={departureDate}
            onPlaceFocusedOnMap={() => setMobileView('map')}
          />

          <TripMapPanel
            origin={origin}
            destination={destination}
            guide={planner.guide}
            mapFocusCenter={planner.mapFocusCenter}
            mapFocusZoom={planner.mapFocusZoom}
            selectedPlace={planner.selectedPlace}
            onSelectPlace={planner.setSelectedPlace}
            hoveredPlaceId={planner.hoveredPlaceId}
            onHoverPlace={planner.setHoveredPlaceId}
            categoryFilter={planner.categoryFilter}
            onChangeCategoryFilter={planner.setCategoryFilter}
            selectedPlaceDetail={selectedPlaceDetail}
            compactMap={planner.compactMap}
            mapColors={planner.mapColors}
            activeDayColor={planner.activeDayColor}
            activeDirectionLngLat={planner.activeDirectionLngLat}
            roadRouteLngLat={planner.roadRouteLngLat}
            canSimulateRoute={planner.canSimulateRoute}
            getSimulationProgress={planner.getSimulationProgress}
            subscribeSimulationProgress={planner.subscribeSimulationProgress}
            departurePoint={planner.departurePoint}
            selectedIds={planner.selectedIds}
            selectedPlaceDayMeta={planner.selectedPlaceDayMeta}
            activeSimulationPlace={planner.activeSimulationPlace}
            dayRoutePreviews={planner.dayRoutePreviews}
            activeDayIndex={planner.activeDayIndex}
            onSelectSimulationDay={(dayIndex) => {
              planner.setActiveDayIndex(dayIndex);
              planner.resetRouteSimulation();
            }}
            routeSimulationStatus={planner.routeSimulationStatus}
            onToggleRouteSimulation={planner.toggleRouteSimulation}
            onResetRouteSimulation={planner.resetRouteSimulation}
            onSkipToNextSimulationStop={planner.skipToNextSimulationStop}
            onApplyStarterItinerary={planner.applyStarterItinerary}
            onLocateUser={planner.useCurrentLocation}
            isLocating={planner.isLocating}
            routeDistance={planner.routeDistance}
            routeLoading={planner.routeLoading}
            routeError={planner.routeError}
            hasSimulationProgress={planner.hasSimulationProgress}
            isSimulationComplete={planner.isSimulationComplete}
            routeSimulationSpeed={planner.routeSimulationSpeed}
            onChangeSimulationSpeed={planner.setRouteSimulationSpeed}
            routeSimulationBarRef={planner.routeSimulationBarRef}
            activeDayPlaces={planner.activeDayPlaces}
          />
        </div>
      </div>
    </section>
  );
}

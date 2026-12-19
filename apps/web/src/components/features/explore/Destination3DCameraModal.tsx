'use client';

import { useEffect } from 'react';
import type { ExploreDestination } from '@/lib/data/explore-destinations';
import {
  FALLBACK_360_IMG,
  type Camera3DVantagePointItem,
  type LightingPreset,
} from './camera-3d/GeoGuessrCompassBar';
import { useCameraChoreography } from './camera-3d/useCameraChoreography';
import { StreetViewStage } from './camera-3d/StreetViewStage';
import { Sphere360Stage } from './camera-3d/Sphere360Stage';
import { Flycam3DStage } from './camera-3d/Flycam3DStage';
import { CameraFloatingHud } from './camera-3d/CameraFloatingHud';

export type { Camera3DVantagePointItem };

export interface Destination3DCameraViewProps {
  destination: ExploreDestination;
  isSelected?: boolean;
  onToggleSelect?: (destinationId: string) => void;
  selectedHighlightIds?: string[];
  onToggleHighlight?: (highlightId: string, destinationId?: string) => void;
  isEmbedded?: boolean;
  onClose?: () => void;
}

export interface Destination3DCameraModalProps {
  destination: ExploreDestination | null;
  isOpen?: boolean;
  onClose: () => void;
  isSelected?: boolean;
  onToggleSelect?: (destinationId: string) => void;
  selectedHighlightIds?: string[];
  onToggleHighlight?: (highlightId: string, destinationId?: string) => void;
}

const LIGHTING_ORDER: LightingPreset[] = ['day', 'sunset', 'dawn'];

export function Destination3DCameraView({
  destination,
  isSelected = false,
  onToggleSelect,
  selectedHighlightIds = [],
  onToggleHighlight,
  isEmbedded = false,
  onClose,
}: Destination3DCameraViewProps) {
  const {
    vantagePoints,
    selectedVantageIndex,
    activeVantage,
    activeHeading,
    cameraMode,
    setCameraMode,
    isFullscreen,
    setIsFullscreen,
    svResetCounter,
    svLoading,
    setSvLoading,
    svTimedOut,
    setSvTimedOut,
    miniMapOpen,
    setMiniMapOpen,
    yaw,
    spherePitch,
    fovZoom,
    setFovZoom,
    isDragging,
    isAutoPanning,
    setIsAutoPanning,
    lighting,
    setLighting,
    sphereImgSrc,
    setSphereImgSrc,
    isStepping,
    basemapMode,
    setBasemapMode,
    mapPitch,
    setMapPitch,
    mapBearing,
    setMapBearing,
    mapZoom,
    setMapZoom,
    isOrbitingMap,
    setIsOrbitingMap,
    flycamControlsOpen,
    setFlycamControlsOpen,
    activeHotspotId,
    setActiveHotspotId,
    mapRef,
    miniMapRef,
    sphereStageRef,
    handleSelectVantage,
    handleSpherePointerDown,
    handleSpherePointerMove,
    handleSpherePointerUp,
    handleSphereKeyDown,
    handleResetView,
    highlightHotspots,
    mapStyles,
    lightingFilterClass,
    svEmbedUrl,
    svExternalUrl,
    searchUrl,
    travelUrl,
    stripTranslatePercent,
  } = useCameraChoreography(destination);

  useEffect(() => {
    if (!isFullscreen) return undefined;
    const handleEscFullscreen = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation();
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleEscFullscreen, true);
    return () => window.removeEventListener('keydown', handleEscFullscreen, true);
  }, [isFullscreen, setIsFullscreen]);

  const cycleLighting = () => {
    const idx = LIGHTING_ORDER.indexOf(lighting);
    const next = LIGHTING_ORDER[(idx + 1) % LIGHTING_ORDER.length] ?? 'day';
    setLighting(next);
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/15 bg-slate-950 text-white shadow-2xl ${
        isFullscreen
          ? 'fixed inset-2 z-[var(--z-modal)] h-[calc(100vh-1rem)] sm:inset-4 sm:h-[calc(100vh-2rem)]'
          : isEmbedded
            ? 'h-[460px] w-full sm:h-[540px]'
            : 'h-[78vh] max-h-[680px] min-h-[460px] w-full'
      }`}
    >
      {/* Full-bleed >=90% Unobstructed Camera Stage */}
      <div className="relative h-full w-full">
        {cameraMode === 'streetview' && (
          <StreetViewStage
            activeVantage={activeVantage}
            vantagePoints={vantagePoints}
            selectedVantageIndex={selectedVantageIndex}
            svResetCounter={svResetCounter}
            svEmbedUrl={svEmbedUrl}
            svLoading={svLoading}
            svTimedOut={svTimedOut}
            miniMapOpen={miniMapOpen}
            miniMapRef={miniMapRef}
            onLoadComplete={() => {
              setSvLoading(false);
              setSvTimedOut(false);
            }}
            onDismissTimeout={() => setSvTimedOut(false)}
            onSwitchMode={setCameraMode}
            onSelectVantage={handleSelectVantage}
            onCloseMiniMap={() => setMiniMapOpen(false)}
          />
        )}

        {cameraMode === 'sphere-360' && (
          <Sphere360Stage
            destination={destination}
            activeVantage={activeVantage}
            sphereStageRef={sphereStageRef}
            sphereImgSrc={sphereImgSrc}
            onImgError={() => setSphereImgSrc(FALLBACK_360_IMG)}
            lightingFilterClass={lightingFilterClass}
            fovZoom={fovZoom}
            onZoomIn={() => setFovZoom((z) => Math.min(2.1, Number((z + 0.15).toFixed(2))))}
            onZoomOut={() => setFovZoom((z) => Math.max(1.08, Number((z - 0.15).toFixed(2))))}
            yaw={yaw}
            spherePitch={spherePitch}
            stripTranslatePercent={stripTranslatePercent}
            isDragging={isDragging}
            isStepping={isStepping}
            highlightHotspots={highlightHotspots}
            activeHotspotId={activeHotspotId}
            selectedHighlightIds={selectedHighlightIds}
            onSelectHotspot={setActiveHotspotId}
            onToggleHighlight={onToggleHighlight}
            onPointerDown={handleSpherePointerDown}
            onPointerMove={handleSpherePointerMove}
            onPointerUp={handleSpherePointerUp}
            onKeyDown={handleSphereKeyDown}
          />
        )}

        {cameraMode === 'flycam-map' && (
          <Flycam3DStage
            destination={destination}
            activeVantage={activeVantage}
            mapRef={mapRef}
            mapZoom={mapZoom}
            mapPitch={mapPitch}
            mapBearing={mapBearing}
            mapStyles={mapStyles}
            flycamControlsOpen={flycamControlsOpen}
            onToggleControls={() => setFlycamControlsOpen((o) => !o)}
            onViewportChange={(vp) => {
              setMapPitch(Math.round(vp.pitch));
              setMapBearing(Math.round(vp.bearing));
              setMapZoom(Number(vp.zoom.toFixed(1)));
            }}
            onPitchChange={(val) => {
              setMapPitch(val);
              mapRef.current?.setPitch(val);
            }}
            onBearingChange={(val) => {
              setIsOrbitingMap(false);
              setMapBearing(val);
              mapRef.current?.setBearing(val);
            }}
            highlightHotspots={highlightHotspots}
            activeHotspotId={activeHotspotId}
            selectedHighlightIds={selectedHighlightIds}
            onSelectHotspot={setActiveHotspotId}
            onToggleHighlight={onToggleHighlight}
          />
        )}
      </div>

      <CameraFloatingHud
        destination={destination}
        vantagePoints={vantagePoints}
        selectedVantageIndex={selectedVantageIndex}
        activeVantage={activeVantage}
        activeHeading={activeHeading}
        cameraMode={cameraMode}
        onChangeMode={setCameraMode}
        onSelectVantage={handleSelectVantage}
        isSelected={isSelected}
        onToggleSelect={onToggleSelect}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => setIsFullscreen((f) => !f)}
        isEmbedded={isEmbedded}
        onClose={onClose}
        miniMapOpen={miniMapOpen}
        onToggleMiniMap={() => setMiniMapOpen((o) => !o)}
        svExternalUrl={svExternalUrl}
        isAutoPanning={isAutoPanning}
        onToggleAutoPan={() => setIsAutoPanning((p) => !p)}
        lighting={lighting}
        onCycleLighting={cycleLighting}
        isOrbitingMap={isOrbitingMap}
        onToggleOrbitMap={() => setIsOrbitingMap((o) => !o)}
        basemapMode={basemapMode}
        onToggleBasemap={() =>
          setBasemapMode((m) => (m === 'satellite' ? 'vector' : 'satellite'))
        }
        onResetView={handleResetView}
        travelUrl={travelUrl}
        searchUrl={searchUrl}
      />
    </div>
  );
}

export function Destination3DCameraModal({
  destination,
  isOpen = true,
  onClose,
  isSelected = false,
  onToggleSelect,
  selectedHighlightIds = [],
  onToggleHighlight,
}: Destination3DCameraModalProps) {
  useEffect(() => {
    if (!destination || !isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [destination, isOpen, onClose]);

  if (!destination || !isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-slate-950/80 p-2.5 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Xem góc 360° tại ${destination.displayLocation}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hn-sheet-up w-full max-w-6xl">
        <Destination3DCameraView
          destination={destination}
          isSelected={isSelected}
          onToggleSelect={onToggleSelect}
          selectedHighlightIds={selectedHighlightIds}
          onToggleHighlight={onToggleHighlight}
          isEmbedded={false}
          onClose={onClose}
        />
      </div>
    </div>
  );
}

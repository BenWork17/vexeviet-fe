'use client';

import type React from 'react';
import { Camera, MapPin, SlidersHorizontal, X } from 'lucide-react';
import type * as MapLibreGL from 'maplibre-gl';
import {
  Map as MapView,
  MapMarker,
  MarkerContent,
  MarkerLabel,
  type MapRef,
} from '@/components/ui/map';
import type { ExploreDestination } from '@/lib/data/explore-destinations';
import { normalizeAngle360, type Camera3DVantagePointItem } from './GeoGuessrCompassBar';
import { CameraHotspotCard } from './CameraHotspotCard';
import type { SphereHotspotItem } from './Sphere360Stage';

export interface Flycam3DStageProps {
  destination: ExploreDestination;
  activeVantage: Camera3DVantagePointItem;
  mapRef: React.RefObject<MapRef>;
  mapZoom: number;
  mapPitch: number;
  mapBearing: number;
  mapStyles?: {
    light: MapLibreGL.StyleSpecification;
    dark: MapLibreGL.StyleSpecification;
  };
  flycamControlsOpen: boolean;
  onToggleControls: () => void;
  onViewportChange: (vp: { pitch: number; bearing: number; zoom: number }) => void;
  onPitchChange: (val: number) => void;
  onBearingChange: (val: number) => void;
  highlightHotspots: SphereHotspotItem[];
  activeHotspotId: string | null;
  selectedHighlightIds: string[];
  onSelectHotspot: (id: string | null) => void;
  onToggleHighlight?: (highlightId: string, destinationId?: string) => void;
}

export function Flycam3DStage({
  destination,
  activeVantage,
  mapRef,
  mapZoom,
  mapPitch,
  mapBearing,
  mapStyles,
  flycamControlsOpen,
  onToggleControls,
  onViewportChange,
  onPitchChange,
  onBearingChange,
  highlightHotspots,
  activeHotspotId,
  selectedHighlightIds,
  onSelectHotspot,
  onToggleHighlight,
}: Flycam3DStageProps) {
  const [flyLat, flyLng] = activeVantage.coordinates;

  return (
    <div className="relative h-full w-full">
      <MapView
        ref={mapRef}
        center={[flyLng, flyLat]}
        zoom={mapZoom}
        pitch={mapPitch}
        bearing={mapBearing}
        maxPitch={78}
        styles={mapStyles}
        onViewportChange={onViewportChange}
        className="h-full w-full"
      >
        <MapMarker longitude={flyLng} latitude={flyLat}>
          <MarkerContent>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#f97316] text-white shadow-lg ring-4 ring-[#f97316]/30">
              <Camera className="h-4 w-4" aria-hidden="true" />
            </div>
          </MarkerContent>
          <MarkerLabel position="top">
            <span className="rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-md backdrop-blur-xs">
              {activeVantage.shortLabel ?? activeVantage.label}
            </span>
          </MarkerLabel>
        </MapMarker>

        {highlightHotspots.map(({ highlight, lat, lng }, idx) => {
          const isChecked = selectedHighlightIds.includes(highlight.id);
          return (
            <MapMarker
              key={highlight.id}
              longitude={lng}
              latitude={lat}
              onClick={() => {
                onSelectHotspot(highlight.id);
                mapRef.current?.flyTo({
                  center: [lng, lat],
                  pitch: 66,
                  bearing: (idx * 65 - 30) % 360,
                  zoom: 15.8,
                  duration: 1200,
                  essential: true,
                });
              }}
            >
              <MarkerContent>
                <button
                  type="button"
                  className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold shadow-lg transition-transform hover:scale-110 ${
                    isChecked
                      ? 'border-white bg-[#f97316] text-white'
                      : 'border-white/30 bg-slate-950/75 text-white backdrop-blur-xs'
                  }`}
                >
                  <MapPin className="h-3 w-3 text-[#fb923c]" aria-hidden="true" />
                  <span>{idx + 1}</span>
                </button>
              </MarkerContent>
              <MarkerLabel position="bottom">
                <span className="rounded-full bg-slate-950/75 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                  {highlight.title}
                </span>
              </MarkerLabel>
            </MapMarker>
          );
        })}
      </MapView>

      {/* Collapsible 3D Pitch / Bearing Tuning Popover (Hidden by default) */}
      <div className="absolute bottom-16 left-3 z-20 sm:left-4">
        {flycamControlsOpen ? (
          <div className="w-60 rounded-2xl border border-white/15 bg-slate-950/80 p-3 text-xs text-white shadow-2xl backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold text-white">Góc bay 3D</span>
              <button
                type="button"
                onClick={onToggleControls}
                aria-label="Đóng bảng chỉnh góc bay"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/70 hover:bg-white/15 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2.5">
              <label className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-white/75">Độ nghiêng</span>
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={mapPitch}
                  onChange={(e) => onPitchChange(Number(e.target.value))}
                  className="h-1.5 w-28 accent-[#f97316]"
                />
                <span className="w-7 text-right font-mono">{mapPitch}°</span>
              </label>
              <label className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-white/75">Hướng xoay</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={normalizeAngle360(mapBearing)}
                  onChange={(e) => onBearingChange(Number(e.target.value))}
                  className="h-1.5 w-28 accent-[#f97316]"
                />
                <span className="w-7 text-right font-mono">
                  {Math.round(normalizeAngle360(mapBearing))}°
                </span>
              </label>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onToggleControls}
            aria-label="Chỉnh góc nghiêng và hướng bay 3D"
            title="Chỉnh góc bay 3D"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/65 px-3 text-xs font-medium text-white shadow-lg backdrop-blur-md transition-colors hover:bg-slate-900/85"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#fb923c]" aria-hidden="true" />
            <span className="hidden sm:inline">Góc bay</span>
          </button>
        )}
      </div>

      <CameraHotspotCard
        destination={destination}
        activeHotspotId={activeHotspotId}
        selectedHighlightIds={selectedHighlightIds}
        onToggleHighlight={onToggleHighlight}
        onDismiss={() => onSelectHotspot(null)}
      />
    </div>
  );
}

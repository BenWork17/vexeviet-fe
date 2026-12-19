'use client';

import type React from 'react';
import { MapPin, Minus, Plus } from 'lucide-react';
import type { ExploreDestination, ExploreHighlight } from '@/lib/data/explore-destinations';
import {
  FALLBACK_360_IMG,
  GeoGuessrCompassBar,
  getShortestAngleDelta,
  type Camera3DVantagePointItem,
} from './GeoGuessrCompassBar';
import { CameraHotspotCard } from './CameraHotspotCard';

export interface SphereHotspotItem {
  highlight: ExploreHighlight;
  yawAngle: number;
  pitchAngle: number;
  lat: number;
  lng: number;
}

export interface Sphere360StageProps {
  destination: ExploreDestination;
  activeVantage: Camera3DVantagePointItem;
  sphereStageRef: React.RefObject<HTMLDivElement>;
  sphereImgSrc: string;
  onImgError: () => void;
  lightingFilterClass: string;
  fovZoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  yaw: number;
  spherePitch: number;
  stripTranslatePercent: number;
  isDragging: boolean;
  isStepping: boolean;
  highlightHotspots: SphereHotspotItem[];
  activeHotspotId: string | null;
  selectedHighlightIds: string[];
  onSelectHotspot: (id: string | null) => void;
  onToggleHighlight?: (highlightId: string, destinationId?: string) => void;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
}

export function Sphere360Stage({
  destination,
  activeVantage,
  sphereStageRef,
  sphereImgSrc,
  onImgError,
  lightingFilterClass,
  fovZoom,
  onZoomIn,
  onZoomOut,
  yaw,
  spherePitch,
  stripTranslatePercent,
  isDragging,
  isStepping,
  highlightHotspots,
  activeHotspotId,
  selectedHighlightIds,
  onSelectHotspot,
  onToggleHighlight,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onKeyDown,
}: Sphere360StageProps) {
  return (
    <div
      ref={sphereStageRef}
      tabIndex={0}
      aria-label={`Khung xoay 360° tại ${activeVantage.label}. Kéo chuột hoặc dùng phím mũi tên để xoay.`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className={`relative h-full w-full touch-none overflow-hidden select-none focus-visible:outline-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${
          isStepping ? 'scale-105 opacity-75' : 'opacity-100'
        }`}
        style={{
          transform: `scale(${fovZoom}) translateY(${spherePitch * 0.45}%)`,
          transition: isDragging ? 'none' : 'transform 160ms ease-out',
        }}
      >
        <div
          className="relative flex h-full w-[300%]"
          style={{ transform: `translate3d(${stripTranslatePercent / 3}%, 0, 0)` }}
        >
          {[-1, 0, 1].map((tileIdx) => (
            <div key={tileIdx} className="relative h-full w-1/3 shrink-0 overflow-hidden">
              <img
                src={sphereImgSrc || FALLBACK_360_IMG}
                alt={activeVantage.label}
                draggable={false}
                onError={onImgError}
                className={`h-full w-full object-cover ${lightingFilterClass} ${
                  tileIdx % 2 !== 0 ? '-scale-x-100' : ''
                }`}
              />
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/25" />
      </div>

      {/* Minimal Top-Center Compass */}
      <div className="pointer-events-none absolute top-14 right-0 left-0 z-20 flex justify-center sm:top-3">
        <GeoGuessrCompassBar yaw={yaw} />
      </div>

      {/* Interactive Highlight Hotspots */}
      {highlightHotspots.map(({ highlight, yawAngle, pitchAngle }, idx) => {
        const deltaYaw = getShortestAngleDelta(yawAngle, yaw);
        if (Math.abs(deltaYaw) > 65) return null;
        const leftPercent = 50 + (deltaYaw / 60) * 46;
        const topPercent = 48 + (pitchAngle - spherePitch) * 0.8;
        const isSelectedSpot = activeHotspotId === highlight.id;
        const isClipped = selectedHighlightIds.includes(highlight.id);

        return (
          <div
            key={highlight.id}
            style={{ left: `${leftPercent}%`, top: `${topPercent}%` }}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
          >
            <button
              type="button"
              onClick={() => onSelectHotspot(highlight.id)}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-lg backdrop-blur-md transition-transform hover:scale-105 ${
                isSelectedSpot
                  ? 'border-white bg-[#f97316] text-white ring-4 ring-[#f97316]/35'
                  : isClipped
                    ? 'border-[#f97316] bg-white/95 text-slate-900'
                    : 'border-white/25 bg-slate-950/65 text-white hover:border-white/60'
              }`}
            >
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="max-w-[140px] truncate">{highlight.title}</span>
              <span className="font-mono text-[10px] opacity-75">{idx + 1}</span>
            </button>
          </div>
        );
      })}

      {/* Minimal Right-Edge Zoom Controls */}
      <div className="absolute top-1/2 right-3 z-20 flex -translate-y-1/2 flex-col gap-1.5">
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Phóng to góc nhìn 360°"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-950/65 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-[#f97316]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Thu nhỏ góc nhìn 360°"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-950/65 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-[#f97316]"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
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

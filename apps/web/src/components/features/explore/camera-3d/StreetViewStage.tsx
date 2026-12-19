'use client';

import type React from 'react';
import { Orbit, X } from 'lucide-react';
import {
  Map as MapView,
  MapMarker,
  MarkerContent,
  type MapRef,
} from '@/components/ui/map';
import type { Camera3DVantagePointItem, CameraMode } from './GeoGuessrCompassBar';

export interface StreetViewStageProps {
  activeVantage: Camera3DVantagePointItem;
  vantagePoints: Camera3DVantagePointItem[];
  selectedVantageIndex: number;
  svResetCounter: number;
  svEmbedUrl: string;
  svLoading: boolean;
  svTimedOut: boolean;
  miniMapOpen: boolean;
  miniMapRef: React.RefObject<MapRef>;
  onLoadComplete: () => void;
  onDismissTimeout: () => void;
  onSwitchMode: (mode: CameraMode) => void;
  onSelectVantage: (index: number) => void;
  onCloseMiniMap: () => void;
}

export function StreetViewStage({
  activeVantage,
  vantagePoints,
  selectedVantageIndex,
  svResetCounter,
  svEmbedUrl,
  svLoading,
  svTimedOut,
  miniMapOpen,
  miniMapRef,
  onLoadComplete,
  onDismissTimeout,
  onSwitchMode,
  onSelectVantage,
  onCloseMiniMap,
}: StreetViewStageProps) {
  const [svLat, svLng] = activeVantage.streetViewLatLng ?? activeVantage.coordinates;

  return (
    <div className="relative h-full w-full">
      {svLoading && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-slate-950/60 text-xs text-white backdrop-blur-xs">
          <Orbit className="h-6 w-6 animate-spin text-[#f97316]" aria-hidden="true" />
          <span className="font-medium text-white/90">
            Đang tải góc 360° • {activeVantage.shortLabel ?? activeVantage.label}
          </span>
        </div>
      )}

      <iframe
        key={`${activeVantage.id}-${svResetCounter}`}
        src={svEmbedUrl}
        title={`Street View 360° tại ${activeVantage.label}`}
        allow="accelerometer; gyroscope; fullscreen"
        allowFullScreen
        loading="eager"
        referrerPolicy="no-referrer-when-downgrade"
        onLoad={onLoadComplete}
        className="h-full w-full border-0"
      />

      {svTimedOut && (
        <div
          role="status"
          className="absolute top-16 left-3 z-30 flex max-w-sm flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/85 px-3.5 py-2 text-xs text-white shadow-xl backdrop-blur-md"
        >
          <span className="flex-1 text-white/90">
            Street View tải chậm trên mạng hiện tại?
          </span>
          <button
            type="button"
            onClick={() => onSwitchMode('sphere-360')}
            className="rounded-full bg-[#f97316] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#ea580c]"
          >
            Xem 360° Sphere
          </button>
          <button
            type="button"
            onClick={onDismissTimeout}
            aria-label="Ẩn thông báo"
            className="rounded-full p-0.5 text-white/65 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Opt-in Mini-Map Radar Popover (Closed by default for >=90% unobstructed canvas) */}
      {miniMapOpen && (
        <div className="absolute right-3 bottom-16 z-30 h-48 w-64 overflow-hidden rounded-2xl border border-white/20 bg-slate-950/85 shadow-2xl backdrop-blur-md sm:right-4 sm:bottom-16 sm:h-52 sm:w-72">
          <div className="absolute top-2 right-2 left-2 z-20 flex items-center justify-between gap-1">
            <span className="rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
              Bản đồ {vantagePoints.length} góc cam
            </span>
            <button
              type="button"
              onClick={onCloseMiniMap}
              aria-label="Thu gọn bản đồ mini"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-950/75 text-white transition-colors hover:bg-[#f97316]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <MapView
            ref={miniMapRef}
            center={[svLng, svLat]}
            zoom={13}
            className="h-full w-full"
          >
            {vantagePoints.map((vp, idx) => {
              const [vLat, vLng] = vp.streetViewLatLng ?? vp.coordinates;
              const isCurrent = idx === selectedVantageIndex;
              return (
                <MapMarker
                  key={vp.id}
                  longitude={vLng}
                  latitude={vLat}
                  onClick={() => onSelectVantage(idx)}
                >
                  <MarkerContent>
                    <button
                      type="button"
                      title={vp.shortLabel ?? vp.label}
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 font-mono text-[10px] font-bold shadow-md transition-transform hover:scale-115 ${
                        isCurrent
                          ? 'scale-110 border-white bg-[#f97316] text-white ring-4 ring-[#f97316]/35'
                          : 'border-[#f97316] bg-white text-slate-900'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  </MarkerContent>
                </MapMarker>
              );
            })}
          </MapView>
        </div>
      )}
    </div>
  );
}

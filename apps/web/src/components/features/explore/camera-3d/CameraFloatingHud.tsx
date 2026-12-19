'use client';

import Link from 'next/link';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Layers,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Mountain,
  Navigation,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  Ticket,
  X,
} from 'lucide-react';
import type { ExploreDestination } from '@/lib/data/explore-destinations';
import {
  formatCompassCardinal,
  type BasemapStyleMode,
  type Camera3DVantagePointItem,
  type CameraMode,
  type LightingPreset,
} from './GeoGuessrCompassBar';

export interface CameraFloatingHudProps {
  destination: ExploreDestination;
  vantagePoints: Camera3DVantagePointItem[];
  selectedVantageIndex: number;
  activeVantage: Camera3DVantagePointItem;
  activeHeading: number;
  cameraMode: CameraMode;
  onChangeMode: (mode: CameraMode) => void;
  onSelectVantage: (index: number) => void;
  isSelected: boolean;
  onToggleSelect?: (destinationId: string) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isEmbedded: boolean;
  onClose?: () => void;
  miniMapOpen: boolean;
  onToggleMiniMap: () => void;
  svExternalUrl: string;
  isAutoPanning: boolean;
  onToggleAutoPan: () => void;
  lighting: LightingPreset;
  onCycleLighting: () => void;
  isOrbitingMap: boolean;
  onToggleOrbitMap: () => void;
  basemapMode: BasemapStyleMode;
  onToggleBasemap: () => void;
  onResetView: () => void;
  travelUrl: string;
  searchUrl: string;
}

export function CameraFloatingHud({
  destination,
  vantagePoints,
  selectedVantageIndex,
  activeVantage,
  activeHeading,
  cameraMode,
  onChangeMode,
  onSelectVantage,
  isSelected,
  onToggleSelect,
  isFullscreen,
  onToggleFullscreen,
  isEmbedded,
  onClose,
  miniMapOpen,
  onToggleMiniMap,
  svExternalUrl,
  isAutoPanning,
  onToggleAutoPan,
  lighting,
  onCycleLighting,
  isOrbitingMap,
  onToggleOrbitMap,
  basemapMode,
  onToggleBasemap,
  onResetView,
  travelUrl,
  searchUrl,
}: CameraFloatingHudProps) {
  const LightingIcon = lighting === 'dawn' ? Sunrise : lighting === 'sunset' ? Sunset : Sun;
  const lightingTitle =
    lighting === 'dawn'
      ? 'Ánh sáng Bình minh'
      : lighting === 'sunset'
        ? 'Ánh sáng Hoàng hôn'
        : 'Ánh sáng Ban ngày';

  const shortDestinationName =
    destination.displayLocation.split('•')[0]?.trim() || destination.province;
  const activeChipLabel = activeVantage.shortLabel ?? activeVantage.label;

  return (
    <>
      {/* Top Floating Glass HUD Bar (Zero solid chrome) */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-30 flex items-start justify-between gap-2 sm:top-4 sm:right-4 sm:left-4">
        <div
          className="pointer-events-auto flex max-w-[58%] items-center gap-2 rounded-full border border-white/15 bg-slate-950/65 px-3 py-1.5 shadow-lg backdrop-blur-md sm:max-w-md"
          title={`${destination.displayLocation} — ${activeVantage.description}`}
        >
          <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-[#f97316] px-2 text-[10px] font-bold tracking-wide text-white">
            360°
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs leading-tight">
              <span className="truncate font-semibold text-white">{shortDestinationName}</span>
              <span className="hidden text-white/40 sm:inline">•</span>
              <span className="hidden truncate text-white/85 sm:inline">{activeChipLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-white/65 sm:hidden">
              <span className="truncate">{activeChipLabel}</span>
            </div>
          </div>
          <span className="hidden shrink-0 items-center gap-1 border-l border-white/15 pl-2 font-mono text-[10px] text-white/75 md:inline-flex">
            <Compass className="h-3 w-3 text-[#fb923c]" aria-hidden="true" />
            {activeHeading}° {formatCompassCardinal(activeHeading)}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-full border border-white/15 bg-slate-950/65 p-0.5 shadow-lg backdrop-blur-md"
            role="tablist"
            aria-label="Chọn chế độ xem 360 độ"
          >
            <button
              type="button"
              role="tab"
              aria-selected={cameraMode === 'streetview'}
              onClick={() => onChangeMode('streetview')}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                cameraMode === 'streetview'
                  ? 'bg-[#f97316] text-white shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <Navigation className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">360° Thực tế</span>
              <span className="sm:hidden">360°</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={cameraMode === 'flycam-map'}
              onClick={() => onChangeMode('flycam-map')}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                cameraMode === 'flycam-map'
                  ? 'bg-[#f97316] text-white shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <Mountain className="h-3 w-3" aria-hidden="true" />
              <span>Bay 3D</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={cameraMode === 'sphere-360'}
              onClick={() => onChangeMode('sphere-360')}
              title="Toàn cảnh 360° Sphere (có La bàn & Điểm nổi bật)"
              aria-label="Chế độ Toàn cảnh 360° Sphere"
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold transition-colors ${
                cameraMode === 'sphere-360'
                  ? 'bg-[#f97316] text-white shadow-xs'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Sphere</span>
            </button>
          </div>

          {onToggleSelect && (
            <button
              type="button"
              onClick={() => onToggleSelect(destination.id)}
              aria-pressed={isSelected}
              aria-label={isSelected ? 'Bỏ lưu điểm đến' : 'Lưu điểm đến vào sổ tay'}
              title={isSelected ? 'Đã lưu' : 'Lưu điểm đến'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-colors sm:h-9 sm:w-9 ${
                isSelected
                  ? 'border-[#f97316] bg-[#f97316] text-white'
                  : 'border-white/15 bg-slate-950/65 text-white hover:bg-white/15'
              }`}
            >
              {isSelected ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Thu nhỏ khung xem 360°' : 'Mở rộng toàn màn hình 360°'}
            title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-slate-950/65 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/15 sm:h-9 sm:w-9"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {!isEmbedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng trình xem 360°"
              title="Đóng"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-slate-950/65 text-white shadow-lg backdrop-blur-md transition-colors hover:border-[#f97316] hover:bg-[#f97316] sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Floating Glass Dock: Angle Switcher + Compact Tools & Booking CTA */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-30 flex flex-wrap items-end justify-between gap-2 sm:right-4 sm:bottom-4 sm:left-4">
        <div className="pointer-events-auto flex max-w-full items-center gap-1 rounded-full border border-white/15 bg-slate-950/70 p-1 shadow-xl backdrop-blur-md sm:max-w-[62%]">
          {vantagePoints.length > 1 && (
            <button
              type="button"
              onClick={() => onSelectVantage(selectedVantageIndex - 1)}
              aria-label="Góc cam trước"
              className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/15 hover:text-white sm:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <div className="explore-no-scrollbar flex items-center gap-1 overflow-x-auto">
            {vantagePoints.map((vp, idx) => {
              const isActive = idx === selectedVantageIndex;
              return (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() => onSelectVantage(idx)}
                  aria-pressed={isActive}
                  title={vp.label}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-[#f97316] text-white shadow-xs'
                      : 'text-white/85 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {vp.shortLabel ?? vp.label}
                </button>
              );
            })}
          </div>

          {vantagePoints.length > 1 && (
            <button
              type="button"
              onClick={() => onSelectVantage(selectedVantageIndex + 1)}
              aria-label="Góc cam tiếp theo"
              className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/15 hover:text-white sm:inline-flex"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="pointer-events-auto ml-auto flex items-center gap-1.5">
          {cameraMode === 'streetview' && (
            <>
              <button
                type="button"
                onClick={onToggleMiniMap}
                aria-pressed={miniMapOpen}
                aria-label={miniMapOpen ? 'Ẩn bản đồ vị trí góc cam' : 'Hiện bản đồ vị trí góc cam'}
                title="Bản đồ điểm đứng 360°"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-colors ${
                  miniMapOpen
                    ? 'border-[#f97316] bg-[#f97316] text-white'
                    : 'border-white/15 bg-slate-950/70 text-white hover:bg-white/15'
                }`}
              >
                <MapIcon className="h-4 w-4" aria-hidden="true" />
              </button>

              <a
                href={svExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Mở trên Google Street View"
                title="Mở trên Google Maps 360°"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-950/70 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/15"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </>
          )}

          {cameraMode === 'sphere-360' && (
            <>
              <button
                type="button"
                onClick={onToggleAutoPan}
                aria-pressed={isAutoPanning}
                aria-label={isAutoPanning ? 'Dừng tự xoay 360°' : 'Tự xoay 360°'}
                title={isAutoPanning ? 'Dừng xoay' : 'Tự xoay 360°'}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-colors ${
                  isAutoPanning
                    ? 'border-[#f97316] bg-[#f97316] text-white'
                    : 'border-white/15 bg-slate-950/70 text-white hover:bg-white/15'
                }`}
              >
                {isAutoPanning ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onCycleLighting}
                aria-label={lightingTitle}
                title={lightingTitle}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-950/70 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/15"
              >
                <LightingIcon className="h-4 w-4 text-[#fb923c]" aria-hidden="true" />
              </button>
            </>
          )}

          {cameraMode === 'flycam-map' && (
            <>
              <button
                type="button"
                onClick={onToggleOrbitMap}
                aria-pressed={isOrbitingMap}
                aria-label={isOrbitingMap ? 'Dừng xoay 3D' : 'Tự xoay 360°'}
                title={isOrbitingMap ? 'Dừng xoay' : 'Xoay 360°'}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-colors ${
                  isOrbitingMap
                    ? 'border-[#f97316] bg-[#f97316] text-white'
                    : 'border-white/15 bg-slate-950/70 text-white hover:bg-white/15'
                }`}
              >
                {isOrbitingMap ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onToggleBasemap}
                aria-label={
                  basemapMode === 'satellite' ? 'Đổi bản đồ Vector 3D' : 'Đổi bản đồ Vệ tinh'
                }
                title={basemapMode === 'satellite' ? 'Nền Vệ tinh' : 'Nền Vector 3D'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-950/70 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/15"
              >
                <Layers className="h-4 w-4 text-[#fb923c]" aria-hidden="true" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onResetView}
            aria-label="Đặt lại góc nhìn ban đầu"
            title="Về góc chuẩn ban đầu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-950/70 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <Link
            href={travelUrl}
            title="Lập lộ trình tới điểm đến này"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/70 px-3 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/15 md:inline-flex"
          >
            <Compass className="h-3.5 w-3.5 text-[#fb923c]" aria-hidden="true" />
            <span>Lộ trình</span>
          </Link>

          <Link
            href={searchUrl}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#f97316] px-3.5 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-[#ea580c]"
          >
            <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Đặt vé từ {destination.busPriceFormatted}</span>
          </Link>
        </div>
      </div>
    </>
  );
}

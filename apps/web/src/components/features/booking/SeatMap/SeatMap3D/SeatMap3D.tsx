'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BusTemplate, SeatDetail } from '@vexeviet/types';
import { Move } from 'lucide-react';
import { cn } from '@/lib/utils';
import '@/styles/seatmap-3d.css';
import { BusDeck3D } from './BusDeck3D';
import {
  SeatInspectorHUD,
  SeatMap3DToolbar,
  SeatMap3DZoomControls,
} from './SeatMap3DControls';
import { useSeatMap3DCamera } from './useSeatMap3DCamera';

export interface SeatMap3DProps {
  busTemplate: BusTemplate;
  seats: SeatDetail[];
  selectedSeats: string[];
  recommendedSeatIds?: string[];
  onSeatSelect: (seatId: string) => void;
  compact?: boolean;
  onSwitchTo2D?: () => void;
  className?: string;
}

export function SeatMap3D({
  busTemplate,
  seats,
  selectedSeats,
  recommendedSeatIds = [],
  onSeatSelect,
  compact = false,
  onSwitchTo2D,
  className,
}: SeatMap3DProps) {
  const totalFloors = useMemo(() => {
    const maxSeatFloor = seats.reduce((max, s) => Math.max(max, s.floor || 1), 1);
    return Math.max(busTemplate.floors || 1, maxSeatFloor);
  }, [busTemplate.floors, seats]);

  const isTwoDeck = totalFloors >= 2;

  const columns = useMemo(() => {
    if (Array.isArray(busTemplate.columns) && busTemplate.columns.length > 0) {
      return busTemplate.columns;
    }
    const cols = Array.from(new Set(seats.map((s) => s.column).filter(Boolean))).sort();
    if (cols.length === 3) return ['A', '_', 'B', '_', 'C'];
    if (cols.length === 2) return ['A', '_', 'B'];
    return ['A', 'B', '_', 'C', 'D'];
  }, [busTemplate.columns, seats]);

  const maxRow = useMemo(() => {
    const seatMax = seats.reduce((max, s) => Math.max(max, s.row || 1), 1);
    return Math.max(busTemplate.rowsPerFloor || 1, seatMax);
  }, [busTemplate.rowsPerFloor, seats]);

  const seatColCount = columns.filter((c) => c !== '_').length;
  const explodeOffsetX = seatColCount >= 3 ? 175 : 145;
  const templateKey = `${busTemplate.id}-${busTemplate.busType}-${totalFloors}`;

  const {
    viewportRef,
    camera,
    activePreset,
    deckMode,
    isDragging,
    consumeDragFlag,
    handlePointerDown,
    handleSelectPreset,
    handleSelectDeckMode,
    handleZoomIn,
    handleZoomOut,
    handleReset,
    handleWheel,
    handleKeyDown,
  } = useSeatMap3DCamera({
    templateKey,
    isTwoDeck,
    maxRow,
    explodeOffsetX,
    compact,
  });

  const [inspectedSeat, setInspectedSeat] = useState<SeatDetail | null>(null);

  useEffect(() => {
    setInspectedSeat(null);
  }, [templateKey]);

  const handleSafeSeatSelect = useCallback(
    (seatId: string) => {
      if (consumeDragFlag()) return;
      onSeatSelect(seatId);
    },
    [consumeDragFlag, onSeatSelect]
  );

  const floor1Seats = useMemo(
    () => seats.filter((s) => (s.floor || 1) === 1),
    [seats]
  );
  const floor2Seats = useMemo(
    () => seats.filter((s) => s.floor === 2),
    [seats]
  );

  const lowerDeckStyle = useMemo<React.CSSProperties>(() => {
    if (!isTwoDeck) return { transform: 'translate3d(0px, 0px, 0px)' };
    if (deckMode === 'exploded') {
      return { transform: `translate3d(${-explodeOffsetX}px, 0px, 0px)` };
    }
    if (deckMode === 'stacked') return { transform: 'translate3d(0px, 0px, 0px)' };
    if (deckMode === 'lower') return { transform: 'translate3d(0px, 0px, 8px)' };
    return { transform: 'translate3d(0px, 0px, -28px)' };
  }, [deckMode, explodeOffsetX, isTwoDeck]);

  const upperDeckStyle = useMemo<React.CSSProperties>(() => {
    if (deckMode === 'exploded') {
      return { transform: `translate3d(${explodeOffsetX}px, 0px, 56px)` };
    }
    if (deckMode === 'stacked') return { transform: 'translate3d(0px, 0px, 128px)' };
    if (deckMode === 'upper') return { transform: 'translate3d(0px, 0px, 12px)' };
    return { transform: 'translate3d(0px, -24px, 165px)' };
  }, [deckMode, explodeOffsetX]);

  const assemblyStyle = {
    '--sm3d-pitch': `${camera.pitch}deg`,
    '--sm3d-yaw': `${camera.yaw}deg`,
    '--sm3d-zoom': String(camera.zoom),
    '--sm3d-tx': '0px',
    '--sm3d-ty': isTwoDeck && deckMode === 'stacked' ? '34px' : '0px',
  } as React.CSSProperties;

  const inspectedIsSelected = inspectedSeat
    ? selectedSeats.includes(inspectedSeat.id)
    : false;
  const inspectedIsRecommended = inspectedSeat
    ? recommendedSeatIds.includes(inspectedSeat.id)
    : false;

  const deckModeRef = useRef(deckMode);
  deckModeRef.current = deckMode;

  // Reveal the recommended deck only when recommendations change (never fight manual deck tab clicks)
  const recKey = recommendedSeatIds.join(',');
  useEffect(() => {
    if (!isTwoDeck || !recKey) return;
    const firstId = recKey.split(',')[0];
    const leadSeat = seats.find((s) => s.id === firstId);
    if (!leadSeat) return;
    const currentDeck = deckModeRef.current;
    if (
      (leadSeat.floor === 1 && currentDeck === 'upper') ||
      (leadSeat.floor === 2 && currentDeck === 'lower')
    ) {
      handleSelectDeckMode('exploded');
    }
  }, [handleSelectDeckMode, isTwoDeck, recKey, seats]);

  return (
    <div className={cn('sm3d-root', className)} data-testid="seatmap-3d">
      <SeatMap3DToolbar
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
        isTwoDeck={isTwoDeck}
        deckMode={deckMode}
        onSelectDeckMode={handleSelectDeckMode}
      />

      <div
        ref={viewportRef}
        className={cn(
          'sm3d-viewport',
          compact && 'is-compact',
          isDragging && 'is-dragging'
        )}
        tabIndex={0}
        role="region"
        aria-label={`Sơ đồ cabin 3D ${busTemplate.name}. Kéo chuột hoặc dùng phím mũi tên để xoay, phím cộng trừ để thu phóng, phím R để đặt lại.`}
        onPointerDown={handlePointerDown}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
      >
        <div className="sm3d-grid-bg" aria-hidden="true" />

        <div className="sm3d-hud-top-left">
          <span className="sm3d-hud-chip">
            <Move size={13} aria-hidden="true" />
            <span>Kéo để xoay 360°</span>
          </span>
          <span className="sm3d-hud-chip sm3d-hud-chip--hint">
            Phím ↑↓←→ xoay · +/− zoom · R đặt lại
          </span>
        </div>

        <div className="sm3d-scene">
          <div className="sm3d-bus-assembly" style={assemblyStyle}>
            <div className="sm3d-floor-shadow" aria-hidden="true" />

            <div
              className={cn(
                'sm3d-deck-layer',
                isTwoDeck && deckMode === 'upper' && 'is-dimmed'
              )}
              style={lowerDeckStyle}
            >
              <BusDeck3D
                busTemplate={busTemplate}
                floorNumber={1}
                totalFloors={totalFloors}
                rows={maxRow}
                columns={columns}
                seats={floor1Seats}
                selectedSeats={selectedSeats}
                recommendedSeatIds={recommendedSeatIds}
                compact={compact}
                onSeatSelect={handleSafeSeatSelect}
                onInspectSeat={setInspectedSeat}
              />

              {isTwoDeck && deckMode === 'stacked' ? (
                <>
                  <span className="sm3d-pillar sm3d-pillar--fl" aria-hidden="true" />
                  <span className="sm3d-pillar sm3d-pillar--fr" aria-hidden="true" />
                  <span className="sm3d-pillar sm3d-pillar--rl" aria-hidden="true" />
                  <span className="sm3d-pillar sm3d-pillar--rr" aria-hidden="true" />
                </>
              ) : null}
            </div>

            {isTwoDeck ? (
              <div
                className={cn(
                  'sm3d-deck-layer sm3d-deck-layer--upper',
                  deckMode === 'lower' && 'is-hidden'
                )}
                style={upperDeckStyle}
              >
                <BusDeck3D
                  busTemplate={busTemplate}
                  floorNumber={2}
                  totalFloors={totalFloors}
                  rows={maxRow}
                  columns={columns}
                  seats={floor2Seats}
                  selectedSeats={selectedSeats}
                  recommendedSeatIds={recommendedSeatIds}
                  compact={compact}
                  onSeatSelect={handleSafeSeatSelect}
                  onInspectSeat={setInspectedSeat}
                />
              </div>
            ) : null}
          </div>
        </div>

        <SeatInspectorHUD
          seat={inspectedSeat}
          isSelected={inspectedIsSelected}
          isRecommended={inspectedIsRecommended}
          columns={columns}
          maxRow={maxRow}
          floors={totalFloors}
        />

        <SeatMap3DZoomControls
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onReset={handleReset}
        />
      </div>

      <div className="sm3d-footer-note">
        <span>
          <strong>Cabin 3D (Thử nghiệm):</strong> Nhấn trực tiếp vào ghế/giường để chọn. Hỗ trợ kéo xoay, phím mũi tên và thu phóng.
        </span>
        {onSwitchTo2D ? (
          <button
            type="button"
            onClick={onSwitchTo2D}
            className="sm3d-fallback-link"
          >
            Chuyển về sơ đồ 2D
          </button>
        ) : null}
      </div>
    </div>
  );
}

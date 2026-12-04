'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CAMERA_PRESETS,
  PITCH_MAX,
  PITCH_MIN,
  ZOOM_MAX,
  ZOOM_MIN,
  clamp,
  normalizeYaw,
  type CameraPresetId,
  type CameraState,
  type DeckViewMode,
} from './types';

const DRAG_THRESHOLD_PX = 5;

interface UseSeatMap3DCameraOptions {
  templateKey: string;
  isTwoDeck: boolean;
  maxRow: number;
  explodeOffsetX: number;
  compact: boolean;
}

export function useSeatMap3DCamera({
  templateKey,
  isTwoDeck,
  maxRow,
  explodeOffsetX,
  compact,
}: UseSeatMap3DCameraOptions) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(680);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;

    const updateWidth = () => {
      const nextWidth = node.clientWidth;
      if (nextWidth > 0) setViewportWidth(nextWidth);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const defaultZoom = useMemo(() => {
    let computed = compact ? 0.68 : 0.84;
    if (isTwoDeck) computed = compact ? 0.6 : 0.74;
    else if (maxRow >= 14) computed = compact ? 0.56 : 0.64;
    else if (maxRow >= 10) computed = compact ? 0.62 : 0.74;

    const estimatedWidth = isTwoDeck ? explodeOffsetX * 2 + 310 : 340;
    const widthFit = (viewportWidth - 28) / estimatedWidth;
    return clamp(Number(Math.min(computed, widthFit).toFixed(2)), ZOOM_MIN, ZOOM_MAX);
  }, [compact, explodeOffsetX, isTwoDeck, maxRow, viewportWidth]);

  const [camera, setCamera] = useState<CameraState>(() => ({
    pitch: CAMERA_PRESETS.isometric.pitch,
    yaw: CAMERA_PRESETS.isometric.yaw,
    zoom: defaultZoom,
  }));
  const [activePreset, setActivePreset] = useState<CameraPresetId | null>('isometric');
  const [deckMode, setDeckMode] = useState<DeckViewMode>(isTwoDeck ? 'exploded' : 'lower');
  const [isDragging, setIsDragging] = useState(false);

  const defaultZoomRef = useRef(defaultZoom);
  defaultZoomRef.current = defaultZoom;

  // Reset camera & deck mode only when the bus template itself changes
  useEffect(() => {
    setDeckMode(isTwoDeck ? 'exploded' : 'lower');
    setCamera({
      pitch: CAMERA_PRESETS.isometric.pitch,
      yaw: CAMERA_PRESETS.isometric.yaw,
      zoom: defaultZoomRef.current,
    });
    setActivePreset('isometric');
  }, [templateKey, isTwoDeck]);

  // Adapt zoom smoothly on viewport resize without clobbering active deck/angle
  useEffect(() => {
    setCamera((prev) => ({
      ...prev,
      zoom: clamp(Math.min(prev.zoom, defaultZoom), ZOOM_MIN, ZOOM_MAX),
    }));
  }, [defaultZoom]);

  const dragResetTimerRef = useRef<number | null>(null);

  const dragRef = useRef({
    active: false,
    didDrag: false,
    startX: 0,
    startY: 0,
    startPitch: CAMERA_PRESETS.isometric.pitch,
    startYaw: CAMERA_PRESETS.isometric.yaw,
  });

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      const target = event.target as HTMLElement;
      if (target.closest('.sm3d-hud-bottom-right')) return;

      if (dragResetTimerRef.current !== null) {
        window.clearTimeout(dragResetTimerRef.current);
        dragResetTimerRef.current = null;
      }

      dragRef.current = {
        active: true,
        didDrag: false,
        startX: event.clientX,
        startY: event.clientY,
        startPitch: camera.pitch,
        startYaw: camera.yaw,
      };
    },
    [camera.pitch, camera.yaw]
  );

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (!dragRef.current.active) return;

      const dx = event.clientX - dragRef.current.startX;
      const dy = event.clientY - dragRef.current.startY;
      const distance = Math.hypot(dx, dy);

      if (!dragRef.current.didDrag && distance >= DRAG_THRESHOLD_PX) {
        dragRef.current.didDrag = true;
        setIsDragging(true);
        setActivePreset(null);
      }

      if (dragRef.current.didDrag) {
        setCamera((prev) => ({
          ...prev,
          yaw: normalizeYaw(dragRef.current.startYaw - dx * 0.42),
          pitch: clamp(dragRef.current.startPitch - dy * 0.35, PITCH_MIN, PITCH_MAX),
        }));
      }
    };

    const handlePointerUp = () => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      setIsDragging(false);

      // Suppress the immediate post-drag click event, then clear didDrag on next tick
      // so subsequent keyboard (Enter/Space) seat activations are never swallowed.
      if (dragRef.current.didDrag) {
        if (dragResetTimerRef.current !== null) {
          window.clearTimeout(dragResetTimerRef.current);
        }
        dragResetTimerRef.current = window.setTimeout(() => {
          dragRef.current.didDrag = false;
          dragResetTimerRef.current = null;
        }, 0);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      if (dragResetTimerRef.current !== null) {
        window.clearTimeout(dragResetTimerRef.current);
        dragResetTimerRef.current = null;
      }
    };
  }, []);

  const consumeDragFlag = useCallback(() => {
    if (dragRef.current.didDrag) {
      dragRef.current.didDrag = false;
      return true;
    }
    return false;
  }, []);

  const handleSelectPreset = useCallback(
    (presetId: CameraPresetId) => {
      const preset = CAMERA_PRESETS[presetId];
      setActivePreset(presetId);
      setCamera({
        pitch: preset.pitch,
        yaw: preset.yaw,
        zoom: clamp(defaultZoom * (preset.zoom / 0.92), ZOOM_MIN, ZOOM_MAX),
      });
    },
    [defaultZoom]
  );

  const handleSelectDeckMode = useCallback(
    (mode: DeckViewMode) => {
      setDeckMode(mode);
      if (mode === 'stacked') {
        setCamera((prev) => ({ ...prev, pitch: 58, yaw: -36 }));
        setActivePreset(null);
      } else if (mode === 'exploded') {
        setCamera((prev) => ({
          ...prev,
          pitch: 48,
          yaw: -18,
          zoom: clamp(defaultZoom, ZOOM_MIN, ZOOM_MAX),
        }));
        setActivePreset('isometric');
      }
    },
    [defaultZoom]
  );

  const handleZoomIn = useCallback(() => {
    setCamera((prev) => ({
      ...prev,
      zoom: clamp(Number((prev.zoom + 0.12).toFixed(2)), ZOOM_MIN, ZOOM_MAX),
    }));
  }, []);

  const handleZoomOut = useCallback(() => {
    setCamera((prev) => ({
      ...prev,
      zoom: clamp(Number((prev.zoom - 0.12).toFixed(2)), ZOOM_MIN, ZOOM_MAX),
    }));
  }, []);

  const handleReset = useCallback(() => {
    setActivePreset('isometric');
    setDeckMode(isTwoDeck ? 'exploded' : 'lower');
    setCamera({
      pitch: CAMERA_PRESETS.isometric.pitch,
      yaw: CAMERA_PRESETS.isometric.yaw,
      zoom: defaultZoom,
    });
  }, [defaultZoom, isTwoDeck]);

  const handleWheel = useCallback((event: React.WheelEvent<HTMLDivElement>) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const delta = event.deltaY > 0 ? -0.08 : 0.08;
    setCamera((prev) => ({
      ...prev,
      zoom: clamp(Number((prev.zoom + delta).toFixed(2)), ZOOM_MIN, ZOOM_MAX),
    }));
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setActivePreset(null);
        setCamera((prev) => ({ ...prev, yaw: normalizeYaw(prev.yaw - 10) }));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setActivePreset(null);
        setCamera((prev) => ({ ...prev, yaw: normalizeYaw(prev.yaw + 10) }));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActivePreset(null);
        setCamera((prev) => ({ ...prev, pitch: clamp(prev.pitch + 6, PITCH_MIN, PITCH_MAX) }));
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActivePreset(null);
        setCamera((prev) => ({ ...prev, pitch: clamp(prev.pitch - 6, PITCH_MIN, PITCH_MAX) }));
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        handleZoomIn();
      } else if (event.key === '-') {
        event.preventDefault();
        handleZoomOut();
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        handleReset();
      }
    },
    [handleReset, handleZoomIn, handleZoomOut]
  );

  return {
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
  };
}

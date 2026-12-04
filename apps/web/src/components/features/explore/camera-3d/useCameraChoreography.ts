'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import type { MapRef } from '@/components/ui/map';
import {
  buildGoogleStreetViewEmbedUrl,
  buildGoogleStreetViewExternalUrl,
  type ExploreDestination,
} from '@/lib/data/explore-destinations';
import {
  buildExploreSearchUrl,
  buildExploreTravelUrl,
} from '../hooks/useExploreStorage';
import {
  normalizeAngle360,
  resolveVantagePoints,
  SATELLITE_3D_STYLE,
  type BasemapStyleMode,
  type CameraMode,
  type LightingPreset,
} from './GeoGuessrCompassBar';

export function useCameraChoreography(destination: ExploreDestination) {
  const vantagePoints = useMemo(() => resolveVantagePoints(destination), [destination]);
  const [selectedVantageIndex, setSelectedVantageIndex] = useState(0);
  const activeVantage = vantagePoints[selectedVantageIndex] ?? vantagePoints[0]!;

  const [cameraMode, setCameraMode] = useState<CameraMode>('streetview');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Street View state
  const [svResetCounter, setSvResetCounter] = useState<number>(0);
  const [svLoading, setSvLoading] = useState<boolean>(true);
  const [svTimedOut, setSvTimedOut] = useState<boolean>(false);
  const [miniMapExpanded, setMiniMapExpanded] = useState<boolean>(false);
  const [miniMapPinned, setMiniMapPinned] = useState<boolean>(false);

  // 360° Interactive Sphere state
  const [yaw, setYaw] = useState<number>(
    normalizeAngle360(activeVantage.streetViewHeading ?? activeVantage.bearing ?? 0),
  );
  const [spherePitch, setSpherePitch] = useState<number>(activeVantage.streetViewPitch ?? 0);
  const [fovZoom, setFovZoom] = useState<number>(1.25);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isAutoPanning, setIsAutoPanning] = useState<boolean>(false);
  const [lighting, setLighting] = useState<LightingPreset>('day');
  const [sphereImgSrc, setSphereImgSrc] = useState<string>(
    activeVantage.panorama360Url || activeVantage.imageUrl,
  );
  const [isStepping, setIsStepping] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; startYaw: number; startPitch: number } | null>(
    null,
  );
  const sphereStageRef = useRef<HTMLDivElement | null>(null);

  // Flycam 3D Map state
  const [basemapMode, setBasemapMode] = useState<BasemapStyleMode>('satellite');
  const [mapPitch, setMapPitch] = useState<number>(activeVantage.pitch || 65);
  const [mapBearing, setMapBearing] = useState<number>(activeVantage.bearing || -30);
  const [mapZoom, setMapZoom] = useState<number>(activeVantage.zoom || 15);
  const [isOrbitingMap, setIsOrbitingMap] = useState<boolean>(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(
    destination.highlights[0]?.id ?? null,
  );

  const mapRef = useRef<MapRef | null>(null);
  const miniMapRef = useRef<MapRef | null>(null);

  useEffect(() => {
    const first = vantagePoints[0];
    if (!first) return;
    setSelectedVantageIndex(0);
    setSvLoading(true);
    setSvTimedOut(false);
    setSvResetCounter((c) => c + 1);
    setYaw(normalizeAngle360(first.streetViewHeading ?? first.bearing ?? 0));
    setSpherePitch(first.streetViewPitch ?? 0);
    setSphereImgSrc(first.panorama360Url || first.imageUrl);
    setMapPitch(first.pitch || 65);
    setMapBearing(first.bearing || -30);
    setMapZoom(first.zoom || 15);
    setActiveHotspotId(destination.highlights[0]?.id ?? null);
  }, [destination.id, vantagePoints, destination.highlights]);

  useEffect(() => {
    setSphereImgSrc(activeVantage.panorama360Url || activeVantage.imageUrl);
  }, [activeVantage.panorama360Url, activeVantage.imageUrl]);

  // Fallback timeout if Street View iframe takes too long or is blocked by network/policy
  useEffect(() => {
    if (cameraMode !== 'streetview' || !svLoading) return undefined;
    const timeoutId = window.setTimeout(() => {
      setSvLoading(false);
      setSvTimedOut(true);
    }, 5500);
    return () => window.clearTimeout(timeoutId);
  }, [cameraMode, svLoading, activeVantage.id, svResetCounter]);

  // Attach non-passive wheel listener for smooth zoom without React passive-listener console warnings
  useEffect(() => {
    if (cameraMode !== 'sphere-360') return undefined;
    const el = sphereStageRef.current;
    if (!el) return undefined;

    const handleNativeWheel = (event: WheelEvent) => {
      event.preventDefault();
      setFovZoom((prev) => {
        const next = prev - event.deltaY * 0.0008;
        return Math.max(1.08, Math.min(2.1, Number(next.toFixed(2))));
      });
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
    };
  }, [cameraMode]);

  const handleSelectVantage = useCallback(
    (index: number) => {
      const safeIndex = ((index % vantagePoints.length) + vantagePoints.length) % vantagePoints.length;
      const target = vantagePoints[safeIndex];
      if (!target) return;

      setIsStepping(true);
      window.setTimeout(() => setIsStepping(false), 320);

      setSelectedVantageIndex(safeIndex);
      setSvLoading(true);
      setSvTimedOut(false);
      setYaw(normalizeAngle360(target.streetViewHeading ?? target.bearing ?? 0));
      setSpherePitch(target.streetViewPitch ?? 0);
      setMapPitch(target.pitch || 65);
      setMapBearing(target.bearing || -30);
      setMapZoom(target.zoom || 15);

      const [lat, lng] = target.streetViewLatLng ?? target.coordinates;
      mapRef.current?.flyTo({
        center: [lng, lat],
        pitch: target.pitch || 65,
        bearing: target.bearing || 0,
        zoom: target.zoom || 15.2,
        duration: 1500,
        essential: true,
      });
      miniMapRef.current?.flyTo({
        center: [lng, lat],
        zoom: 13.5,
        duration: 900,
        essential: true,
      });
    },
    [vantagePoints],
  );

  useEffect(() => {
    if (cameraMode === 'sphere-360' && isAutoPanning && !isDragging) {
      const timer = window.setInterval(() => {
        setYaw((prev) => normalizeAngle360(prev + 0.65));
      }, 30);
      return () => window.clearInterval(timer);
    }

    if (cameraMode === 'flycam-map' && isOrbitingMap) {
      const timer = window.setInterval(() => {
        setMapBearing((prev) => {
          const next = normalizeAngle360(prev + 1.2);
          mapRef.current?.rotateTo(next, { duration: 0 });
          return next;
        });
      }, 45);
      return () => window.clearInterval(timer);
    }

    return undefined;
  }, [cameraMode, isAutoPanning, isDragging, isOrbitingMap]);

  const handleSpherePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setIsAutoPanning(false);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startYaw: yaw,
      startPitch: spherePitch,
    };
  };

  const handleSpherePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setYaw(normalizeAngle360(dragStartRef.current.startYaw - dx * 0.28));
    setSpherePitch(Math.max(-28, Math.min(28, dragStartRef.current.startPitch + dy * 0.16)));
  };

  const handleSpherePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleSphereKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setIsAutoPanning(false);
      setYaw((prev) => normalizeAngle360(prev - 12));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setIsAutoPanning(false);
      setYaw((prev) => normalizeAngle360(prev + 12));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSpherePitch((prev) => Math.max(-28, prev - 5));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSpherePitch((prev) => Math.min(28, prev + 5));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setFovZoom((z) => Math.min(2.1, Number((z + 0.15).toFixed(2))));
    } else if (e.key === '-') {
      e.preventDefault();
      setFovZoom((z) => Math.max(1.08, Number((z - 0.15).toFixed(2))));
    }
  }, []);

  const handleResetView = () => {
    if (cameraMode === 'streetview') {
      setSvLoading(true);
      setSvTimedOut(false);
      setSvResetCounter((c) => c + 1);
    } else if (cameraMode === 'sphere-360') {
      setIsAutoPanning(false);
      setYaw(normalizeAngle360(activeVantage.streetViewHeading ?? activeVantage.bearing ?? 0));
      setSpherePitch(activeVantage.streetViewPitch ?? 0);
      setFovZoom(1.25);
    } else {
      setIsOrbitingMap(false);
      handleSelectVantage(selectedVantageIndex);
    }
  };

  const highlightHotspots = useMemo(() => {
    const [baseLat, baseLng] = activeVantage.streetViewLatLng ?? destination.coordinates;
    const yawSlots = [15, 105, 195, 285];
    const pitchSlots = [4, -4, 6, -2];
    const mapOffsets: Array<[number, number]> = [
      [0.0024, -0.0028],
      [-0.0028, 0.0034],
      [0.0036, 0.0032],
      [-0.002, -0.0036],
    ];
    return destination.highlights.map((hl, idx) => {
      const offset = mapOffsets[idx % mapOffsets.length]!;
      return {
        highlight: hl,
        yawAngle: yawSlots[idx % yawSlots.length]!,
        pitchAngle: pitchSlots[idx % pitchSlots.length]!,
        lat: baseLat + offset[0],
        lng: baseLng + offset[1],
      };
    });
  }, [destination, activeVantage]);

  const mapStyles = useMemo(() => {
    if (basemapMode === 'satellite') {
      return { light: SATELLITE_3D_STYLE, dark: SATELLITE_3D_STYLE };
    }
    return undefined;
  }, [basemapMode]);

  const lightingFilterClass =
    lighting === 'dawn'
      ? 'sepia-[.16] saturate-[1.25] hue-rotate-[-8deg] brightness-105'
      : lighting === 'sunset'
        ? 'sepia-[.26] saturate-[1.4] contrast-[1.06] brightness-95'
        : 'saturate-[1.08] contrast-[1.02]';

  const svEmbedUrl = useMemo(() => buildGoogleStreetViewEmbedUrl(activeVantage), [activeVantage]);
  const svExternalUrl = useMemo(() => buildGoogleStreetViewExternalUrl(activeVantage), [activeVantage]);
  const searchUrl = buildExploreSearchUrl(destination.province, destination.suggestedOrigin);
  const travelUrl = buildExploreTravelUrl(destination.province, destination.suggestedOrigin);
  const stripTranslatePercent = -(normalizeAngle360(yaw) / 360) * 100;

  return {
    vantagePoints,
    selectedVantageIndex,
    activeVantage,
    cameraMode,
    setCameraMode,
    isFullscreen,
    setIsFullscreen,
    svResetCounter,
    svLoading,
    setSvLoading,
    svTimedOut,
    setSvTimedOut,
    miniMapExpanded,
    setMiniMapExpanded,
    miniMapPinned,
    setMiniMapPinned,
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
  };
}

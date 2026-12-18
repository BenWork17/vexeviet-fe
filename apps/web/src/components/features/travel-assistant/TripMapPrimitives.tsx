'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Landmark,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Scan,
  Trees,
  Utensils,
  Waves,
} from 'lucide-react';
import { cn } from '@vexeviet/ui';
import { MapRoute, MarkerContent, RouteMarker, RouteProgress, useMap } from '@/components/ui/map';
import type { PlaceCategory } from './types';
import { CATEGORY_THEMES } from './data/map-styles';
import { fetchWikiImage } from './services/external-apis';

export type MapColors = { ink: string; route: string; progress: string };

export function resolveMapColors(): MapColors {
  return {
    ink: '#0F172A',
    route: '#F97316',
    progress: '#0D9488',
  };
}

export function CategoryIcon({
  category,
  size = 14,
  className,
}: {
  category: PlaceCategory;
  size?: number;
  className?: string;
}) {
  switch (category) {
    case 'beach':
      return <Waves size={size} className={className} aria-hidden="true" />;
    case 'food':
      return <Utensils size={size} className={className} aria-hidden="true" />;
    case 'culture':
      return <Compass size={size} className={className} aria-hidden="true" />;
    case 'nature':
      return <Trees size={size} className={className} aria-hidden="true" />;
    case 'landmark':
    default:
      return <Landmark size={size} className={className} aria-hidden="true" />;
  }
}

export const LandmarkImage = ({
  wikiSlug,
  name,
  imageUrl,
  category,
}: {
  wikiSlug?: string;
  name: string;
  imageUrl?: string;
  category?: PlaceCategory;
}) => {
  const [src, setSrc] = useState(imageUrl || '');
  const [loading, setLoading] = useState(!imageUrl && Boolean(wikiSlug));
  const triedWikiRef = useRef(false);

  useEffect(() => {
    let active = true;
    triedWikiRef.current = false;

    if (imageUrl) {
      setSrc(imageUrl);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    if (!wikiSlug) {
      setSrc('');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    triedWikiRef.current = true;
    fetchWikiImage(wikiSlug, name).then((url) => {
      if (active) {
        setSrc(url);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [imageUrl, wikiSlug, name]);

  const theme = category ? CATEGORY_THEMES[category] : null;

  if (loading) {
    return (
      <div
        className="tm-image-fallback is-loading"
        style={theme ? { background: theme.gradient } : undefined}
        role="status"
        aria-live="polite"
      >
        {category ? <CategoryIcon category={category} size={20} /> : <MapPin size={20} />}
      </div>
    );
  }

  if (!src) {
    return (
      <div
        className="tm-image-fallback"
        style={theme ? { background: theme.gradient } : undefined}
        aria-hidden="true"
      >
        {category ? <CategoryIcon category={category} size={22} /> : <MapPin size={22} />}
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={name}
      loading="lazy"
      className="tm-image"
      onError={() => {
        if (!triedWikiRef.current && wikiSlug) {
          triedWikiRef.current = true;
          fetchWikiImage(wikiSlug, name).then((url) => {
            setSrc(url || '');
          });
          return;
        }
        setSrc('');
      }}
    />
  );
};

export const SimulatedDayRoute = memo(function SimulatedDayRoute({
  coordinates,
  routeColor,
  progressColor,
  canSimulateRoute,
  getProgress,
  subscribeProgress,
}: {
  coordinates: [number, number][];
  routeColor: string;
  progressColor: string;
  canSimulateRoute: boolean;
  getProgress: () => number;
  subscribeProgress: (listener: (progress: number) => void) => () => void;
}) {
  const [progress, setProgress] = useState(getProgress);

  useEffect(() => {
    setProgress(getProgress());
    return subscribeProgress(setProgress);
  }, [getProgress, subscribeProgress]);

  return (
    <>
      {/* Outer luminous color halo */}
      <MapRoute
        id="day-road-glow"
        coordinates={coordinates}
        color={routeColor}
        width={13}
        opacity={0.22}
        interactive={false}
      />

      {/* Crisp white casing for strong legibility on colorful streets & satellite */}
      <MapRoute
        id="day-road-casing"
        coordinates={coordinates}
        color="#FFFFFF"
        width={8}
        opacity={0.92}
        interactive={false}
      />

      {/* Primary vibrant route line + animated progress trail */}
      <MapRoute
        id="day-road-route"
        coordinates={coordinates}
        color={routeColor}
        width={4.5}
        opacity={0.94}
        progress={progress}
        interactive={false}
      >
        <RouteProgress color={progressColor} width={6} opacity={1} />
        {canSimulateRoute && progress > 0 && (
          <RouteMarker at="progress" anchor="center">
            <MarkerContent className="tm-route-beacon">
              <span className="tm-route-beacon-ring" aria-hidden="true" />
              <Navigation size={13} aria-hidden="true" />
            </MarkerContent>
          </RouteMarker>
        )}
      </MapRoute>

      {/* Subtle directional dashes over the core route */}
      <MapRoute
        id="day-road-dashes"
        coordinates={coordinates}
        color="#FFFFFF"
        width={1.75}
        opacity={0.72}
        dashArray={[2, 3.5]}
        interactive={false}
      />
    </>
  );
});

export function MapViewportSync({
  center,
  zoom,
  boundsPoints,
  fitTrigger,
  focusedPlace,
}: {
  center: { lat: number; lng: number };
  zoom: number;
  boundsPoints: Array<{ lat: number; lng: number }>;
  fitTrigger: number;
  focusedPlace: { lat: number; lng: number } | null;
}) {
  const { map, isLoaded } = useMap();
  const lastCityKeyRef = useRef<string>('');
  const lastFitTriggerRef = useRef<number>(fitTrigger);

  const fitCityBounds = useCallback(
    (duration = 750) => {
      if (!map || !isLoaded) return;
      if (boundsPoints.length < 2) {
        map.flyTo({
          center: [center.lng, center.lat],
          zoom,
          duration,
          essential: true,
        });
        return;
      }

      let minLng = Number.POSITIVE_INFINITY;
      let maxLng = Number.NEGATIVE_INFINITY;
      let minLat = Number.POSITIVE_INFINITY;
      let maxLat = Number.NEGATIVE_INFINITY;

      boundsPoints.forEach((pt) => {
        if (pt.lng < minLng) minLng = pt.lng;
        if (pt.lng > maxLng) maxLng = pt.lng;
        if (pt.lat < minLat) minLat = pt.lat;
        if (pt.lat > maxLat) maxLat = pt.lat;
      });

      const isMobile =
        typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

      map.fitBounds(
        [
          [minLng, minLat],
          [maxLng, maxLat],
        ],
        {
          padding: isMobile
            ? { top: 82, right: 44, bottom: 130, left: 44 }
            : { top: 96, right: 86, bottom: 148, left: 72 },
          maxZoom: 13.5,
          duration,
          essential: true,
        },
      );
    },
    [boundsPoints, center.lat, center.lng, isLoaded, map, zoom],
  );

  // Fit bounds when destination city changes
  useEffect(() => {
    if (!map || !isLoaded) return;
    const cityKey = `${center.lat.toFixed(3)},${center.lng.toFixed(3)},${boundsPoints.length}`;
    if (lastCityKeyRef.current === cityKey) return;
    lastCityKeyRef.current = cityKey;
    fitCityBounds(700);
  }, [boundsPoints.length, center.lat, center.lng, fitCityBounds, isLoaded, map]);

  // Fit bounds when user clicks "Toàn cảnh" button
  useEffect(() => {
    if (!map || !isLoaded) return;
    if (lastFitTriggerRef.current === fitTrigger) return;
    lastFitTriggerRef.current = fitTrigger;
    fitCityBounds(650);
  }, [fitCityBounds, fitTrigger, isLoaded, map]);

  // Ease to selected place with vertical offset so popup stays framed
  useEffect(() => {
    if (!map || !isLoaded || !focusedPlace) return;

    if (window.matchMedia('(max-width: 767px)').matches) {
      map.easeTo({
        center: [focusedPlace.lng, focusedPlace.lat],
        zoom: Math.max(map.getZoom(), 13),
        duration: 450,
        essential: true,
      });
      return;
    }

    const container = map.getContainer();
    const point = map.project([focusedPlace.lng, focusedPlace.lat]);
    const targetY = container.clientHeight * 0.7;
    const adjustedCenter = map.unproject([
      point.x,
      point.y + container.clientHeight / 2 - targetY,
    ]);

    map.easeTo({
      center: adjustedCenter,
      duration: 480,
      essential: true,
    });
  }, [focusedPlace, isLoaded, map]);

  return null;
}

export function MapStyleErrorGuard({
  styleKey,
  onStyleFallback,
}: {
  styleKey: string;
  onStyleFallback: () => void;
}) {
  const { map, isLoaded } = useMap();
  const callbackRef = useRef(onStyleFallback);
  callbackRef.current = onStyleFallback;

  // Replace italic glyph fonts on vector symbol layers with upright Noto Sans Regular
  // so Vietnamese stacked diacritics (Ơ, Ồ, Ẩ, Ệ, Ử) render cleanly without clipping.
  useEffect(() => {
    if (!map || !isLoaded) return;
    const style = map.getStyle();
    if (!style?.layers) return;

    for (const layer of style.layers) {
      if (layer.type !== 'symbol') continue;
      const layout = layer.layout as Record<string, unknown> | undefined;
      const textFont = layout?.['text-font'];
      if (
        Array.isArray(textFont) &&
        textFont.some((font) => typeof font === 'string' && /italic/i.test(font))
      ) {
        try {
          const uprightFonts = textFont.map((font) =>
            typeof font === 'string'
              ? font.replace(/Italic/gi, 'Regular').replace(/Regular Regular/gi, 'Regular').trim()
              : font,
          );
          map.setLayoutProperty(layer.id, 'text-font', uprightFonts);
        } catch {
          // Ignore styles where glyph stack differs
        }
      }
    }
  }, [isLoaded, map, styleKey]);

  useEffect(() => {
    if (!map) return;
    let errorCount = 0;

    const handleError = (event: { error?: { status?: number; message?: string } }) => {
      const status = event?.error?.status;
      const msg = event?.error?.message ?? '';
      // Trigger fallback on tile/style network failures (e.g. 403/404/500/CORS/timeout)
      if (status && status >= 400) {
        errorCount += 1;
      } else if (/failed to fetch|load|style|source/i.test(msg)) {
        errorCount += 1;
      }
      if (errorCount >= 3) {
        callbackRef.current();
      }
    };

    map.on('error', handleError);
    return () => {
      map.off('error', handleError);
    };
  }, [map, styleKey]);

  return null;
}

export function MapHudControls({
  is3D,
  onToggle3D,
  onFitBounds,
  onLocateUser,
  isLocating,
}: {
  is3D: boolean;
  onToggle3D: () => void;
  onFitBounds: () => void;
  onLocateUser: () => void;
  isLocating: boolean;
}) {
  const { map } = useMap();
  const [bearing, setBearing] = useState(0);

  useEffect(() => {
    if (!map) return;
    const syncOrientation = () => {
      setBearing(map.getBearing());
    };
    map.on('rotate', syncOrientation);
    map.on('pitch', syncOrientation);
    syncOrientation();
    return () => {
      map.off('rotate', syncOrientation);
      map.off('pitch', syncOrientation);
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;
    map.easeTo({
      pitch: is3D ? 52 : 0,
      bearing: is3D ? -14 : 0,
      duration: 600,
      essential: true,
    });
  }, [is3D, map]);

  const handleZoomIn = () => map?.zoomTo(map.getZoom() + 1, { duration: 280 });
  const handleZoomOut = () => map?.zoomTo(map.getZoom() - 1, { duration: 280 });
  const handleResetNorth = () => {
    map?.resetNorthPitch({ duration: 400 });
    if (is3D) onToggle3D();
  };

  return (
    <div className="tm-hud-controls" role="toolbar" aria-label="Điều khiển bản đồ">
      <div className="tm-hud-group">
        <button
          type="button"
          onClick={handleZoomIn}
          className="tm-hud-btn"
          aria-label="Phóng to bản đồ"
          title="Phóng to"
        >
          <Plus size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          className="tm-hud-btn"
          aria-label="Thu nhỏ bản đồ"
          title="Thu nhỏ"
        >
          <Minus size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="tm-hud-group">
        <button
          type="button"
          onClick={onToggle3D}
          aria-pressed={is3D}
          className={cn('tm-hud-btn tm-hud-btn--3d', is3D && 'is-active')}
          aria-label={is3D ? 'Chuyển sang bản đồ 2D phẳng' : 'Bật góc nhìn nghiêng 3D'}
          title={is3D ? 'Tắt góc nghiêng 3D' : 'Bật góc nghiêng 3D'}
        >
          <Box size={15} aria-hidden="true" />
          <span className="tm-hud-3d-tag">3D</span>
        </button>
        <button
          type="button"
          onClick={onFitBounds}
          className="tm-hud-btn"
          aria-label="Thu phóng vừa toàn bộ địa điểm"
          title="Toàn cảnh tuyến"
        >
          <Scan size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onLocateUser}
          disabled={isLocating}
          className="tm-hud-btn"
          aria-label="Định vị vị trí hiện tại"
          title="Vị trí của tôi"
        >
          <LocateFixed size={16} className={cn(isLocating && 'animate-spin')} aria-hidden="true" />
        </button>
        {(Math.abs(bearing) > 2 || is3D) && (
          <button
            type="button"
            onClick={handleResetNorth}
            className="tm-hud-btn"
            aria-label="Đặt lại hướng Bắc"
            title="Về hướng Bắc"
          >
            <Compass
              size={16}
              style={{ transform: `rotate(${-bearing}deg)` }}
              aria-hidden="true"
            />
          </button>
        )}
      </div>
    </div>
  );
}

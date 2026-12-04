'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ANALYSIS_STEPS,
  DAY_ROUTE_COLORS,
  DEFAULT_DAY_ROUTE_COLOR,
  MAX_TRIP_DAYS,
  type AnalysisMeta,
  type AnalysisResult,
  type AnalysisState,
  type DayPlan,
  type DayRoutePreview,
  type DeparturePoint,
  type NominatimResult,
  type PlaceCategory,
  type PlannerTab,
  type RouteDirectionStep,
  type TravelPlace,
} from '../types';
import { CITY_TRANSPORT_OPTIONS, resolveCityGuide } from '../data/city-guides';
import { getOSRMRoute, reverseGeocode, searchDeparture } from '../services/external-apis';
import { analyzeTrip } from '@/lib/api/travel';
import {
  createEmptyDayPlans,
  distributePlacesAcrossDays,
  estimateTravelHours,
  fitDayPlansToCount,
  getClosedSuggestedRoute,
  getDayVisitHours,
  getMapCenter,
  getMapZoom,
  getRouteDistance,
  getTransportProfile,
  movePlaceBetweenDayPlans,
  toDeparturePoint,
  toLngLat,
} from '../utils/itinerary-helpers';
import { resolveMapColors, type MapColors } from '../TripMapPrimitives';
import { useRouteSimulation } from './useRouteSimulation';

function buildStarterIds(places: TravelPlace[]): string[] {
  return places.slice(0, Math.min(3, places.length)).map((place) => place.id);
}

function buildStarterPlans(places: TravelPlace[]): DayPlan[] {
  return [{ day: 1, startTime: '08:00', placeIds: buildStarterIds(places) }];
}

function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalIsoDate(raw?: string | null): Date {
  if (raw) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const parsed = new Date(year, month - 1, day);
      if (
        parsed.getFullYear() === year &&
        parsed.getMonth() === month - 1 &&
        parsed.getDate() === day
      ) {
        return parsed;
      }
    }
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Computes the matching return date for an N-day itinerary in local time
 * (e.g. 1-day trip returns same day; 3-day trip = departureDate + 2 days).
 */
export function computeReturnDate(
  departureDate: string | null | undefined,
  dayCount: number,
): string {
  const start = parseLocalIsoDate(departureDate);
  const safeDays = Math.max(1, Math.min(MAX_TRIP_DAYS, Math.floor(dayCount) || 1));
  const offsetDays = Math.max(0, safeDays - 1);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offsetDays);
  return formatLocalIsoDate(end);
}

export function buildBusSearchUrl(
  origin?: string,
  destination?: string,
  departureDate?: string | null,
): string {
  const params = new URLSearchParams();
  if (origin?.trim()) params.set('origin', origin.trim());
  if (destination?.trim()) params.set('destination', destination.trim());
  if (departureDate?.trim()) params.set('departureDate', departureDate.trim());
  params.set('passengers', '1');
  return `/search?${params.toString()}`;
}

export function buildRoundTripBusSearchUrl(
  origin: string | undefined,
  destination: string | undefined,
  departureDate: string | null | undefined,
  dayCount: number,
): string {
  const resolvedDepartureDate = formatLocalIsoDate(parseLocalIsoDate(departureDate));
  const returnDate = computeReturnDate(resolvedDepartureDate, dayCount);
  const params = new URLSearchParams();
  if (origin?.trim()) params.set('origin', origin.trim());
  if (destination?.trim()) params.set('destination', destination.trim());
  params.set('departureDate', resolvedDepartureDate);
  params.set('returnDate', returnDate);
  params.set('tripType', 'round-trip');
  params.set('passengers', '1');
  return `/search?${params.toString()}`;
}

export function useTripPlanner(
  destination: string,
  departureDate?: string | null,
  origin?: string,
) {
  const guide = useMemo(() => resolveCityGuide(destination), [destination]);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => buildStarterIds(guide.places));
  const [userPreference, setUserPreference] = useState('');
  const [dayCount, setDayCount] = useState(1);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [dayPlans, setDayPlans] = useState<DayPlan[]>(() => buildStarterPlans(guide.places));
  const [draggedPlaceId, setDraggedPlaceId] = useState<string | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<TravelPlace | null>(null);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<PlaceCategory | 'all'>('all');
  const [activeTab, setActiveTab] = useState<PlannerTab>('discover');
  const [compactMap, setCompactMap] = useState(false);
  const [selectedActivitiesByPlace, setSelectedActivitiesByPlace] = useState<
    Record<string, string[]>
  >({});
  // Default to "Xe máy" (index 1) so one-click AI analysis & OSRM routing work out of the box
  const [selectedLocalTransportIndex, setSelectedLocalTransportIndex] = useState<number | null>(1);
  const [analysisState, setAnalysisState] = useState<AnalysisState>('idle');
  const [analysisStepIndex, setAnalysisStepIndex] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [analysisMeta, setAnalysisMeta] = useState<AnalysisMeta | null>(null);
  const [expandedPlaceId, setExpandedPlaceId] = useState<string | null>(null);
  const [expandedStopIndexes, setExpandedStopIndexes] = useState<number[]>([]);
  const [departurePoint, setDeparturePoint] = useState<DeparturePoint>(() =>
    toDeparturePoint(guide.startPoint),
  );
  const [departureQuery, setDepartureQuery] = useState(guide.startPoint.name);
  const [departureSuggestions, setDepartureSuggestions] = useState<NominatimResult[]>([]);
  const [departureLoading, setDepartureLoading] = useState(false);
  const [departureError, setDepartureError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [roadRoute, setRoadRoute] = useState<Array<[number, number]>>([]);
  const [routeDirections, setRouteDirections] = useState<RouteDirectionStep[][]>([]);
  const [directionsExpanded, setDirectionsExpanded] = useState(false);
  const [activeDirectionId, setActiveDirectionId] = useState<string | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [mapFocusCenter, setMapFocusCenter] = useState(() =>
    getMapCenter([guide.startPoint, ...guide.places]),
  );
  const [mapColors, setMapColors] = useState<MapColors | null>(null);

  const [landmarkError, setLandmarkError] = useState<string | null>(null);
  const [transportError, setTransportError] = useState<string | null>(null);
  const [departurePointError, setDeparturePointError] = useState<string | null>(null);

  const selectedPlaces = useMemo(
    () => guide.places.filter((place) => selectedIds.includes(place.id)),
    [guide.places, selectedIds],
  );
  const filteredPlaces = useMemo(
    () =>
      categoryFilter === 'all'
        ? guide.places
        : guide.places.filter((place) => place.category === categoryFilter),
    [categoryFilter, guide.places],
  );
  const placesById = useMemo(
    () => new Map(guide.places.map((place) => [place.id, place])),
    [guide.places],
  );
  const selectedPlacesByDay = useMemo(
    () =>
      dayPlans.map(
        (plan) => plan.placeIds.map((id) => placesById.get(id)).filter(Boolean) as TravelPlace[],
      ),
    [dayPlans, placesById],
  );
  const activeDayPlaces = useMemo(
    () => selectedPlacesByDay[activeDayIndex] ?? [],
    [activeDayIndex, selectedPlacesByDay],
  );
  const localTransport =
    selectedLocalTransportIndex === null
      ? null
      : CITY_TRANSPORT_OPTIONS[selectedLocalTransportIndex] ?? null;
  const placeCost = selectedPlaces.reduce((total, place) => total + place.cost, 0);

  const suggestedRoute = useMemo(
    () => getClosedSuggestedRoute(departurePoint, activeDayPlaces),
    [activeDayPlaces, departurePoint],
  );
  const routeDistance = useMemo(() => getRouteDistance(suggestedRoute), [suggestedRoute]);
  const mapFocusZoom = useMemo(() => Math.max(11, getMapZoom(guide.places)), [guide]);

  const effectiveRoadRoute = useMemo<Array<[number, number]>>(() => {
    if (roadRoute.length > 1) return roadRoute;
    if (suggestedRoute.length > 1 && routeError) {
      return suggestedRoute.map((pt) => [pt.lat, pt.lng]);
    }
    return [];
  }, [roadRoute, routeError, suggestedRoute]);

  const roadRouteLngLat = useMemo(() => toLngLat(effectiveRoadRoute), [effectiveRoadRoute]);
  const activeDirectionStep = useMemo(
    () => routeDirections.flat().find((step) => step.id === activeDirectionId) ?? null,
    [activeDirectionId, routeDirections],
  );
  const activeDirectionLngLat = useMemo(
    () => toLngLat(activeDirectionStep?.points ?? []),
    [activeDirectionStep],
  );

  const dayRoutePreviews = useMemo<DayRoutePreview[]>(
    () =>
      selectedPlacesByDay.map((places, index) => {
        const plan = dayPlans[index];
        const route = getClosedSuggestedRoute(departurePoint, places);
        const distanceKm = getRouteDistance(route);
        const visitHours = getDayVisitHours(places);
        const travelHours = estimateTravelHours(distanceKm);

        return {
          day: index + 1,
          startTime: plan?.startTime ?? '08:00',
          color: DAY_ROUTE_COLORS[index % DAY_ROUTE_COLORS.length] ?? DEFAULT_DAY_ROUTE_COLOR,
          places,
          route,
          visitHours,
          travelHours,
          totalHours: visitHours + travelHours,
          distanceKm,
        };
      }),
    [dayPlans, departurePoint, selectedPlacesByDay],
  );

  const selectedPlaceDayMeta = useMemo(() => {
    const meta = new Map<string, { day: number; color: string; order: number }>();
    dayRoutePreviews.forEach((day) => {
      day.places.forEach((place, index) => {
        meta.set(place.id, { day: day.day, color: day.color, order: index + 1 });
      });
    });
    return meta;
  }, [dayRoutePreviews]);

  const activeDayPreview = dayRoutePreviews[activeDayIndex] ?? null;
  const activeDayColor = activeDayPreview?.color ?? DEFAULT_DAY_ROUTE_COLOR;

  const simulation = useRouteSimulation({
    activeDayPlaces,
    roadRoute: effectiveRoadRoute,
    suggestedRoute,
    routeLoading,
  });

  useEffect(() => {
    const nextDeparturePoint = toDeparturePoint(guide.startPoint);
    setSelectedIds(buildStarterIds(guide.places));
    setUserPreference('');
    setDayCount(1);
    setActiveDayIndex(0);
    setDayPlans(buildStarterPlans(guide.places));
    setDraggedPlaceId(null);
    setSelectedPlace(null);
    setHoveredPlaceId(null);
    setCategoryFilter('all');
    setSelectedLocalTransportIndex(1);
    setExpandedPlaceId(null);
    setExpandedStopIndexes([]);
    setAnalysisState('idle');
    setAnalysisStepIndex(0);
    setAnalysisResult(null);
    setAnalysisMeta(null);
    setDeparturePoint(nextDeparturePoint);
    setDepartureQuery(nextDeparturePoint.label);
    setDepartureSuggestions([]);
    setDepartureError(null);
    setMapFocusCenter(getMapCenter([nextDeparturePoint, ...guide.places]));
    setRoadRoute([]);
    setRouteDirections([]);
    setRouteError(null);
    simulation.resetSimulationAll();
    setLandmarkError(null);
    setTransportError(null);
    setDeparturePointError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guide]);

  useEffect(() => {
    if (analysisState !== 'loading') return;
    const interval = window.setInterval(() => {
      setAnalysisStepIndex((current) => (current + 1) % ANALYSIS_STEPS.length);
    }, 1200);
    return () => window.clearInterval(interval);
  }, [analysisState]);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const sync = () => setCompactMap(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    setMapColors(resolveMapColors());
  }, []);

  useEffect(() => {
    setDayPlans((current) =>
      fitDayPlansToCount(current, dayCount, selectedIds, guide.places, departurePoint),
    );
    setActiveDayIndex((current) => Math.min(current, dayCount - 1));
  }, [dayCount, departurePoint, guide.places, selectedIds]);

  useEffect(() => {
    const query = departureQuery.trim();
    if (query.length < 2 || query === departurePoint.label) {
      setDepartureSuggestions([]);
      setDepartureLoading(false);
      return;
    }

    let cancelled = false;
    setDepartureLoading(true);
    const timeout = window.setTimeout(async () => {
      try {
        const suggestions = await searchDeparture(query);
        if (!cancelled) {
          setDepartureSuggestions(suggestions);
          setDepartureError(null);
        }
      } catch {
        if (!cancelled) {
          setDepartureSuggestions([]);
          setDepartureError('Không thể tải gợi ý địa chỉ');
        }
      } finally {
        if (!cancelled) setDepartureLoading(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [departurePoint.label, departureQuery]);

  useEffect(() => {
    if (suggestedRoute.length < 2) {
      setRoadRoute([]);
      setRouteDirections([]);
      setRouteLoading(false);
      setRouteError(null);
      return;
    }

    let cancelled = false;
    setRouteLoading(true);
    setRouteError(null);

    getOSRMRoute(suggestedRoute, getTransportProfile(null, localTransport))
      .then((route) => {
        if (!cancelled) {
          setRoadRoute(route.geometry);
          setRouteDirections(route.legs);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRoadRoute([]);
          setRouteDirections([]);
          setRouteError('Tuyến OSRM tạm gián đoạn — đang dùng đường nối trực tiếp');
        }
      })
      .finally(() => {
        if (!cancelled) setRouteLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [localTransport, suggestedRoute]);

  const resetAnalysis = () => {
    setAnalysisState('idle');
    setAnalysisStepIndex(0);
    setAnalysisMeta(null);
    simulation.resetRouteSimulation();
  };

  const updateDayCount = (nextDayCount: number) => {
    setDayCount(Math.max(1, Math.min(MAX_TRIP_DAYS, nextDayCount)));
    resetAnalysis();
  };

  const autoDistributeSelectedPlaces = () => {
    setDayPlans(distributePlacesAcrossDays(selectedPlaces, departurePoint, dayCount));
    setActiveDayIndex(0);
    resetAnalysis();
  };

  const clearSelectedPlaces = () => {
    setSelectedIds([]);
    setDayPlans(createEmptyDayPlans(dayCount));
    setSelectedPlace(null);
    resetAnalysis();
  };

  const applyStarterItinerary = () => {
    const starterIds = buildStarterIds(guide.places);
    setSelectedIds(starterIds);
    setDayCount(1);
    setActiveDayIndex(0);
    setDayPlans([{ day: 1, startTime: '08:00', placeIds: starterIds }]);
    resetAnalysis();
  };

  const movePlaceToDay = (placeId: string, targetDayIndex: number, targetIndex?: number) => {
    if (!selectedIds.includes(placeId)) {
      setSelectedIds((current) => [...current, placeId]);
    }
    setDayPlans((current) =>
      movePlaceBetweenDayPlans(current, placeId, targetDayIndex, targetIndex),
    );
    setActiveDayIndex(targetDayIndex);
    resetAnalysis();
  };

  const updateDayStartTime = (dayIndex: number, startTime: string) => {
    setDayPlans((current) =>
      current.map((plan, index) => (index === dayIndex ? { ...plan, startTime } : plan)),
    );
    resetAnalysis();
  };

  const handlePlaceDrop = (targetDayIndex: number, targetIndex?: number) => {
    if (!draggedPlaceId) return;
    movePlaceToDay(draggedPlaceId, targetDayIndex, targetIndex);
    setDraggedPlaceId(null);
  };

  const togglePlace = (id: string) => {
    const isRemoving = selectedIds.includes(id);
    if (isRemoving) {
      setSelectedIds((current) => current.filter((item) => item !== id));
      setDayPlans((plans) =>
        plans.map((plan) => ({
          ...plan,
          placeIds: plan.placeIds.filter((placeId) => placeId !== id),
        })),
      );
    } else {
      setSelectedIds((current) => (current.includes(id) ? current : [...current, id]));
      setDayPlans((plans) => movePlaceBetweenDayPlans(plans, id, activeDayIndex));
    }
    resetAnalysis();
  };

  const addPlaceToTrip = (id: string, targetDayIndex?: number) => {
    const dayIdx = targetDayIndex ?? activeDayIndex;
    if (!selectedIds.includes(id)) {
      setSelectedIds((current) => [...current, id]);
    }
    setDayPlans((plans) => movePlaceBetweenDayPlans(plans, id, dayIdx));
    setActiveDayIndex(dayIdx);
    resetAnalysis();
    setSelectedPlace(null);
  };

  const togglePlaceActivity = (placeId: string, activity: string) => {
    setSelectedActivitiesByPlace((current) => {
      const selectedActivities = current[placeId] ?? [];
      const nextActivities = selectedActivities.includes(activity)
        ? selectedActivities.filter((item) => item !== activity)
        : [...selectedActivities, activity];
      return { ...current, [placeId]: nextActivities };
    });
  };

  const updateDepartureMarker = (lat: number, lon: number, label: string) => {
    setDeparturePoint({ name: label, label, lat, lng: lon });
    setDepartureQuery(label);
    setDepartureSuggestions([]);
    setDepartureError(null);
    setMapFocusCenter({ lat, lng: lon });
    resetAnalysis();
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setDepartureError('Trình duyệt không hỗ trợ định vị');
      return;
    }
    setIsLocating(true);
    setDepartureError(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        try {
          const label = await reverseGeocode(lat, lon);
          updateDepartureMarker(lat, lon, label);
        } catch {
          setDepartureError('Không thể lấy địa chỉ từ vị trí hiện tại');
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setDepartureError('Không thể truy cập vị trí hiện tại');
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const startAnalysis = async () => {
    setLandmarkError(null);
    setTransportError(null);
    setDeparturePointError(null);

    if (selectedPlaces.length < 2) {
      setLandmarkError('Vui lòng chọn ít nhất 2 địa điểm');
      return;
    }
    if (!localTransport) {
      setTransportError('Vui lòng chọn phương tiện di chuyển');
      return;
    }
    if (!departurePoint) {
      setDeparturePointError('Vui lòng nhập điểm xuất phát');
      return;
    }
    if (analysisState === 'loading') return;

    setActiveTab('ai');
    setAnalysisState('loading');
    setAnalysisStepIndex(0);
    setAnalysisResult(null);
    setAnalysisMeta(null);

    try {
      const { result, meta } = await analyzeTrip({
        origin: origin?.trim() || null,
        destination: destination || guide.center,
        departureDate: departureDate || null,
        userPreference: userPreference.trim() || null,
        departurePoint: {
          label: departurePoint.label,
          lat: departurePoint.lat,
          lng: departurePoint.lng,
        },
        dayCount,
        localTransportId: localTransport.id,
        selectedPlaces: selectedPlaces.map((place) => ({
          id: place.id,
          name: place.name,
          category: place.category,
          description: place.description,
          cost: place.cost,
          durationHours: place.durationHours,
          bestTime: place.bestTime,
          lat: place.lat,
          lng: place.lng,
          selectedActivities: selectedActivitiesByPlace[place.id] ?? [],
        })),
        dayPlans: dayPlans.map((plan) => ({
          day: plan.day,
          startTime: plan.startTime,
          placeIds: plan.placeIds,
        })),
      });
      setAnalysisResult(result);
      setAnalysisMeta(meta);
      setAnalysisState('complete');
    } catch (error) {
      setAnalysisState('idle');
      setLandmarkError(error instanceof Error ? error.message : 'Lỗi phân tích AI');
    }
  };

  return {
    guide,
    selectedIds,
    selectedPlaces,
    filteredPlaces,
    categoryFilter,
    setCategoryFilter,
    hoveredPlaceId,
    setHoveredPlaceId,
    activeTab,
    setActiveTab,
    userPreference,
    setUserPreference,
    dayCount,
    activeDayIndex,
    setActiveDayIndex,
    activeDayColor,
    draggedPlaceId,
    setDraggedPlaceId,
    selectedPlace,
    setSelectedPlace,
    compactMap,
    selectedActivitiesByPlace,
    selectedLocalTransportIndex,
    setSelectedLocalTransportIndex,
    localTransport,
    placeCost,
    routeDistance,
    mapFocusCenter,
    mapFocusZoom,
    mapColors,
    roadRouteLngLat,
    activeDirectionLngLat,
    dayRoutePreviews,
    selectedPlaceDayMeta,
    activeDayPlaces,
    activeDayPreview,
    departurePoint,
    departureQuery,
    setDepartureQuery,
    departureSuggestions,
    departureLoading,
    departureError,
    setDepartureError,
    isLocating,
    routeDirections,
    directionsExpanded,
    setDirectionsExpanded,
    setActiveDirectionId,
    routeLoading,
    routeError,
    analysisState,
    analysisStepIndex,
    analysisResult,
    analysisMeta,
    expandedPlaceId,
    setExpandedPlaceId,
    expandedStopIndexes,
    setExpandedStopIndexes,
    landmarkError,
    transportError,
    departurePointError,
    resetAnalysis,
    updateDayCount,
    autoDistributeSelectedPlaces,
    clearSelectedPlaces,
    applyStarterItinerary,
    movePlaceToDay,
    updateDayStartTime,
    handlePlaceDrop,
    togglePlace,
    addPlaceToTrip,
    togglePlaceActivity,
    updateDepartureMarker,
    useCurrentLocation,
    startAnalysis,
    ...simulation,
  };
}

export type TripPlannerController = ReturnType<typeof useTripPlanner>;

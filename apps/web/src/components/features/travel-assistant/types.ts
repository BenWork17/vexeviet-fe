import type { ReactNode } from 'react';
import type {
  LocalTransportId,
  Route,
  TravelAnalysisMeta,
  TravelAnalysisResult,
  TravelCostRange,
  TravelDayAnalysis,
  TravelPlaceCategory,
  TravelStopAnalysis,
} from '@vexeviet/types';

export const MAX_TRIP_DAYS = 5;
export const DAY_TIME_LIMIT_HOURS = 12;
export const DEFAULT_CITY_SPEED_KMH = 24;

/**
 * Real hex values so MapLibre GL WebGL paint properties (`line-color`) and
 * HTML markers render vivid multi-day routes without CSS variable failure.
 */
export const DAY_ROUTE_COLORS = [
  '#F97316', // Ngày 1 — Cam VeXeViet
  '#0284C7', // Ngày 2 — Xanh biển
  '#059669', // Ngày 3 — Xanh ngọc lục bảo
  '#7C3AED', // Ngày 4 — Tím cố đô
  '#E11D48', // Ngày 5 — Hồng san hô
];
export const DEFAULT_DAY_ROUTE_COLOR = '#F97316';
export const PLACEHOLDER_TONE = 'FEF3C7';
export const PLACEHOLDER_INK = '92400E';

export const ANALYSIS_STEPS = [
  'Tra cứu kho tri thức & chuyến xe VeXeViet…',
  'Tối ưu thứ tự địa điểm…',
  'Tính toán chi phí tham quan & di chuyển…',
  'Hoàn thiện lộ trình & trích dẫn nguồn…',
];

export type PlaceCategory = TravelPlaceCategory;
export type TransportKind = 'route' | 'fallback';
export type OSRMProfile = 'driving' | 'walking' | 'cycling';
export type AnalysisState = 'idle' | 'loading' | 'complete';
export type RouteSimulationStatus = 'idle' | 'playing' | 'paused';
export type PlannerTab = 'discover' | 'itinerary' | 'ai';

export type DayPlan = {
  day: number;
  startTime: string;
  placeIds: string[];
};

export type TravelPlace = {
  id: string;
  name: string;
  category: PlaceCategory;
  description: string;
  cost: number;
  durationHours: number;
  bestTime: string;
  lat: number;
  lng: number;
  wikiSlug?: string;
  imageUrl?: string;
};

export type CostRange = TravelCostRange;
export type StopAnalysis = TravelStopAnalysis;
export type DayAnalysis = TravelDayAnalysis;
export type AnalysisResult = TravelAnalysisResult;
export type AnalysisMeta = TravelAnalysisMeta;

export type StartPoint = {
  name: string;
  lat: number;
  lng: number;
};

export type DeparturePoint = StartPoint & {
  label: string;
};

export type DayRoutePreview = {
  day: number;
  startTime: string;
  color: string;
  places: TravelPlace[];
  route: Array<StartPoint | TravelPlace>;
  visitHours: number;
  travelHours: number;
  totalHours: number;
  distanceKm: number;
};

export type NominatimResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

export type RouteDirectionStep = {
  id: string;
  legIndex: number;
  instruction: string;
  streetName: string;
  distance: number;
  icon: string;
  points: Array<[number, number]>;
};

export type OSRMRouteResult = {
  geometry: Array<[number, number]>;
  legs: RouteDirectionStep[][];
};

export type CityGuide = {
  center: string;
  provinceName?: string;
  tagline?: string;
  bestSeason?: string;
  avgTemp?: string;
  accentColor?: string;
  startPoint: StartPoint;
  places: TravelPlace[];
  localTransport: Array<{ label: string; price: number; note: string }>;
};

export type TransportOption = {
  id: string;
  kind: TransportKind;
  label: string;
  note: string;
  price: number;
  route?: Route;
};

export type LocalTransportOption = {
  id: LocalTransportId;
  label: string;
  price: number;
  note: string;
};

export type PlaceDetails = {
  desc: string;
  tip: string;
  hours: string;
  activities: string[];
  keywords: string[];
  photoId: string;
};

export interface TripPlannerProps {
  origin: string;
  destination: string;
  departureDate?: string | null;
  routes: Route[];
  hasSearched?: boolean;
  controls?: ReactNode;
  className?: string;
}

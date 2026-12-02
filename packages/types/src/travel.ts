export type LocalTransportId = 'walk' | 'motorbike' | 'car4' | 'car7' | 'bus';

export type TravelPlaceCategory = 'landmark' | 'beach' | 'food' | 'culture' | 'nature';

export interface TravelCostRange {
  min: number;
  max: number;
}

export interface TravelDeparturePointInput {
  label: string;
  lat: number;
  lng: number;
}

export interface TravelPlaceInput {
  id: string;
  name: string;
  category: TravelPlaceCategory;
  description?: string;
  cost: number;
  durationHours: number;
  bestTime?: string;
  lat: number;
  lng: number;
  selectedActivities?: string[];
}

export interface TravelDayPlanInput {
  day: number;
  startTime: string;
  placeIds: string[];
}

export type RagRetrievalMode = 'hybrid' | 'lexical-only';

export type RagCitationSourceType = 'knowledge_doc' | 'bus_route' | 'operator_review';

export interface RagCitation {
  refId: string;
  sourceType: RagCitationSourceType;
  title: string;
  city?: string;
  category?: string;
  snippet: string;
  score: number;
  routeId?: string;
}

export interface RecommendedBusRoute {
  refId: string;
  routeId: string;
  operatorId: string;
  operatorName: string;
  origin: string;
  destination: string;
  busType: string;
  departureTime: string;
  durationMinutes: number;
  priceVnd: number;
  averageRating: number;
  reviewCount: number;
  recentReviewSnippet: string | null;
  reason?: string;
}

export interface RagRetrievalMeta {
  retrievalMode: RagRetrievalMode;
  retrievedDocs: number;
  liveRoutesFound: number;
  embeddingModel: string | null;
  indexedCorpusSize: number;
  vectorCoveragePercent: number;
}

export interface RagStatusSnapshot {
  corpusSize: number;
  indexedVectors: number;
  vectorCoveragePercent: number;
  embeddingModel: string;
  embeddingDimension: number;
  storageSource: 'mysql' | 'memory-fallback';
  hybridReady: boolean;
}

export interface TravelAnalyzeRequest {
  origin?: string | null;
  destination: string;
  departureDate?: string | null;
  userPreference?: string | null;
  departurePoint: TravelDeparturePointInput;
  dayCount: number;
  localTransportId: LocalTransportId;
  selectedPlaces: TravelPlaceInput[];
  dayPlans?: TravelDayPlanInput[];
}

export interface TravelOptimizedStopRef {
  id: string;
  name: string;
  lat: number;
  lng: number;
  day: number;
  order: number;
}

export interface TravelStopAnalysis {
  placeId: string;
  place: string;
  day: number;
  order: number;
  suggestedTimeSlot: string;
  activityCost: {
    entranceFee: TravelCostRange;
    servicesCost: TravelCostRange;
    note: string;
  };
  transportFromPrevious: {
    fromPlace: string;
    vehicle: string;
    distanceKm: number;
    costPerKm: TravelCostRange;
    totalCost: TravelCostRange;
    note: string;
  };
}

export interface TravelDayAnalysis {
  day: number;
  startTime: string;
  title: string;
  totalDistanceKm: number;
  estimatedVisitHours: number;
  estimatedTravelHours: number;
  stopOrders: number[];
  summary: string;
}

export interface TravelAnalysisResult {
  optimizedRoute: TravelOptimizedStopRef[];
  routeExplanation: string;
  days: TravelDayAnalysis[];
  stops: TravelStopAnalysis[];
  totalSummary: {
    activityCostTotal: TravelCostRange;
    transportCostTotal: TravelCostRange;
    grandTotal: TravelCostRange;
  };
  transportTips: string;
  totalDistanceKm: number;
  citations?: RagCitation[];
  recommendedBusRoutes?: RecommendedBusRoute[];
}

export type TravelAnalysisSource = 'ai' | 'cache' | 'fallback';

export interface TravelAnalysisMeta {
  source: TravelAnalysisSource;
  model: string | null;
  cached: boolean;
  latencyMs: number;
  fallbackReason?: string;
  rag?: RagRetrievalMeta;
}

export interface TravelAnalyzeResponse {
  result: TravelAnalysisResult;
  meta: TravelAnalysisMeta;
}

export interface TravelAskRequest {
  question: string;
  destination: string;
  origin?: string | null;
  departureDate?: string | null;
}

export interface TravelAskResult {
  answer: string;
  keyTakeaways: string[];
  citations: RagCitation[];
  recommendedBusRoutes: RecommendedBusRoute[];
  suggestedFollowUps: string[];
}

export interface TravelAskResponse {
  result: TravelAskResult;
  meta: TravelAnalysisMeta;
}

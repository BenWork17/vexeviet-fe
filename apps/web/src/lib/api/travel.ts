import {
  API_ENDPOINTS,
  type TravelAnalysisMeta,
  type TravelAnalysisResult,
  type TravelAnalyzeRequest,
  type TravelAnalyzeResponse,
  type TravelAskRequest,
  type TravelAskResponse,
  type TravelAskResult,
} from '@vexeviet/types';
import apiClient, { parseApiError } from './client';

interface RawTravelEnvelope<T> {
  success?: boolean;
  data?: T;
  meta?: TravelAnalysisMeta;
}

const DEFAULT_META: TravelAnalysisMeta = {
  source: 'ai',
  model: null,
  cached: false,
  latencyMs: 0,
};

function wrapTravelApiError(error: unknown): Error {
  const parsed = parseApiError(error);
  const reqSuffix = parsed.requestId ? ` (Mã tham chiếu: ${parsed.requestId})` : '';
  const wrapped = new Error(`${parsed.message}${reqSuffix}`) as Error & {
    code?: string;
    requestId?: string;
    status?: number;
  };
  wrapped.code = parsed.code;
  wrapped.requestId = parsed.requestId;
  wrapped.status = parsed.status;
  return wrapped;
}

/**
 * Analyze and optimize a multi-day travel itinerary via Backend Hybrid RAG Travel AI
 * POST /api/v1/travel/analyze
 */
export async function analyzeTrip(payload: TravelAnalyzeRequest): Promise<TravelAnalyzeResponse> {
  try {
    const { data } = await apiClient.post<RawTravelEnvelope<TravelAnalysisResult>>(
      API_ENDPOINTS.TRAVEL_ANALYZE,
      payload,
    );

    const result = data?.data;
    if (!result) {
      throw new Error('Máy chủ không trả về dữ liệu phân tích lộ trình.');
    }

    return { result, meta: data.meta ?? DEFAULT_META };
  } catch (error: unknown) {
    throw wrapTravelApiError(error);
  }
}

/**
 * Ask the Backend Hybrid RAG Travel Concierge a grounded question about a destination & live bus routes
 * POST /api/v1/travel/rag/ask
 */
export async function askTravelRag(payload: TravelAskRequest): Promise<TravelAskResponse> {
  try {
    const { data } = await apiClient.post<RawTravelEnvelope<TravelAskResult>>(
      API_ENDPOINTS.TRAVEL_RAG_ASK,
      payload,
    );

    const result = data?.data;
    if (!result) {
      throw new Error('Máy chủ không trả về câu trả lời từ trợ lý du lịch.');
    }

    return { result, meta: data.meta ?? DEFAULT_META };
  } catch (error: unknown) {
    throw wrapTravelApiError(error);
  }
}

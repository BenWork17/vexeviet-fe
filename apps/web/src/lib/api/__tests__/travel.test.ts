import { afterEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { API_ENDPOINTS, type TravelAnalyzeRequest, type TravelAskRequest } from '@vexeviet/types';
import apiClient from '../client';
import { analyzeTrip, askTravelRag } from '../travel';

const SAMPLE_PAYLOAD: TravelAnalyzeRequest = {
  origin: 'Huế',
  destination: 'Đà Nẵng',
  departureDate: '2026-12-15',
  userPreference: 'hải sản và biển',
  departurePoint: { label: 'Khách sạn trung tâm Đà Nẵng', lat: 16.0678, lng: 108.2208 },
  dayCount: 1,
  localTransportId: 'motorbike',
  selectedPlaces: [
    {
      id: 'dragon-bridge',
      name: 'Cầu Rồng',
      category: 'landmark',
      cost: 0,
      durationHours: 1,
      lat: 16.0613,
      lng: 108.227,
    },
    {
      id: 'my-khe',
      name: 'Biển Mỹ Khê',
      category: 'beach',
      cost: 50000,
      durationHours: 2,
      lat: 16.0641,
      lng: 108.2475,
    },
  ],
};

describe('Travel AI & Hybrid RAG API client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('posts structured payload to /travel/analyze and unwraps result + RAG citations + meta', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          optimizedRoute: [],
          routeExplanation: 'Tối ưu theo hướng biển Mỹ Khê [DOC-1].',
          days: [],
          stops: [],
          totalSummary: {
            activityCostTotal: { min: 50000, max: 150000 },
            transportCostTotal: { min: 30000, max: 45000 },
            grandTotal: { min: 80000, max: 195000 },
          },
          transportTips: 'Đổ đầy xăng trước khi chạy bán đảo.',
          totalDistanceKm: 5.2,
          citations: [
            {
              refId: 'DOC-1',
              sourceType: 'knowledge_doc',
              title: 'Hải sản Mỹ Khê & Chợ Cồn Đà Nẵng',
              city: 'Đà Nẵng',
              category: 'food',
              snippet: 'Nên hỏi giá trước khi cân hải sản...',
              score: 0.032,
            },
          ],
          recommendedBusRoutes: [
            {
              refId: 'BUS-1',
              routeId: 'route-hue-dn-01',
              operatorId: 'op-1',
              operatorName: 'Phương Trang FUTA',
              origin: 'Huế',
              destination: 'Đà Nẵng',
              busType: 'LIMOUSINE',
              departureTime: '08:00',
              durationMinutes: 150,
              priceVnd: 165000,
              averageRating: 4.8,
              reviewCount: 42,
              recentReviewSnippet: 'Xe mới, chạy êm',
              reason: 'Phù hợp giờ nhận phòng trưa.',
            },
          ],
        },
        meta: {
          source: 'ai',
          model: 'gemini-4-hydrogen',
          cached: false,
          latencyMs: 1420,
          rag: {
            retrievalMode: 'hybrid',
            retrievedDocs: 4,
            liveRoutesFound: 1,
            embeddingModel: 'gemini-embedding-001',
            indexedCorpusSize: 26,
            vectorCoveragePercent: 100,
          },
        },
      },
    });

    const response = await analyzeTrip(SAMPLE_PAYLOAD);
    expect(postSpy).toHaveBeenCalledWith(API_ENDPOINTS.TRAVEL_ANALYZE, SAMPLE_PAYLOAD);
    expect(response.meta.source).toBe('ai');
    expect(response.meta.rag?.retrievalMode).toBe('hybrid');
    expect(response.result.citations).toHaveLength(1);
    expect(response.result.recommendedBusRoutes?.[0]?.routeId).toBe('route-hue-dn-01');
  });

  it('posts question to /travel/rag/ask and unwraps grounded RAG answer + citations', async () => {
    const askPayload: TravelAskRequest = {
      question: 'Cầu Rồng phun lửa mấy giờ và đi xe từ Huế hãng nào tốt?',
      destination: 'Đà Nẵng',
      origin: 'Huế',
    };

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          answer: 'Cầu Rồng phun lửa lúc 21:00 thứ 6, thứ 7 và Chủ nhật [DOC-1].',
          keyTakeaways: ['Phun lửa 21:00 T6-CN', 'Nên đến sớm 20 phút'],
          citations: [
            {
              refId: 'DOC-1',
              sourceType: 'knowledge_doc',
              title: 'Cầu Rồng phun lửa cuối tuần',
              city: 'Đà Nẵng',
              category: 'landmark',
              snippet: 'Lịch phun lửa và nước lúc 21:00...',
              score: 0.041,
            },
          ],
          recommendedBusRoutes: [],
          suggestedFollowUps: ['Món đặc sản nên thử ở Đà Nẵng?'],
        },
        meta: {
          source: 'ai',
          model: 'gemini-4-hydrogen',
          cached: false,
          latencyMs: 910,
          rag: {
            retrievalMode: 'hybrid',
            retrievedDocs: 3,
            liveRoutesFound: 0,
            embeddingModel: 'gemini-embedding-001',
            indexedCorpusSize: 26,
            vectorCoveragePercent: 100,
          },
        },
      },
    });

    const response = await askTravelRag(askPayload);
    expect(postSpy).toHaveBeenCalledWith(API_ENDPOINTS.TRAVEL_RAG_ASK, askPayload);
    expect(response.result.answer).toContain('[DOC-1]');
    expect(response.result.citations).toHaveLength(1);
    expect(response.meta.rag?.retrievalMode).toBe('hybrid');
  });

  it('normalises 429 rate-limit error via parseApiError with requestId attached', async () => {
    const headers = new AxiosHeaders({ 'x-request-id': 'req-travel-429' });
    const axiosErr = new AxiosError(
      'Request failed with status code 429',
      'ERR_BAD_REQUEST',
      { headers },
      null,
      {
        data: {
          success: false,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Bạn đã gửi quá nhiều yêu cầu phân tích lộ trình AI.',
          },
          requestId: 'req-travel-429',
        },
        status: 429,
        statusText: 'Too Many Requests',
        headers,
        config: { headers },
      },
    );

    vi.spyOn(apiClient, 'post').mockRejectedValueOnce(axiosErr);

    await expect(analyzeTrip(SAMPLE_PAYLOAD)).rejects.toMatchObject({
      message: 'Bạn đã gửi quá nhiều yêu cầu phân tích lộ trình AI. (Mã tham chiếu: req-travel-429)',
      code: 'RATE_LIMIT_EXCEEDED',
      requestId: 'req-travel-429',
      status: 429,
    });
  });
});

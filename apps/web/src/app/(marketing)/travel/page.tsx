'use client';

import '@/styles/search.css';
import '@/styles/travel-map.css';
import { Suspense, useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeftRight,
  Compass,
  Loader2,
  MessageSquareText,
  Search,
  Ticket,
} from 'lucide-react';
import { cn } from '@vexeviet/ui';
import { ProvinceSelect } from '@/components/ui/province-select';
import { searchRoutes } from '@/lib/api/routes';
import { FadeIn } from '@/components/motion';
import {
  ALL_DESTINATIONS,
  DESTINATION_REGIONS,
  TOTAL_TOURISM_PLACES,
  getDestinationsByRegion,
  resolveBusProvinceName,
  resolveCityGuide,
  resolveCityKey,
  type QuickDestinationChip,
  type VietnamRegionId,
} from '@/components/features/travel-assistant/data/city-guides';
import { buildBusSearchUrl } from '@/components/features/travel-assistant/hooks/useTripPlanner';
import {
  openAiChatbot,
  syncChatbotTravelContext,
} from '@/components/features/ai-chatbot/chatbot-events';
import { DestinationPicker } from './DestinationPicker';
import type { Route } from '@vexeviet/types';

const TripPlanner = dynamic(
  () => import('@/components/features/travel-assistant').then((mod) => mod.TripPlanner),
  {
    ssr: false,
    loading: () => (
      <div className="tm-loading-shell" role="status" aria-live="polite">
        <div className="tm-loading-banner">
          <Loader2
            className="h-4 w-4 animate-spin text-primary motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span>Đang tải bản đồ màu sống động và công cụ lập lịch trình…</span>
        </div>
        <div className="tm-loading-grid" aria-hidden="true">
          <div className="tm-loading-card space-y-3">
            <div className="h-9 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            <div className="h-28 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            <div className="h-28 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
          </div>
          <div className="tm-loading-map animate-pulse motion-reduce:animate-none" />
        </div>
      </div>
    ),
  },
);

function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function sanitizeDateParam(raw: string | null): string {
  if (!raw) return getTodayString();
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  return getTodayString();
}

function TravelPlannerContent() {
  const searchParams = useSearchParams();
  const paramOrigin = searchParams.get('origin') || searchParams.get('from');
  const paramDest = searchParams.get('destination') || searchParams.get('to');
  const paramDate = searchParams.get('departureDate') || searchParams.get('date');

  const [origin, setOrigin] = useState(() => paramOrigin?.trim() || 'Thừa Thiên Huế');
  const [destination, setDestination] = useState(() => paramDest?.trim() || 'Đà Nẵng');
  const [departureDate, setDepartureDate] = useState(() => sanitizeDateParam(paramDate));
  const [activeRegion, setActiveRegion] = useState<VietnamRegionId>('featured');
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Sync deep-link query params from /explore or external links
  useEffect(() => {
    if (paramOrigin?.trim()) setOrigin(paramOrigin.trim());
    if (paramDest?.trim()) setDestination(paramDest.trim());
    if (paramDate?.trim()) setDepartureDate(sanitizeDateParam(paramDate));
  }, [paramDate, paramDest, paramOrigin]);

  // Keep global Floating AI Chatbot synchronized with active /travel destination & dates
  useEffect(() => {
    const resolvedDest = resolveCityKey(destination) || destination;
    syncChatbotTravelContext({
      origin,
      destination: resolvedDest,
      departureDate,
    });
  }, [departureDate, destination, origin]);

  const activeGuide = resolveCityGuide(destination);
  const activeGuideKey = resolveCityKey(destination) || destination;
  const busDestinationProvince = resolveBusProvinceName(destination);
  const busOriginProvince = resolveBusProvinceName(origin);
  const directSearchUrl = buildBusSearchUrl(
    busOriginProvince,
    busDestinationProvince,
    departureDate,
  );
  const regionChips = getDestinationsByRegion(activeRegion);

  const handleSwapRoute = () => {
    if (loading) return;
    const nextOrigin = busDestinationProvince;
    const nextDestination = origin;
    setOrigin(nextOrigin);
    setDestination(nextDestination);
    setRoutes([]);
    setHasSearched(false);
    setError(null);
  };

  const handleSelectDestinationChip = (chip: QuickDestinationChip) => {
    setDestination(chip.guideKey);
    if (
      origin.trim().toLowerCase() === chip.guideKey.trim().toLowerCase() ||
      origin.trim().toLowerCase() === chip.provinceName.trim().toLowerCase()
    ) {
      setOrigin(chip.suggestedOrigin);
    }
    setRoutes([]);
    setHasSearched(false);
    setError(null);
  };

  const handleSuggest = async () => {
    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const response = await searchRoutes({
        origin: busOriginProvince,
        destination: busDestinationProvince,
        departureDate,
        passengers: 1,
        page: 1,
        pageSize: 20,
      });
      setRoutes(response.routes);
    } catch (err) {
      setRoutes([]);
      const message = err instanceof Error ? err.message : '';
      const isNetworkError =
        !message || /network error|failed to fetch|timeout|econnrefused|load failed/i.test(message);
      setError(
        isNetworkError
          ? 'Không kết nối được tới hệ thống chuyến xe. Bạn vẫn có thể dựng lịch trình và mô phỏng tuyến trên bản đồ.'
          : message,
      );
    } finally {
      setLoading(false);
    }
  };

  const searchControls = (
    <div
      className="tm-hero-bar"
      style={{ '--tm-hero-accent': activeGuide.accentColor || '#0284C7' } as CSSProperties}
    >
      <div className="tm-hero-main">
        <div className="tm-hero-brand">
          <span className="tm-hero-emblem" aria-hidden="true">
            <Compass size={19} />
          </span>
          <div className="min-w-0">
            <div className="tm-hero-heading-row">
              <h1 className="tm-hero-title">Bản đồ du lịch Việt Nam</h1>
              <span className="tm-hero-pill">
                {ALL_DESTINATIONS.length} điểm đến · {TOTAL_TOURISM_PLACES.toLocaleString('vi-VN')}+ địa danh
              </span>
            </div>
            <p className="tm-hero-subtitle">
              Khám phá 3 miền Bắc – Trung – Nam trên bản đồ màu sắc, lập lịch nhiều ngày và nối vé
              xe khách.
            </p>
          </div>
        </div>

        <form
          className="tm-hero-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!loading) void handleSuggest();
          }}
        >
          <div className="tm-hero-route-pair">
            <label className="tm-hero-field">
              <span className="tm-hero-field-label">Nơi đi</span>
              <div className="tm-hero-province">
                <ProvinceSelect
                  value={origin}
                  onValueChange={(val) => {
                    setOrigin(val);
                    setRoutes([]);
                    setHasSearched(false);
                  }}
                  placeholder="Chọn nơi đi"
                  disabled={loading}
                />
              </div>
            </label>

            <button
              type="button"
              onClick={handleSwapRoute}
              disabled={loading}
              className="tm-swap-btn"
              aria-label="Đổi chiều nơi đi và điểm đến"
              title="Đổi chiều tuyến"
            >
              <ArrowLeftRight size={15} aria-hidden="true" />
            </button>

            <label className="tm-hero-field">
              <span className="tm-hero-field-label">Điểm đến du lịch</span>
              <DestinationPicker
                value={destination}
                onValueChange={(nextDest, chip) => {
                  if (chip) {
                    handleSelectDestinationChip(chip);
                  } else {
                    setDestination(nextDest);
                    setRoutes([]);
                    setHasSearched(false);
                  }
                }}
                placeholder="Tìm 59 tỉnh/thành…"
                disabled={loading}
              />
            </label>
          </div>

          <label className="tm-hero-field tm-hero-date-field">
            <span className="tm-hero-field-label">Ngày đi</span>
            <input
              type="date"
              value={departureDate}
              min={getTodayString()}
              onChange={(event) => setDepartureDate(event.target.value)}
              disabled={loading}
              className="tm-hero-date-input"
            />
          </label>

          <div className="tm-hero-actions">
            <button
              type="submit"
              disabled={loading || !origin || !destination || !departureDate}
              aria-busy={loading}
              className="tm-btn tm-btn--primary tm-hero-submit"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  <span>Đang tìm…</span>
                </>
              ) : (
                <>
                  <Search size={15} aria-hidden="true" />
                  <span>Tìm xe</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                openAiChatbot({
                  origin: busOriginProvince,
                  destination: activeGuideKey,
                  departureDate,
                })
              }
              className="tm-btn tm-hero-chat-btn"
              data-testid="travel-open-chatbot-btn"
              title="Hỏi Trợ lý Du lịch AI VeXeViet về điểm đến, đặc sản và chuyến xe"
            >
              <span className="tm-hero-chat-btn-dot" aria-hidden="true" />
              <MessageSquareText size={15} aria-hidden="true" />
              <span>Chat Trợ lý AI</span>
            </button>

            <Link
              href={directSearchUrl}
              className="tm-btn tm-btn--teal-soft tm-hero-book-link"
              title="Mở trang tìm vé xe cho tuyến này"
            >
              <Ticket size={15} aria-hidden="true" />
              <span>Xem vé</span>
            </Link>
          </div>
        </form>
      </div>

      {/* 3-Region Filter Bar + Scrollable All-Vietnam Destination Chips */}
      <div className="tm-region-bar">
        <div className="tm-region-tabs-row">
          <div className="tm-region-tabs" role="tablist" aria-label="Lọc điểm đến theo vùng miền">
            {DESTINATION_REGIONS.map((region) => {
              const isSelected = activeRegion === region.id;
              return (
                <button
                  key={region.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveRegion(region.id)}
                  className={cn('tm-region-tab', isSelected && 'is-active')}
                >
                  <span>{region.label}</span>
                  <span className="tm-region-tab-count">{region.count}</span>
                </button>
              );
            })}
          </div>

          <span className="tm-dest-stats-pill">
            Đang xem: <strong>{activeGuide.center}</strong> ({activeGuide.places.length} điểm)
          </span>
        </div>

        <div className="tm-quick-cities" role="group" aria-label="Chọn nhanh điểm đến">
          <div className="tm-quick-cities-track">
            {regionChips.map((chip) => {
              const isActive = activeGuideKey === chip.guideKey;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => handleSelectDestinationChip(chip)}
                  aria-pressed={isActive}
                  className={cn('tm-quick-city-chip', isActive && 'is-active')}
                  style={{ '--tm-chip-accent': chip.accent } as CSSProperties}
                >
                  <span
                    className="tm-quick-city-dot"
                    style={{ backgroundColor: chip.accent }}
                    aria-hidden="true"
                  />
                  <span className="tm-quick-city-name">{chip.label}</span>
                  <span className="tm-quick-city-count">{chip.placeCount}</span>
                  {isActive && <span className="tm-quick-city-tag">{chip.seasonTag}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {error && (
        <p className="tm-hero-alert tm-hero-alert--error" role="alert">
          {error}
        </p>
      )}
      {hasSearched && !loading && !error && routes.length === 0 && (
        <div className="tm-hero-alert tm-hero-alert--info">
          <span>
            Chưa tìm thấy chuyến xe trực tiếp ngày {departureDate} từ hệ thống. Bạn vẫn có thể dựng
            lịch trình hoặc mở rộng ngày đi trên trang tìm kiếm.
          </span>
          <Link href={directSearchUrl} className="tm-hero-alert-link">
            Mở tìm kiếm vé →
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="tm-page">
      <FadeIn>
        <TripPlanner
          origin={busOriginProvince}
          destination={activeGuideKey}
          departureDate={departureDate}
          routes={routes}
          hasSearched={hasSearched}
          controls={searchControls}
        />
      </FadeIn>
    </div>
  );
}

export default function TravelPlannerPage() {
  return (
    <Suspense
      fallback={
        <div className="tm-loading-shell" role="status" aria-live="polite">
          <div className="tm-loading-banner">
            <Loader2
              className="h-4 w-4 animate-spin text-primary motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span>Đang khởi tạo bản đồ du lịch…</span>
          </div>
        </div>
      }
    >
      <TravelPlannerContent />
    </Suspense>
  );
}

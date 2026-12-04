'use client';

import { notFound, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Users, ShieldCheck, XCircle, Clock, Info, CircleAlert, RefreshCw } from 'lucide-react';
import { getRouteById } from '@/lib/api/routes';
import { parseApiError } from '@/lib/api/client';
import { resolveMediaUrl, resolveMediaUrls } from '@/lib/api/media';
import {
  RouteDetailHeader,
  RouteDetailTabs,
  type RouteDetailTabId,
} from '@/components/features/route-detail/RouteDetailComponents';
import {
  buildBookingUrl,
  buildSearchUrl,
  clampPassengers,
  type TripType,
} from '@/components/features/search/searchUtils';
import { useAppDispatch } from '@/lib/hooks/redux';
import { initBooking } from '@/store/slices/bookingSlice';
import { cn } from '@/lib/utils';
import type { Policy, Route } from '@/types/models';
import { FadeIn } from '@/components/motion';

function mapApiPolicies(rawPolicies: unknown): Policy[] {
  if (Array.isArray(rawPolicies)) {
    return rawPolicies
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
      .map((p) => ({
        type: (p.type as Policy['type']) || 'OTHER',
        title: String(p.title || 'Quy định nhà xe'),
        description: String(p.description || ''),
      }))
      .filter((p) => p.description.length > 0);
  }
  if (rawPolicies && typeof rawPolicies === 'object') {
    const obj = rawPolicies as Record<string, unknown>;
    const mapped: Policy[] = [];
    if (typeof obj.luggage === 'string' && obj.luggage.trim()) {
      mapped.push({ type: 'LUGGAGE', title: 'Hành lý', description: obj.luggage.trim() });
    }
    if (typeof obj.cancellation === 'string' && obj.cancellation.trim()) {
      mapped.push({
        type: 'CANCELLATION',
        title: 'Chính sách hủy vé',
        description: obj.cancellation.trim(),
      });
    }
    return mapped;
  }
  return [];
}

function RouteDetailContent({ routeId }: { routeId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const [route, setRoute] = useState<Route | null>(null);
  const [totalSeats, setTotalSeats] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorRequestId, setErrorRequestId] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [activeTab, setActiveTab] = useState<RouteDetailTabId>('overview');

  const queryOrigin = searchParams.get('origin') || searchParams.get('from') || '';
  const queryDestination = searchParams.get('destination') || searchParams.get('to') || '';
  const queryDepartureDate = searchParams.get('departureDate') || searchParams.get('date') || '';
  const queryReturnDate = searchParams.get('returnDate') || '';
  const queryTripType: TripType =
    searchParams.get('tripType') === 'round-trip' || Boolean(queryReturnDate)
      ? 'round-trip'
      : 'one-way';
  const queryPassengers = clampPassengers(searchParams.get('passengers'));

  const backToSearchHref = useMemo(() => {
    if (!queryOrigin && !queryDestination && !queryDepartureDate) return '/search';
    return buildSearchUrl({
      origin: queryOrigin,
      destination: queryDestination,
      departureDate: queryDepartureDate || undefined,
      returnDate: queryTripType === 'round-trip' ? queryReturnDate || undefined : undefined,
      tripType: queryTripType,
      passengers: queryPassengers,
    });
  }, [
    queryOrigin,
    queryDestination,
    queryDepartureDate,
    queryReturnDate,
    queryTripType,
    queryPassengers,
  ]);

  const searchSummaryLabel = useMemo(() => {
    if (queryOrigin && queryDestination) {
      return `${queryOrigin} → ${queryDestination}`;
    }
    return null;
  }, [queryOrigin, queryDestination]);

  const fetchRoute = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setErrorRequestId(null);
      const data = await getRouteById(routeId);
      if (data) {
        const durationStr =
          typeof data.duration === 'number'
            ? `${Math.floor(data.duration / 60)}h ${data.duration % 60}m`
            : String(data.duration || '');

        const priceNum = typeof data.price === 'string' ? parseFloat(data.price) : (data.price || 0);
        setTotalSeats(
          typeof data.totalSeats === 'number' && data.totalSeats > 0 ? data.totalSeats : undefined
        );

        setRoute({
          id: data.id,
          operator: data.operator
            ? {
                id: data.operator.id || data.operatorId || '',
                name:
                  data.operator.name ||
                  `${data.operator.firstName || ''} ${data.operator.lastName || ''}`.trim() ||
                  'Nhà xe VeXeViet',
                logoUrl: resolveMediaUrl(data.operator.operatorAvatarUrl ?? data.operator.logo) || '',
                interiorImages: resolveMediaUrls(data.operator.interiorImages),
                exteriorImages: resolveMediaUrls(data.operator.exteriorImages),
                rating: data.operator.rating ?? 0,
                totalReviews: data.operator.reviewCount ?? data.operator.totalTrips ?? 0,
              }
            : { id: data.operatorId || '', name: 'Nhà xe VeXeViet', logoUrl: '', rating: 0, totalReviews: 0 },
          busType: data.busType || 'STANDARD',
          licensePlate: data.licensePlate || '',
          departureTime: data.departureTime,
          arrivalTime: data.arrivalTime,
          departureLocation: data.departureLocation || data.origin || '',
          arrivalLocation: data.arrivalLocation || data.destination || '',
          duration: durationStr,
          price: priceNum,
          availableSeats: data.availableSeats || 0,
          amenities: (data.amenities || []).map((a: unknown, i: number) => {
            if (typeof a === 'string') {
              return { id: String(i), name: a, icon: 'Check' };
            }
            if (a && typeof a === 'object' && 'name' in a && (a as { name?: unknown }).name) {
              const obj = a as { id?: string; name: unknown; icon?: string };
              return { id: obj.id || String(i), name: String(obj.name), icon: obj.icon || 'Check' };
            }
            return { id: String(i), name: String(a), icon: 'Check' };
          }),
          pickupPoints: (data.pickupPoints || []).map(
            (p: { id?: string; time?: string; location?: string; name?: string; address?: string }, i: number) => ({
              id: p.id || `p-${i + 1}`,
              time: p.time || '',
              location: p.location || p.name || '',
              address: p.address || '',
            })
          ),
          dropoffPoints: (data.dropoffPoints || []).map(
            (p: { id?: string; time?: string; location?: string; name?: string; address?: string }, i: number) => ({
              id: p.id || `d-${i + 1}`,
              time: p.time || '',
              location: p.location || p.name || '',
              address: p.address || '',
            })
          ),
          policies: mapApiPolicies(data.policies),
          images: data.images || [],
        });
      } else {
        setRoute(null);
      }
    } catch (err) {
      const parsed = parseApiError(err);
      console.error('Failed to fetch route:', err);
      setError(parsed.message || 'Không thể tải thông tin chuyến xe');
      setErrorRequestId(parsed.requestId || null);
      setRoute(null);
    } finally {
      setLoading(false);
    }
  }, [routeId]);

  useEffect(() => {
    void fetchRoute();
  }, [fetchRoute]);

  const handleJumpToReviews = useCallback(() => {
    setActiveTab('reviews');
    window.requestAnimationFrame(() => {
      document.getElementById('route-detail-tabs')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
            <span
              className="h-6 w-6 rounded-full border-2 border-border border-t-primary motion-safe:animate-spin"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">Đang tải thông tin chuyến xe...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <div className="rounded-md border border-border bg-card p-6 shadow-hn-sm">
            <p className="flex items-center gap-2 text-sm font-semibold text-error-ink">
              <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
            {errorRequestId && (
              <p className="mt-2 font-mono text-xs text-muted-foreground">
                Mã tham chiếu lỗi: {errorRequestId}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void fetchRoute()}
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Thử lại
              </button>
              <Link
                href={backToSearchHref}
                className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 motion-reduce:transition-none"
              >
                Quay lại tìm kiếm
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!route) notFound();

  const isSoldOut = route.availableSeats === 0;
  const isLowSeats = route.availableSeats > 0 && route.availableSeats < 10;
  const seatChipClass = isSoldOut
    ? 'bg-error-soft text-error-ink'
    : isLowSeats
      ? 'bg-warning-soft text-warning-ink'
      : 'bg-success-soft text-success-ink';
  const seatChipLabel = isSoldOut ? 'Hết vé' : isLowSeats ? 'Sắp hết!' : 'Còn chỗ';

  const handleSelectSeats = () => {
    if (isNavigating || isSoldOut) return;
    setIsNavigating(true);

    dispatch(
      initBooking({
        id: route.id,
        price: route.price,
        busType: route.busType,
        from: route.departureLocation,
        to: route.arrivalLocation,
        departureTime: route.departureTime,
        operatorId: route.operator.id,
        operatorName: route.operator.name,
        operatorRating: route.operator.rating,
        operatorReviewCount: route.operator.totalReviews,
        pickupPoints: route.pickupPoints,
        dropoffPoints: route.dropoffPoints,
      })
    );

    router.push(
      buildBookingUrl({
        routeId: route.id,
        departureDate: queryDepartureDate || undefined,
        returnDate: queryTripType === 'round-trip' ? queryReturnDate || undefined : undefined,
        passengers: queryPassengers,
        tripType: queryTripType,
      })
    );
  };

  return (
    <div className="min-h-screen bg-background pb-36 md:pb-24 lg:pb-8">
      <FadeIn>
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <div className="flex flex-col gap-8 lg:flex-row">
            <div className="min-w-0 flex-1">
              <RouteDetailHeader
                route={route}
                backHref={backToSearchHref}
                searchSummaryLabel={searchSummaryLabel}
                onViewReviews={handleJumpToReviews}
              />
              <RouteDetailTabs
                route={route}
                totalSeats={totalSeats}
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />
            </div>

            {/* Booking Sidebar */}
            <aside className="shrink-0 lg:w-96">
              <div className="sticky top-24 space-y-4">
                {/* Main Booking Card */}
                <div className="overflow-hidden rounded-md border border-border bg-card shadow-hn">
                  <div className="border-b border-border px-6 pb-5 pt-6">
                    <p className="text-sm font-medium text-muted-foreground">Giá vé mỗi người</p>
                    <p className="mt-1 font-mono text-4xl font-semibold tracking-tight text-foreground">
                      {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(route.price)}
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Giá đã bao gồm thuế VAT · Hủy miễn phí trước 24h
                    </p>
                  </div>

                  <div className="space-y-5 p-6">
                    <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                          <Users className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Ghế còn lại</p>
                          <p className="font-mono text-2xl font-semibold text-foreground">{route.availableSeats}</p>
                        </div>
                      </div>
                      <span className={cn('rounded-sm px-3.5 py-1.5 text-xs font-semibold', seatChipClass)}>
                        {seatChipLabel}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleSelectSeats}
                      disabled={isNavigating || isSoldOut}
                      className={cn(
                        'w-full rounded-md bg-primary px-5 py-3 text-base font-semibold text-primary-foreground shadow-hn-sm transition-colors duration-150 motion-reduce:transition-none',
                        isNavigating || isSoldOut
                          ? 'cursor-not-allowed opacity-50'
                          : 'hover:bg-primary-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30'
                      )}
                    >
                      {isSoldOut ? (
                        'Hết vé'
                      ) : isNavigating ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="h-5 w-5 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground motion-safe:animate-spin" />
                          Đang chuyển...
                        </span>
                      ) : (
                        'Chọn ghế ngay'
                      )}
                    </button>

                    <div className="space-y-3 border-t border-border pt-4">
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <ShieldCheck className="h-5 w-5 shrink-0 text-success-ink" aria-hidden="true" />
                        <span>Hủy miễn phí trước 24 giờ khởi hành</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <XCircle className="h-5 w-5 shrink-0 text-success-ink" aria-hidden="true" />
                        <span>Không phí đặt vé ẩn</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <Clock className="h-5 w-5 shrink-0 text-success-ink" aria-hidden="true" />
                        <span>Hỗ trợ 24/7 — 1900 6868</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Trust Badge */}
                <div className="rounded-md border border-border bg-accent p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">Đặt vé an toàn</p>
                      <p className="text-xs text-muted-foreground">100% bảo mật thanh toán</p>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </FadeIn>

      {/* Mobile Sticky Bottom Bar (stacked cleanly above MobileBottomNav) */}
      <div className="fixed bottom-16 left-0 right-0 z-40 border-t border-border bg-card/95 p-3.5 shadow-hn-md backdrop-blur-md md:bottom-0 lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between gap-4">
          <div className="flex-1">
            <p className="text-xs font-medium text-muted-foreground">Giá vé</p>
            <p className="font-mono text-2xl font-semibold text-foreground">
              {new Intl.NumberFormat('vi-VN', {
                style: 'currency',
                currency: 'VND',
                notation: 'compact',
              }).format(route.price)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSelectSeats}
            disabled={isNavigating || isSoldOut}
            className={cn(
              'flex-1 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-hn-sm transition-colors duration-150 motion-reduce:transition-none',
              isNavigating || isSoldOut
                ? 'cursor-not-allowed opacity-50'
                : 'hover:bg-primary-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30'
            )}
          >
            {isSoldOut ? (
              'Hết vé'
            ) : isNavigating ? (
              <span className="flex items-center justify-center gap-2">
                <span className="h-4 w-4 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground motion-safe:animate-spin" />
                Đang chuyển...
              </span>
            ) : (
              'Chọn ghế'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RouteDetailPage({ params }: { params: { id: string } }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <div className="container mx-auto max-w-7xl px-4 py-24 text-center text-sm text-muted-foreground">
            Đang tải chi tiết chuyến xe...
          </div>
        </div>
      }
    >
      <RouteDetailContent routeId={params.id} />
    </Suspense>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, ArrowRight, Bus, ChevronDown, Clock, Star, Ticket } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import type { Route } from '@vexeviet/types';
import { formatMoney, formatRouteTime, getRoutePrice } from './utils/itinerary-helpers';
import {
  buildBusSearchUrl,
  buildRoundTripBusSearchUrl,
  computeReturnDate,
} from './hooks/useTripPlanner';

interface TripMatchedRoutesStripProps {
  routes: Route[];
  origin: string;
  destination: string;
  departureDate?: string | null;
  dayCount?: number;
}

function getBusTypeLabel(busType?: string): string {
  switch (busType) {
    case 'LIMOUSINE':
      return 'Limousine';
    case 'VIP':
      return 'VIP';
    case 'SLEEPER':
    case 'SLEEPER_BUS':
      return 'Giường nằm';
    default:
      return 'Ghế ngồi';
  }
}

export function TripMatchedRoutesStrip({
  routes,
  origin,
  destination,
  departureDate,
  dayCount = 1,
}: TripMatchedRoutesStripProps) {
  const [collapsed, setCollapsed] = useState(false);

  if (routes.length === 0) return null;

  const sortedRoutes = [...routes]
    .sort((a, b) => getRoutePrice(a) - getRoutePrice(b))
    .slice(0, 4);

  const searchUrl = buildBusSearchUrl(origin, destination, departureDate);
  const roundTripUrl = buildRoundTripBusSearchUrl(origin, destination, departureDate, dayCount);
  const returnDate = computeReturnDate(departureDate, dayCount);

  return (
    <section
      className="tm-routes-strip"
      aria-label="Chuyến xe VeXeViet phù hợp với lộ trình"
    >
      <div className="tm-routes-strip-head">
        <div className="tm-routes-strip-title-wrap">
          <span className="tm-routes-strip-badge">
            <Bus size={14} aria-hidden="true" />
            {routes.length} chuyến phù hợp
          </span>
          <p className="tm-routes-strip-title">
            Chuyến xe <strong>{origin}</strong> → <strong>{destination}</strong>
            {departureDate ? ` · ${departureDate}` : ''}
          </p>
        </div>

        <div className="tm-routes-strip-actions">
          <Link
            href={roundTripUrl}
            className="tm-routes-roundtrip-btn"
            title={`Tìm vé khứ hồi ${dayCount} ngày (về ngày ${returnDate})`}
          >
            <ArrowLeftRight size={13} aria-hidden="true" />
            <span>Tìm vé khứ hồi khớp lịch trình ({dayCount}N)</span>
          </Link>
          <Link href={searchUrl} className="tm-routes-view-all">
            Xem một chiều
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-expanded={!collapsed}
            className="tm-routes-collapse-btn"
          >
            {collapsed ? 'Mở rộng' : 'Thu gọn'}
            <ChevronDown
              size={14}
              className={cn('transition-transform', !collapsed && 'rotate-180')}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="tm-routes-grid">
          {sortedRoutes.map((route) => {
            const operatorName =
              route.operator?.name ||
              [route.operator?.firstName, route.operator?.lastName].filter(Boolean).join(' ') ||
              route.name ||
              'Nhà xe VeXeViet';
            const rating = route.operator?.rating;
            const price = getRoutePrice(route);

            return (
              <div key={route.id} className="tm-route-mini-card">
                <div className="tm-route-mini-top">
                  <div className="min-w-0">
                    <p className="tm-route-mini-operator">{operatorName}</p>
                    <div className="tm-route-mini-sub">
                      <span className="tm-route-type-tag">{getBusTypeLabel(route.busType)}</span>
                      {typeof rating === 'number' && rating > 0 && (
                        <span className="tm-route-rating">
                          <Star size={11} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                          {rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="tm-route-mini-price">{formatMoney(price)}</p>
                </div>

                <div className="tm-route-mini-bottom">
                  <span className="tm-route-mini-time">
                    <Clock size={12} aria-hidden="true" />
                    {formatRouteTime(route.departureTime)} → {formatRouteTime(route.arrivalTime)}
                  </span>
                  <Link href={`/routes/${route.id}`} className="tm-route-book-btn">
                    <Ticket size={13} aria-hidden="true" />
                    Đặt vé
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

'use client'

import { useState } from 'react'
import {
  ArrowLeft,
  ChevronRight,
  ExternalLink,
  Star,
  MapPin,
  ShieldCheck,
  Wifi,
  BatteryCharging,
  Wind,
  Coffee,
  XCircle,
  Navigation,
  Users,
  Package,
} from 'lucide-react'
import { Route } from '@/types/models'
import { format } from 'date-fns'
import { vi } from 'date-fns/locale'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { BusTypePreview } from '../booking/BusTypePreview'
import { OperatorReviewsSection } from '../reviews'
import { OperatorGallery } from './OperatorGallery'
import { buildGoogleMapsSearchUrl } from '../search/searchUtils'

export type RouteDetailTabId = 'overview' | 'reviews'

const BUS_TYPE_LABELS: Record<string, string> = {
  LIMOUSINE: 'Limousine',
  SLEEPER: 'Giường nằm',
  SLEEPER_BUS: 'Giường nằm',
  VIP: 'VIP',
  STANDARD: 'Tiêu chuẩn',
}

function formatSafeRouteDateTime(value?: string): string {
  if (!value) return 'Đang cập nhật'
  const date = new Date(value)
  if (!Number.isNaN(date.getTime())) {
    return format(date, 'HH:mm - EEEE, dd MMM yyyy', { locale: vi })
  }
  return value
}

export function RouteDetailHeader({
  route,
  backHref = '/search',
  searchSummaryLabel,
  onViewReviews,
}: {
  route: Route
  backHref?: string
  searchSummaryLabel?: string | null
  onViewReviews?: () => void
}) {
  const busLabel = BUS_TYPE_LABELS[route.busType?.toUpperCase()] ?? route.busType

  return (
    <div className="space-y-5">
      {/* Breadcrumb preserving search query */}
      <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Link href="/" className="transition-colors hover:text-primary">
          Trang chủ
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <Link href={backHref} className="transition-colors hover:text-primary">
          {searchSummaryLabel ? `Tìm kiếm (${searchSummaryLabel})` : 'Tìm chuyến xe'}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate text-foreground" aria-current="page">
          {route.departureLocation} → {route.arrivalLocation}
        </span>
      </nav>

      {/* Navigation & Back Button */}
      <Link
        href={backHref}
        className="group mb-2 flex w-fit items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 motion-reduce:transition-none"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card shadow-hn-sm transition-colors duration-150 group-hover:bg-muted motion-reduce:transition-none">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </span>
        {searchSummaryLabel ? `Quay lại kết quả ${searchSummaryLabel}` : 'Quay lại tìm kiếm'}
      </Link>

      {/* Journey Card */}
      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-hn">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-sm bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-foreground">
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              {busLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-500/25 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Hủy miễn phí trước 24h
            </span>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-muted-foreground">Biển số xe</p>
            <p className="font-mono text-sm font-semibold text-foreground">{route.licensePlate || 'Đang cập nhật'}</p>
          </div>
        </div>

        <div className="space-y-6 px-6 py-6">
          {/* From -> To */}
          <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-[1fr_auto_1fr]">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Điểm đi</p>
              <h2 className="font-display text-2xl text-foreground md:text-3xl">
                {route.departureLocation}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {formatSafeRouteDateTime(route.departureTime)}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-2 sm:px-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted">
                <span className="font-mono text-xs font-semibold text-foreground">{route.duration}</span>
              </div>
              <div className="h-px w-8 bg-border sm:h-8 sm:w-px" />
            </div>

            <div className="sm:text-right">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Điểm đến</p>
              <h2 className="font-display text-2xl text-foreground md:text-3xl">
                {route.arrivalLocation}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {formatSafeRouteDateTime(route.arrivalTime)}
              </p>
            </div>
          </div>

          {/* Operator Info */}
          <div className="flex items-center gap-4 border-t border-border pt-6">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-border bg-muted p-2">
              {route.operator.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={route.operator.logoUrl}
                  alt={route.operator.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="font-display text-lg text-primary">
                  {route.operator.name.substring(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">{route.operator.name}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {route.operator.rating > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-sm bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning-ink">
                    <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                    {route.operator.rating.toFixed(1)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-sm bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    <Star className="h-3 w-3" aria-hidden="true" />
                    Chưa có đánh giá
                  </span>
                )}
                <button
                  type="button"
                  onClick={onViewReviews}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {route.operator.totalReviews > 0
                    ? `Xem ${route.operator.totalReviews} đánh giá`
                    : 'Xem đánh giá nhà xe'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export function RouteJourneyTimeline({ route: _route }: { route: Route }) {
  return null
}

const AmenityIcon = ({ name }: { name: string }) => {
  const lowerName = name.toLowerCase()
  if (lowerName.includes('wifi')) return <Wifi className="h-5 w-5" aria-hidden="true" />
  if (lowerName.includes('charging') || lowerName.includes('usb'))
    return <BatteryCharging className="h-5 w-5" aria-hidden="true" />
  if (lowerName.includes('ac') || lowerName.includes('air') || lowerName.includes('điều hòa'))
    return <Wind className="h-5 w-5" aria-hidden="true" />
  if (lowerName.includes('water') || lowerName.includes('coffee') || lowerName.includes('nước'))
    return <Coffee className="h-5 w-5" aria-hidden="true" />
  return <ShieldCheck className="h-5 w-5" aria-hidden="true" />
}

function SectionCard({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card shadow-hn">
      <div className="flex items-center gap-2 border-b border-border px-6 py-4">
        <span className="text-primary" aria-hidden="true">{icon}</span>
        <h3 className="font-display text-lg text-foreground">{title}</h3>
      </div>
      <div className="p-6">{children}</div>
    </section>
  )
}

function QuickStat({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: string | number
  icon: React.ReactNode
  tone: 'primary' | 'success' | 'info' | 'warning'
}) {
  const toneClass = {
    primary: 'bg-accent text-accent-foreground',
    success: 'bg-success-soft text-success-ink',
    info: 'bg-info-soft text-info-ink',
    warning: 'bg-warning-soft text-warning-ink',
  }[tone]

  return (
    <div className="rounded-md border border-border bg-card p-5 shadow-hn-sm">
      <div className="flex items-center gap-3">
        <div className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-md', toneClass)}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-muted-foreground">{label}</p>
          <p className="font-mono text-2xl font-semibold text-foreground">{value}</p>
        </div>
      </div>
    </div>
  )
}

export function RouteDetailTabs({
  route,
  totalSeats,
  activeTab: controlledTab,
  onTabChange,
}: {
  route: Route
  totalSeats?: number
  activeTab?: RouteDetailTabId
  onTabChange?: (tab: RouteDetailTabId) => void
}) {
  const [internalTab, setInternalTab] = useState<RouteDetailTabId>('overview')
  const activeTab = controlledTab ?? internalTab
  const setActiveTab = (tab: RouteDetailTabId) => {
    setInternalTab(tab)
    onTabChange?.(tab)
  }

  return (
    <div id="route-detail-tabs" className="space-y-6 scroll-mt-24">
      {/* Quick Stats Bar */}
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <QuickStat
          label="Ghế trống"
          value={route.availableSeats}
          icon={<Users className="h-6 w-6" />}
          tone="primary"
        />
        <QuickStat
          label="Tiện nghi"
          value={route.amenities.length}
          icon={<ShieldCheck className="h-6 w-6" />}
          tone="success"
        />
        <QuickStat
          label="Điểm đón"
          value={route.pickupPoints.length}
          icon={<MapPin className="h-6 w-6" />}
          tone="info"
        />
        <QuickStat
          label="Đánh giá"
          value={route.operator.rating > 0 ? route.operator.rating.toFixed(1) : '—'}
          icon={<Star className="h-6 w-6" />}
          tone="warning"
        />
      </div>

      {/* Section Tabs */}
      <div
        role="tablist"
        aria-label="Thông tin tuyến xe"
        className="inline-flex gap-1 rounded-lg border border-border bg-card p-1 shadow-hn-sm"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          onClick={() => setActiveTab('overview')}
          className={cn(
            'rounded-md px-4 py-2 text-sm font-semibold transition-colors duration-150',
            activeTab === 'overview'
              ? 'bg-primary text-primary-foreground'
              : 'text-foreground hover:bg-muted'
          )}
        >
          Thông tin chuyến đi
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reviews'}
          onClick={() => setActiveTab('reviews')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-semibold transition-colors duration-150',
            activeTab === 'reviews'
              ? 'bg-primary text-primary-foreground'
              : 'text-foreground hover:bg-muted'
          )}
        >
          <Star className="h-3.5 w-3.5" aria-hidden="true" />
          Đánh giá nhà xe
          {route.operator.totalReviews > 0 ? (
            <span
              className={cn(
                'rounded-sm px-1.5 py-0.5 text-xs font-semibold',
                activeTab === 'reviews'
                  ? 'bg-card text-accent-foreground'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {route.operator.totalReviews}
            </span>
          ) : null}
        </button>
      </div>

      {activeTab === 'reviews' ? (
        <OperatorReviewsSection
          operatorId={route.operator.id}
          operatorName={route.operator.name}
        />
      ) : (
        <>
          {/* Bus Type Preview Section */}
          <BusTypePreview
            busType={route.busType}
            totalSeats={totalSeats ?? route.availableSeats}
          />

          {/* Operator photos (interior / exterior) */}
          <SectionCard
            title="Hình ảnh xe của nhà xe"
            icon={<Package className="h-5 w-5" />}
          >
            <OperatorGallery
              operatorName={route.operator.name}
              interiorImages={route.operator.interiorImages}
              exteriorImages={route.operator.exteriorImages}
            />
          </SectionCard>

          {/* Amenities Section */}
          <SectionCard
            title="Tiện nghi trên xe"
            icon={<ShieldCheck className="h-5 w-5" />}
          >
            {route.amenities.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                {route.amenities.map((amenity) => (
                  <div
                    key={amenity.id}
                    className="flex items-center gap-3 rounded-md border border-border bg-background p-3 transition-colors duration-150 hover:bg-muted motion-reduce:transition-none"
                  >
                    <div className="rounded-sm bg-card p-2 text-primary shadow-hn-sm">
                      <AmenityIcon name={amenity.name} />
                    </div>
                    <span className="text-sm font-semibold text-foreground">{amenity.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">Chưa có thông tin tiện nghi</p>
            )}
          </SectionCard>

          {/* Pickup & Dropoff Points with Google Maps links */}
          <div className="grid gap-6 md:grid-cols-2">
            <SectionCard
              title="Điểm đón khách"
              icon={<MapPin className="h-5 w-5" />}
            >
              <div className="space-y-3">
                {route.pickupPoints.length > 0 ? (
                  route.pickupPoints.map((point, idx) => (
                    <div
                      key={point.id}
                      className="flex gap-4 rounded-md border border-border bg-background p-4 transition-colors duration-150 hover:bg-muted motion-reduce:transition-none"
                    >
                      <div className="shrink-0">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary font-mono text-sm font-semibold text-primary-foreground">
                          {point.time || '—'}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 font-semibold text-foreground">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-accent text-xs font-semibold text-accent-foreground">
                            {idx + 1}
                          </span>
                          <span className="truncate">{point.location}</span>
                        </p>
                        {point.address && (
                          <p className="mt-1 ml-8 text-sm text-muted-foreground">{point.address}</p>
                        )}
                        <a
                          href={buildGoogleMapsSearchUrl(
                            point.location,
                            point.address,
                            route.departureLocation
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 ml-8 inline-flex items-center gap-1 text-xs font-semibold text-primary transition-colors hover:text-primary-deep hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Mở Google Maps</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">Chưa có điểm đón</p>
                )}
              </div>
            </SectionCard>

            <SectionCard
              title="Điểm trả khách"
              icon={<MapPin className="h-5 w-5" />}
            >
              <div className="space-y-3">
                {route.dropoffPoints.length > 0 ? (
                  route.dropoffPoints.map((point, idx) => (
                    <div
                      key={point.id}
                      className="flex gap-4 rounded-md border border-border bg-background p-4 transition-colors duration-150 hover:bg-muted motion-reduce:transition-none"
                    >
                      <div className="shrink-0">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary font-mono text-sm font-semibold text-primary-foreground">
                          {point.time || '—'}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 font-semibold text-foreground">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-accent text-xs font-semibold text-accent-foreground">
                            {idx + 1}
                          </span>
                          <span className="truncate">{point.location}</span>
                        </p>
                        {point.address && (
                          <p className="mt-1 ml-8 text-sm text-muted-foreground">{point.address}</p>
                        )}
                        <a
                          href={buildGoogleMapsSearchUrl(
                            point.location,
                            point.address,
                            route.arrivalLocation
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 ml-8 inline-flex items-center gap-1 text-xs font-semibold text-primary transition-colors hover:text-primary-deep hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Mở Google Maps</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">Chưa có điểm trả</p>
                )}
              </div>
            </SectionCard>
          </div>

          {/* Policies Section */}
          <SectionCard
            title="Chính sách & Điều khoản"
            icon={<Package className="h-5 w-5" />}
          >
            <div className="space-y-4">
              {route.policies.length > 0 ? (
                route.policies.map((policy, idx) => (
                  <div
                    key={idx}
                    className="rounded-md border border-border bg-background p-5 transition-colors duration-150 hover:bg-muted motion-reduce:transition-none"
                  >
                    <h4 className="mb-2 font-semibold text-foreground">{policy.title}</h4>
                    <p className="text-sm leading-relaxed text-muted-foreground">{policy.description}</p>
                  </div>
                ))
              ) : (
                <div className="space-y-4">
                  <div className="rounded-md border border-border bg-background p-5">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                        <Package className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">Hành lý</h4>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          Mỗi hành khách được miễn phí <strong className="font-semibold text-foreground">20kg hành lý</strong>. Hành lý vượt
                          quá giới hạn sẽ được tính phí bổ sung theo quy định nhà xe.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-md border border-border bg-background p-5">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                        <XCircle className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">Chính sách hoàn/hủy vé</h4>
                        <ul className="mt-2 space-y-1 text-sm leading-relaxed text-muted-foreground">
                          <li>
                            • Trước <strong className="font-semibold text-foreground">24 giờ</strong> khởi hành: <strong className="font-semibold text-emerald-700 dark:text-emerald-300">Hoàn 100% giá vé</strong> (miễn phí hủy)
                          </li>
                          <li>
                            • Từ <strong className="font-semibold text-foreground">12 – 24 giờ</strong> trước giờ chạy: <strong className="font-semibold text-amber-700 dark:text-amber-300">Hoàn 50% giá vé</strong>
                          </li>
                          <li>
                            • Dưới <strong className="font-semibold text-foreground">12 giờ</strong> trước giờ chạy: <strong className="font-semibold text-foreground">Hoàn 0%</strong> (không hỗ trợ hoàn tiền)
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>
        </>
      )}
    </div>
  )
}

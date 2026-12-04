'use client'

import '@/styles/search.css'
import { useState, useEffect, useRef, useMemo, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { Button, cn } from '@vexeviet/ui'
import { SearchForm, type SearchFormValues } from '@/components/features/search/SearchForm'
import { FilterPanel, type OperatorFilterOption } from '@/components/features/search/FilterPanel'
import { SearchRouteCard } from '@/components/features/search/SearchRouteCard'
import { DatePriceStrip } from '@/components/features/search/DatePriceStrip'
import { ActiveFilterChips } from '@/components/features/search/ActiveFilterChips'
import {
  applySearchFiltersAndSort,
  buildBookingUrl,
  buildSearchQueryString,
  buildSearchUrl,
  clampPassengers,
  compareCalendarDays,
  countActiveSearchFilters,
  formatLocalDateParam,
  getRouteOperatorName,
  parseLocalDateParam,
  startOfLocalDay,
  type TripType,
} from '@/components/features/search/searchUtils'
import { CardWatermark } from '@/components/brand'
import { FadeIn } from '@/components/motion'
import { searchRoutes } from '@/lib/api/routes'
import { getErrorMessage } from '@/lib/api/client'
import type { SearchRoutesResponse } from '@vexeviet/types'
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Bus,
  CalendarDays,
  ChevronDown,
  Clock,
  Filter,
  Star,
  TrendingDown,
  Users,
  X,
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/lib/hooks/redux'
import {
  setSortBy,
  setSortOrder,
  resetFilters,
} from '@/store/slices/searchSlice'
import { initBooking } from '@/store/slices/bookingSlice'

const SORT_OPTIONS = [
  { id: 'price', label: 'Giá rẻ', icon: TrendingDown },
  { id: 'departure', label: 'Sớm nhất', icon: Clock },
  { id: 'duration', label: 'Nhanh nhất', icon: ArrowUpDown },
  { id: 'rating', label: 'Đánh giá', icon: Star },
] as const

const QUICK_POPULAR_ROUTES = [
  { label: 'TP. HCM → Đà Lạt', fullLabel: 'TP. Hồ Chí Minh → Đà Lạt', origin: 'TP. Hồ Chí Minh', destination: 'Đà Lạt' },
  { label: 'Hà Nội → Sa Pa', fullLabel: 'Hà Nội → Sa Pa', origin: 'Hà Nội', destination: 'Sa Pa' },
  { label: 'Huế → Đà Nẵng', fullLabel: 'Huế → Đà Nẵng', origin: 'Huế', destination: 'Đà Nẵng' },
  { label: 'TP. HCM → Nha Trang', fullLabel: 'TP. Hồ Chí Minh → Nha Trang', origin: 'TP. Hồ Chí Minh', destination: 'Nha Trang' },
] as const

function LoadingSkeleton() {
  return (
    <div className="search-skeletons" role="status">
      <span className="sr-only">Đang tải danh sách chuyến xe</span>
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="search-skeleton-card bg-card! border! border-border! rounded-xl! shadow-xs"
          aria-hidden="true"
        >
          <div className="search-skeleton-line search-skeleton-line-short" />
          <div className="search-skeleton-route">
            <div className="search-skeleton-line" />
            <div className="search-skeleton-line" />
          </div>
          <div className="search-skeleton-line search-skeleton-line-mid" />
        </div>
      ))}
    </div>
  )
}

function SearchPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const dispatch = useAppDispatch()
  const { filters, sortBy, sortOrder } = useAppSelector((state) => state.search)

  const [searchResults, setSearchResults] = useState<SearchRoutesResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showMobileFilters, setShowMobileFilters] = useState(false)
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false)

  const sheetCloseRef = useRef<HTMLButtonElement>(null)

  const origin = searchParams.get('origin') || searchParams.get('from') || ''
  const destination = searchParams.get('destination') || searchParams.get('to') || ''
  const departureDateStr = searchParams.get('departureDate') || searchParams.get('date')
  const returnDateStr = searchParams.get('returnDate')
  const tripTypeParam = searchParams.get('tripType')

  const parsedDepartureDate = useMemo(() => parseLocalDateParam(departureDateStr), [departureDateStr])
  const departureDate = useMemo(() => {
    if (parsedDepartureDate) return parsedDepartureDate
    if (origin && destination) {
      return startOfLocalDay(new Date())
    }
    return undefined
  }, [parsedDepartureDate, origin, destination])

  const parsedReturnDate = useMemo(() => parseLocalDateParam(returnDateStr), [returnDateStr])
  const tripType: TripType =
    tripTypeParam === 'round-trip' || Boolean(parsedReturnDate) ? 'round-trip' : 'one-way'
  const returnDate = tripType === 'round-trip' ? parsedReturnDate : undefined

  const passengersCount = clampPassengers(searchParams.get('passengers'))
  const hasSearchCriteria = Boolean(origin && destination)

  const priceRange = useMemo(() => {
    const routes = searchResults?.routes ?? []
    if (routes.length === 0) return { min: 0, max: 2000000 }
    const prices = routes
      .map((r) => (typeof r.price === 'string' ? parseFloat(r.price) : r.price))
      .filter((p) => Number.isFinite(p) && p >= 0)
    if (prices.length === 0) return { min: 0, max: 2000000 }
    const maxRoutePrice = Math.max(...prices)
    const roundedMax = Math.max(500000, Math.ceil(maxRoutePrice / 100000) * 100000)
    return { min: 0, max: roundedMax }
  }, [searchResults])

  const availableOperators = useMemo<OperatorFilterOption[]>(() => {
    const routes = searchResults?.routes ?? []
    const counts = new Map<string, number>()
    for (const route of routes) {
      const name = getRouteOperatorName(route)
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'))
  }, [searchResults])

  const activeFilterCount = useMemo(
    () => countActiveSearchFilters(filters, priceRange),
    [filters, priceRange]
  )

  const currentSearchQueryString = useMemo(() => {
    if (!hasSearchCriteria) return ''
    return buildSearchQueryString({
      origin,
      destination,
      departureDate,
      returnDate,
      tripType,
      passengers: passengersCount,
    })
  }, [hasSearchCriteria, origin, destination, departureDate, returnDate, tripType, passengersCount])

  useEffect(() => {
    let rafId: number | null = null

    const updateScrollState = () => {
      rafId = null
      const scrolled = window.scrollY > 100
      setIsHeaderScrolled((prev) => (prev === scrolled ? prev : scrolled))
    }

    const handleScroll = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(updateScrollState)
    }

    updateScrollState()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [])

  useEffect(() => {
    if (!showMobileFilters) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    sheetCloseRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowMobileFilters(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [showMobileFilters])

  const filteredAndSortedRoutes = useMemo(() => {
    if (!searchResults) return []
    return applySearchFiltersAndSort(searchResults.routes, filters, sortBy, sortOrder)
  }, [searchResults, filters, sortBy, sortOrder])

  const performSearch = async (values: SearchFormValues) => {
    setLoading(true)
    setError(null)

    try {
      const formattedDate = formatLocalDateParam(values.departureDate)

      const response = await searchRoutes({
        origin: values.origin,
        destination: values.destination,
        departureDate: formattedDate,
        passengers: values.passengers,
      })

      if (response && response.routes) {
        setSearchResults(response)
      } else {
        setError('Không thể tìm thấy chuyến xe')
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (origin && destination && departureDate) {
      void performSearch({
        tripType,
        origin,
        destination,
        departureDate,
        returnDate,
        passengers: passengersCount,
      })
    }
  }, [origin, destination, departureDate, returnDate, tripType, passengersCount])

  const handleBookRoute = (routeId: string) => {
    const selectedRoute = searchResults?.routes.find((r) => r.id === routeId)
    if (selectedRoute) {
      const priceNum =
        typeof selectedRoute.price === 'string'
          ? parseFloat(selectedRoute.price)
          : selectedRoute.price || 0

      dispatch(
        initBooking({
          id: selectedRoute.id,
          price: priceNum,
          busType: selectedRoute.busType || 'STANDARD',
          from: selectedRoute.origin || origin,
          to: selectedRoute.destination || destination,
          departureTime: selectedRoute.departureTime,
          pickupPoints: (selectedRoute.pickupPoints || []).map(
            (p: { id?: string; time?: string; location?: string; name?: string; address?: string }, i: number) => ({
              id: p.id || `p-${i + 1}`,
              time: p.time || '',
              location: p.location || p.name || '',
              address: p.address || '',
            })
          ),
          dropoffPoints: (selectedRoute.dropoffPoints || []).map(
            (p: { id?: string; time?: string; location?: string; name?: string; address?: string }, i: number) => ({
              id: p.id || `d-${i + 1}`,
              time: p.time || '',
              location: p.location || p.name || '',
              address: p.address || '',
            })
          ),
        })
      )
    }

    router.push(
      buildBookingUrl({
        routeId,
        departureDate,
        returnDate,
        passengers: passengersCount,
        tripType,
      })
    )
  }

  const handleSelectStripDate = (nextDateStr: string) => {
    const nextDate = parseLocalDateParam(nextDateStr)
    const adjustedReturn =
      tripType === 'round-trip' && returnDate && nextDate && compareCalendarDays(returnDate, nextDate) < 0
        ? nextDate
        : returnDate

    router.push(
      buildSearchUrl({
        origin,
        destination,
        departureDate: nextDateStr,
        returnDate: adjustedReturn,
        tripType,
        passengers: passengersCount,
      })
    )
  }

  const handleViewReturnLeg = () => {
    if (!origin || !destination || !returnDate) return
    router.push(
      buildSearchUrl({
        origin: destination,
        destination: origin,
        departureDate: returnDate,
        tripType: 'one-way',
        passengers: passengersCount,
      })
    )
  }

  const handleSort = (optionId: typeof SORT_OPTIONS[number]['id']) => {
    if (sortBy === optionId) {
      dispatch(setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'))
    } else {
      dispatch(setSortBy(optionId))
      dispatch(setSortOrder('asc'))
    }
  }

  const handleQuickRoute = (nextOrigin: string, nextDestination: string) => {
    const targetDate = departureDate ? formatLocalDateParam(departureDate) : formatLocalDateParam(new Date())
    router.push(
      buildSearchUrl({
        origin: nextOrigin,
        destination: nextDestination,
        departureDate: targetDate,
        passengers: passengersCount,
        tripType: 'one-way',
      })
    )
  }

  const resultCount = filteredAndSortedRoutes.length

  return (
    <div className="search-page overflow-x-clip pb-12">
      <FadeIn>
        {/* Unified Compact Search Command Bar */}
        <section
          className="mx-auto w-full max-w-[1520px] px-5 pt-4 pb-5 sm:px-8 xl:px-10"
          aria-label="Tìm chuyến xe"
        >
          <div className="group relative rounded-2xl border border-border bg-card px-5 py-4 shadow-sm">
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden="true">
              <CardWatermark variant="dong-son" position="top-right" />
            </div>

            <div className="relative z-10 mb-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
              <div className="flex flex-wrap items-center gap-3">
                <h1
                  className="m-0 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-accent px-3.5 py-1 font-sans text-sm font-bold tracking-tight text-foreground"
                  aria-label={origin && destination ? `${origin} đến ${destination}` : undefined}
                >
                  <span>{origin || 'Chọn điểm đi'}</span>
                  {tripType === 'round-trip' ? (
                    <ArrowLeftRight size={14} strokeWidth={2.5} className="shrink-0 text-primary" aria-hidden="true" />
                  ) : (
                    <ArrowRight size={14} strokeWidth={2.5} className="shrink-0 text-primary" aria-hidden="true" />
                  )}
                  <span>{destination || 'Chọn điểm đến'}</span>
                </h1>

                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={14} className="text-primary" aria-hidden="true" />
                    {departureDate ? format(departureDate, 'dd/MM/yyyy') : 'Chọn ngày đi'}
                    {tripType === 'round-trip' && returnDate
                      ? ` ↔ ${format(returnDate, 'dd/MM/yyyy')}`
                      : ''}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users size={14} className="text-primary" aria-hidden="true" />
                    {passengersCount} hành khách
                  </span>
                  <span className="hidden items-center gap-1.5 sm:inline-flex">
                    <Bus size={14} className="text-primary" aria-hidden="true" />
                    {filters.busTypes && filters.busTypes.length > 0
                      ? `${filters.busTypes.length} loại xe đã chọn`
                      : 'Tất cả loại xe'}
                  </span>
                </div>
              </div>

              <div className="hidden items-center gap-1.5 md:flex" aria-label="Tuyến phổ biến">
                <span className="mr-1 text-xs font-semibold text-muted-foreground">Gợi ý:</span>
                {QUICK_POPULAR_ROUTES.slice(0, 3).map((routeItem) => {
                  const isCurrent =
                    origin === routeItem.origin && destination === routeItem.destination
                  return (
                    <button
                      key={routeItem.label}
                      type="button"
                      onClick={() => handleQuickRoute(routeItem.origin, routeItem.destination)}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                        isCurrent
                          ? 'border-primary bg-accent text-accent-foreground'
                          : 'border-border bg-background/70 text-muted-foreground hover:border-primary/50 hover:bg-accent/60 hover:text-primary'
                      )}
                    >
                      {routeItem.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="relative z-10">
              <SearchForm
                isLoading={loading}
                compact
                initialValues={{
                  tripType,
                  origin,
                  destination,
                  departureDate,
                  returnDate,
                  passengers: passengersCount,
                }}
              />
            </div>
          </div>
        </section>

        {/* Main Split Layout: Sticky Filter Sidebar + Date Price Strip & Results */}
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 items-start gap-6 px-5 sm:px-8 lg:grid-cols-[310px_minmax(0,1fr)] xl:px-10">
          <aside className="hidden lg:sticky lg:top-[88px] lg:block">
            <FilterPanel
              priceRange={priceRange}
              availableOperators={availableOperators}
            />
          </aside>

          <section className="search-results grid-cols-1! min-w-0 max-w-full space-y-4" aria-labelledby="results-heading">
            {/* Round-trip context bar */}
            {hasSearchCriteria && tripType === 'round-trip' && returnDate && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-accent/65 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <ArrowLeftRight size={15} className="shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    Đang xem <strong>chiều đi</strong> ({origin} → {destination}) · Ngày về đã chọn:{' '}
                    <strong className="tabular-nums">{format(returnDate, 'dd/MM/yyyy')}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleViewReturnLeg}
                  className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-card px-3 py-1.5 font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <span>Xem chuyến chiều về ({destination} → {origin})</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Date Price Strip (+/- 3 days) */}
            {hasSearchCriteria && departureDate && (
              <DatePriceStrip
                origin={origin}
                destination={destination}
                selectedDate={departureDate}
                onSelectDate={handleSelectStripDate}
              />
            )}

            {/* Results header & Sort bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
              <div>
                <h2 id="results-heading" className="m-0 font-sans text-base font-extrabold text-foreground" aria-live="polite">
                  {loading
                    ? 'Đang tìm chuyến...'
                    : error
                      ? 'Chuyến xe chưa tải được'
                      : !hasSearchCriteria
                        ? 'Tìm chuyến xe liên tỉnh'
                        : `${resultCount} chuyến xe phù hợp`}
                </h2>
                <p className="mt-0.5 mb-0 text-xs text-muted-foreground">
                  {origin && destination
                    ? `${origin} → ${destination}${departureDate ? ` · ${format(departureDate, 'dd/MM/yyyy')}` : ''}`
                    : 'Chọn điểm đi và điểm đến để bắt đầu tìm kiếm'}
                </p>
              </div>

              <div className="search-sort flex flex-wrap items-center gap-2" role="group" aria-label="Sắp xếp kết quả">
                <span className="search-sort-label text-xs font-semibold text-muted-foreground">Sắp xếp</span>
                {SORT_OPTIONS.map((option) => {
                  const isActive = sortBy === option.id
                  const Icon = option.icon
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSort(option.id)}
                      className={cn(
                        'search-sort-button rounded-lg! border! transition-colors',
                        isActive
                          ? 'is-active border-primary! bg-accent! text-accent-foreground! font-bold! shadow-xs'
                          : 'border-input! bg-card! text-foreground! hover:border-primary/50! hover:bg-accent/50! hover:text-primary!'
                      )}
                    >
                      <Icon size={15} aria-hidden="true" />
                      <span>{option.label}</span>
                      {isActive && (
                        <ChevronDown
                          size={13}
                          aria-hidden="true"
                          className={cn('search-sort-chevron', sortOrder === 'desc' && 'is-desc')}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Active Filter Chips (1-tap removal + Clear all) */}
            <ActiveFilterChips priceRange={priceRange} />

            {/* Mobile Filter Trigger */}
            <button
              type="button"
              className="search-mobile-filter rounded-lg! border! border-input! bg-card! shadow-xs lg:hidden!"
              aria-expanded={showMobileFilters}
              aria-controls="search-filter-sheet"
              onClick={() => setShowMobileFilters(true)}
            >
              <Filter size={18} aria-hidden="true" />
              Bộ lọc nâng cao
              {activeFilterCount > 0 && (
                <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="search-results-list" aria-busy={loading}>
              {loading ? (
                <LoadingSkeleton />
              ) : error ? (
                <div
                  className="search-state search-state-error bg-card! border! border-destructive/30! rounded-2xl! shadow-xs"
                  role="alert"
                >
                  <span className="search-state-icon" aria-hidden="true">
                    <X size={22} />
                  </span>
                  <h3>Không tải được chuyến xe</h3>
                  <p>{error}</p>
                  <Button
                    type="button"
                    onClick={() => {
                      if (origin && destination && departureDate) {
                        void performSearch({
                          tripType,
                          origin,
                          destination,
                          departureDate,
                          returnDate,
                          passengers: passengersCount,
                        })
                      }
                    }}
                    className="search-secondary-action rounded-lg! border! border-input! bg-card! text-foreground! hover:border-primary! hover:bg-accent!"
                  >
                    Thử lại
                  </Button>
                </div>
              ) : !hasSearchCriteria ? (
                <div className="group relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-xs">
                  <CardWatermark variant="lotus" position="bottom-right" />
                  <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center">
                    <span
                      className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-accent text-primary"
                      aria-hidden="true"
                    >
                      <Bus size={22} />
                    </span>
                    <h3 className="m-0 font-sans text-lg font-extrabold text-foreground">
                      Bắt đầu tìm chuyến xe cho hành trình của bạn
                    </h3>
                    <p className="mt-2 mb-5 max-w-md text-sm leading-relaxed text-muted-foreground">
                      Chọn điểm đi, điểm đến và ngày khởi hành ở thanh tìm kiếm phía trên hoặc chọn nhanh một tuyến phổ biến dưới đây.
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {QUICK_POPULAR_ROUTES.map((routeItem) => (
                        <button
                          key={routeItem.fullLabel}
                          type="button"
                          onClick={() => handleQuickRoute(routeItem.origin, routeItem.destination)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-input bg-background px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:bg-accent hover:text-accent-foreground"
                        >
                          <span>{routeItem.fullLabel}</span>
                          <ArrowRight size={13} className="text-primary" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : resultCount === 0 ? (
                <div className="group relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-xs">
                  <CardWatermark variant="lotus" position="bottom-right" />
                  <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center">
                    <span
                      className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-accent text-primary"
                      aria-hidden="true"
                    >
                      <Bus size={22} />
                    </span>
                    <h3 className="m-0 font-sans text-lg font-extrabold text-foreground">
                      Không tìm thấy chuyến xe phù hợp
                    </h3>
                    <p className="mt-2 mb-5 max-w-md text-sm leading-relaxed text-muted-foreground">
                      Chưa có chuyến nào khớp với bộ lọc hoặc ngày đã chọn. Bạn có thể chọn ngày khác ở dải giá phía trên hoặc xóa bộ lọc.
                    </p>

                    <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
                      {QUICK_POPULAR_ROUTES.map((routeItem) => (
                        <button
                          key={routeItem.fullLabel}
                          type="button"
                          onClick={() => handleQuickRoute(routeItem.origin, routeItem.destination)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-input bg-background px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:bg-accent hover:text-accent-foreground"
                        >
                          <span>{routeItem.fullLabel}</span>
                          <ArrowRight size={13} className="text-primary" aria-hidden="true" />
                        </button>
                      ))}
                    </div>

                    <Button
                      type="button"
                      onClick={() => dispatch(resetFilters())}
                      className="search-secondary-action rounded-lg! border! border-input! bg-card! px-4! text-foreground! hover:border-primary! hover:bg-accent!"
                    >
                      Xóa bộ lọc
                    </Button>
                  </div>
                </div>
              ) : (
                <ul className="search-route-list m-0 grid list-none gap-4 p-0">
                  {filteredAndSortedRoutes.map((route) => (
                    <li key={route.id}>
                      <SearchRouteCard
                        route={route}
                        onBook={handleBookRoute}
                        searchQueryString={currentSearchQueryString}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </FadeIn>

      {showMobileFilters && (
        <div className="search-sheet-layer">
          <button
            type="button"
            className="search-sheet-backdrop"
            aria-label="Đóng bộ lọc"
            onClick={() => setShowMobileFilters(false)}
          />
          <div
            id="search-filter-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="search-sheet-title"
            className="search-sheet"
          >
            <div className="search-sheet-header">
              <h3 id="search-sheet-title">Bộ lọc tìm kiếm</h3>
              <button
                type="button"
                ref={sheetCloseRef}
                className="search-sheet-close"
                aria-label="Đóng bộ lọc"
                onClick={() => setShowMobileFilters(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="search-sheet-body">
              <FilterPanel
                className="filter-panel-sheet"
                priceRange={priceRange}
                availableOperators={availableOperators}
              />
            </div>

            <div className="search-sheet-footer">
              <Button
                type="button"
                onClick={() => setShowMobileFilters(false)}
                className="search-primary-action search-sheet-submit"
              >
                Xem {resultCount} kết quả
              </Button>
            </div>
          </div>
        </div>
      )}

      {isHeaderScrolled && (
        <button
          type="button"
          className="search-top-button bottom-20! md:bottom-5!"
          aria-label="Lên đầu trang"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            })
          }
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="search-page search-page-loading" role="status">
          <Bus size={20} aria-hidden="true" />
          <span>Đang tải trang tìm kiếm</span>
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  )
}

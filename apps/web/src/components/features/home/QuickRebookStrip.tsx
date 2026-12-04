'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeftRight, ArrowRight, History, RotateCcw, Sparkles, Trash2 } from 'lucide-react'
import { useAuth } from '@/lib/hooks/useAuth'
import { useMyBookings } from '@/lib/hooks/useBookings'
import {
  addLocalDays,
  buildSearchUrl,
  clearRecentSearches,
  formatLocalDateParam,
  loadRecentSearches,
  startOfLocalDay,
  type RecentSearchItem,
} from '@/components/features/search/searchUtils'

interface RawBookingRouteItem {
  id?: string
  bookingId?: string
  status?: string
  seats?: string[]
  passengers?: Array<{ seatNumber?: string }>
  route?: {
    origin?: string
    destination?: string
    from?: string
    to?: string
  }
}

const DEFAULT_SUGGESTED_ROUTES = [
  { origin: 'TP. Hồ Chí Minh', destination: 'Đà Lạt' },
  { origin: 'Hà Nội', destination: 'Sa Pa' },
  { origin: 'Huế', destination: 'Đà Nẵng' },
  { origin: 'TP. Hồ Chí Minh', destination: 'Nha Trang' },
] as const

export function QuickRebookStrip() {
  const { user } = useAuth()
  const { data: rawBookings = [] } = useMyBookings(Boolean(user))
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>([])
  const [tomorrowStr, setTomorrowStr] = useState<string>('')

  useEffect(() => {
    setRecentSearches(loadRecentSearches())
    setTomorrowStr(formatLocalDateParam(addLocalDays(startOfLocalDay(new Date()), 1)))
  }, [])

  const bookedRoutes = useMemo(() => {
    if (!user || !Array.isArray(rawBookings) || rawBookings.length === 0) return []
    const seen = new Set<string>()
    const results: Array<{ origin: string; destination: string; passengers: number }> = []

    for (const item of rawBookings as RawBookingRouteItem[]) {
      if (item.status === 'CANCELLED') continue
      const origin = (item.route?.origin || item.route?.from || '').trim()
      const destination = (item.route?.destination || item.route?.to || '').trim()
      if (!origin || !destination) continue
      const key = `${origin.toLowerCase()}->${destination.toLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)
      const seatCount = item.passengers?.length || item.seats?.length || 1
      results.push({ origin, destination, passengers: Math.min(5, Math.max(1, seatCount)) })
      if (results.length >= 3) break
    }
    return results
  }, [user, rawBookings])

  const handleClearRecent = () => {
    clearRecentSearches()
    setRecentSearches([])
  }

  const hasPersonalizedItems = recentSearches.length > 0 || bookedRoutes.length > 0

  return (
    <div
      aria-label="Tìm kiếm gần đây và đặt lại nhanh"
      className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5"
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
        {hasPersonalizedItems ? (
          <>
            <History size={13} className="text-primary" aria-hidden="true" />
            <span>Tìm kiếm gần đây &amp; Đặt lại nhanh:</span>
          </>
        ) : (
          <>
            <Sparkles size={13} className="text-primary" aria-hidden="true" />
            <span>Tuyến đặt nhanh:</span>
          </>
        )}
      </span>

      {/* Past Booked Routes (1-click Re-book) */}
      {bookedRoutes.map((item) => (
        <Link
          key={`rebook-${item.origin}-${item.destination}`}
          href={buildSearchUrl({
            origin: item.origin,
            destination: item.destination,
            departureDate: tomorrowStr || undefined,
            passengers: item.passengers,
            tripType: 'one-way',
          })}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-accent/80 px-3 py-1 text-xs font-bold text-accent-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
        >
          <RotateCcw size={12} aria-hidden="true" />
          <span>
            {item.origin} → {item.destination}
          </span>
          <span className="rounded bg-card/80 px-1.5 py-0.2 text-[10px] font-bold text-primary">
            Đặt lại
          </span>
        </Link>
      ))}

      {/* Recent Searches from localStorage */}
      {recentSearches.map((item, idx) => (
        <Link
          key={`recent-${idx}-${item.origin}-${item.destination}-${item.tripType}`}
          href={buildSearchUrl({
            origin: item.origin,
            destination: item.destination,
            departureDate: item.departureDate || tomorrowStr || undefined,
            returnDate: item.returnDate,
            tripType: item.tripType,
            passengers: item.passengers,
          })}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:border-primary/60 hover:bg-accent/60 hover:text-primary"
        >
          {item.tripType === 'round-trip' ? (
            <ArrowLeftRight size={11} className="text-primary" aria-hidden="true" />
          ) : (
            <ArrowRight size={11} className="text-primary" aria-hidden="true" />
          )}
          <span>
            {item.origin} → {item.destination}
          </span>
          <span className="text-[11px] text-muted-foreground">({item.passengers} khách)</span>
        </Link>
      ))}

      {/* Default quick routes when user has no history yet */}
      {!hasPersonalizedItems &&
        DEFAULT_SUGGESTED_ROUTES.map((item) => (
          <Link
            key={`default-${item.origin}-${item.destination}`}
            href={buildSearchUrl({
              origin: item.origin,
              destination: item.destination,
              departureDate: tomorrowStr || undefined,
              passengers: 1,
              tripType: 'one-way',
            })}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:border-primary/60 hover:bg-accent/60 hover:text-primary"
          >
            <span>
              {item.origin} → {item.destination}
            </span>
            <ArrowRight size={11} className="text-primary" aria-hidden="true" />
          </Link>
        ))}

      {recentSearches.length > 0 && (
        <button
          type="button"
          onClick={handleClearRecent}
          className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Trash2 size={11} aria-hidden="true" />
          <span>Xóa lịch sử tìm</span>
        </button>
      )}
    </div>
  )
}

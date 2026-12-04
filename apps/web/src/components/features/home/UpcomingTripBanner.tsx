'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarClock, Ticket } from 'lucide-react'
import { useAuth } from '@/lib/hooks/useAuth'
import { useMyBookings } from '@/lib/hooks/useBookings'

interface RawBookingLike {
  id?: string
  bookingId?: string
  bookingCode?: string
  status?: string
  departureDate?: string
  seats?: string[]
  passengers?: Array<{ seatNumber?: string }>
  route?: {
    origin?: string
    destination?: string
    from?: string
    to?: string
    departureTime?: string
  }
}

function getRelativeCountdown(departure: Date): string {
  const diffMs = departure.getTime() - Date.now()
  if (diffMs <= 0) return 'Sắp khởi hành'
  const hours = Math.floor(diffMs / (1000 * 60 * 60))
  if (hours < 24) {
    return hours <= 1 ? 'Khởi hành trong chưa đầy 1 giờ' : `Còn khoảng ${hours} giờ nữa`
  }
  const days = Math.ceil(hours / 24)
  return `Còn ${days} ngày nữa`
}

export function UpcomingTripBanner() {
  const { user } = useAuth()
  const { data: rawBookings = [] } = useMyBookings(Boolean(user))

  const nextTrip = useMemo(() => {
    if (!user || !Array.isArray(rawBookings) || rawBookings.length === 0) return null
    const now = Date.now()

    const upcoming = (rawBookings as RawBookingLike[])
      .filter((b) => b.status === 'CONFIRMED')
      .map((b) => {
        const rawTime = b.route?.departureTime || b.departureDate || ''
        const depDate = rawTime ? new Date(rawTime) : null
        const timestamp = depDate && !Number.isNaN(depDate.getTime()) ? depDate.getTime() : null
        const origin = b.route?.origin || b.route?.from || ''
        const destination = b.route?.destination || b.route?.to || ''
        const seats =
          b.passengers?.map((p) => p.seatNumber).filter(Boolean) ||
          b.seats ||
          []
        return {
          id: b.id || b.bookingId || '',
          bookingCode: b.bookingCode || b.id || '',
          origin,
          destination,
          depDate,
          timestamp,
          seats,
        }
      })
      .filter((item) => item.id && item.timestamp !== null && item.timestamp > now)
      .sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0))

    return upcoming[0] ?? null
  }, [user, rawBookings])

  if (!nextTrip || !nextTrip.depDate) return null

  const dateLabel = nextTrip.depDate.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
  const timeLabel = nextTrip.depDate.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div
      role="region"
      aria-label="Chuyến sắp khởi hành"
      className="mb-4 flex flex-col gap-3 rounded-2xl border border-primary/30 bg-accent/70 px-4 py-3 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs">
          <CalendarClock size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-primary">
              Chuyến sắp khởi hành
            </span>
            <span className="text-xs font-semibold text-foreground/80">
              {getRelativeCountdown(nextTrip.depDate)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm font-bold text-foreground">
            {nextTrip.origin && nextTrip.destination
              ? `${nextTrip.origin} → ${nextTrip.destination}`
              : `Mã vé ${nextTrip.bookingCode}`}{' '}
            <span className="font-normal text-muted-foreground">
              · {timeLabel}, {dateLabel}
              {nextTrip.seats.length > 0 ? ` · Ghế ${nextTrip.seats.join(', ')}` : ''}
            </span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Link
          href={`/booking/ticket/${encodeURIComponent(nextTrip.id)}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-2xs transition-colors hover:bg-primary-deep"
        >
          <Ticket size={14} aria-hidden="true" />
          <span>Mở vé điện tử</span>
        </Link>
        <Link
          href="/profile/bookings"
          className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <span>Tất cả vé</span>
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

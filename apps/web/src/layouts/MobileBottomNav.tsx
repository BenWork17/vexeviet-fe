'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Compass, MapPinned, ReceiptText, Ticket, UserRound } from 'lucide-react'
import { useAuth } from '@/lib/hooks/useAuth'
import { cn } from '@/lib/utils'

interface BottomNavItem {
  id: string
  href: string
  label: string
  Icon: typeof Ticket
  isActive: (pathname: string) => boolean
}

export function MobileBottomNav() {
  const pathname = usePathname() || '/'
  const { user } = useAuth()

  const items: BottomNavItem[] = [
    {
      id: 'search',
      href: '/search',
      label: 'Tìm vé',
      Icon: Ticket,
      isActive: (p) => p === '/' || p === '/search' || p.startsWith('/search/') || p.startsWith('/routes/'),
    },
    {
      id: 'travel',
      href: '/travel',
      label: 'Bản đồ',
      Icon: MapPinned,
      isActive: (p) => p === '/travel' || p.startsWith('/travel/'),
    },
    {
      id: 'explore',
      href: '/explore',
      label: 'Khám phá',
      Icon: Compass,
      isActive: (p) => p === '/explore' || p.startsWith('/explore/'),
    },
    {
      id: 'tickets',
      href: user ? '/profile/bookings' : '/booking/lookup',
      label: 'Vé của tôi',
      Icon: ReceiptText,
      isActive: (p) =>
        p === '/profile/bookings' ||
        p.startsWith('/profile/bookings/') ||
        p === '/booking/lookup' ||
        p.startsWith('/booking/lookup/'),
    },
    {
      id: 'account',
      href: user ? '/profile' : '/login',
      label: 'Tài khoản',
      Icon: UserRound,
      isActive: (p) => p === '/profile' || p === '/login' || p === '/register',
    },
  ]

  return (
    <nav
      aria-label="Điều hướng nhanh di động"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md shadow-[0_-4px_18px_-6px_rgba(15,23,42,0.12)] md:hidden"
    >
      <ul className="m-0 grid h-16 list-none grid-cols-5 p-0">
        {items.map(({ id, href, label, Icon, isActive }) => {
          const active = isActive(pathname)
          return (
            <li key={id} className="min-w-0">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-full w-full flex-col items-center justify-center gap-1 px-1 text-[11px] font-bold transition-colors',
                  active
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-primary"
                  />
                )}
                <Icon
                  size={19}
                  strokeWidth={active ? 2.4 : 2}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

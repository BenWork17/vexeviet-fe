'use client'

import '@/styles/home.css'
import '@/styles/search.css'
import { useCallback } from 'react'
import { Button } from '@vexeviet/ui'
import { SearchForm, type SearchFormValues } from '@/components/features/search/SearchForm'
import { buildSearchUrl } from '@/components/features/search/searchUtils'
import { useRouter } from 'next/navigation'
import {
  HandFramingHero,
  PopularRoutesSection,
  QuickRebookStrip,
  StatsSection,
  UpcomingTripBanner,
} from '@/components/features/home'
import { CardWatermark } from '@/components/brand'
import { FadeIn } from '@/components/motion'
import { ArrowRight, Clock3, MapPin, Search, ShieldCheck, TicketCheck } from 'lucide-react'

export default function HomePage() {
  const router = useRouter()

  const scrollToSection = useCallback((id: string) => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    })
  }, [])

  const handleSearch = (values: SearchFormValues) => {
    router.push(
      buildSearchUrl({
        origin: values.origin,
        destination: values.destination,
        departureDate: values.departureDate,
        returnDate: values.tripType === 'round-trip' ? values.returnDate : undefined,
        tripType: values.tripType,
        passengers: values.passengers,
      })
    )
  }

  return (
    <FadeIn className="overflow-x-clip bg-background text-foreground">
      {/* Above-the-Fold Hero & Immediate Search Section */}
      <section className="bg-background pt-5 pb-10 lg:pt-7 lg:pb-12">
        <div className="mx-auto w-full max-w-[1520px] px-5 sm:px-8 lg:px-10 xl:px-12">
          {/* Upcoming Confirmed Trip Banner (for authenticated users with an upcoming trip) */}
          <UpcomingTripBanner />

          {/* Compact Hero Heading Row */}
          <div className="mb-5 flex flex-col gap-4 lg:mb-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-accent px-3.5 py-1 text-xs font-bold tracking-wide text-accent-foreground">
                <ShieldCheck size={14} aria-hidden="true" />
                <span>Thông tin chuyến xe minh bạch trước khi bạn đặt</span>
              </div>
              <h1 className="text-3xl leading-[1.06] tracking-tight text-foreground sm:text-4xl xl:text-5xl">
                Đi xa cùng VeXeViet.
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Chọn tuyến một chiều hoặc khứ hồi, so sánh giá theo ngày và giữ chỗ trong vài bước rõ ràng.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:pb-1">
              <Button
                type="button"
                variant="outline"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-border-strong bg-card px-4 text-sm font-bold text-foreground transition-colors hover:border-primary hover:bg-accent hover:text-accent-foreground"
                onClick={() => scrollToSection('popular-routes')}
              >
                <span>Xem tuyến phổ biến</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* Above-the-Fold Integrated Search Card (SSR-rendered, zero skeleton flash) */}
          <div
            id="search-section"
            aria-labelledby="search-heading"
            className="relative z-30 w-full"
          >
            <div className="group relative rounded-2xl border border-border bg-card p-4 shadow-md transition-all duration-300 hover:border-primary/35 sm:p-6 lg:px-7 lg:py-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
              >
                <CardWatermark variant="route-ribbon" position="bottom-right" />
              </div>

              <div className="relative z-10">
                <div className="mb-4 flex flex-col gap-2 border-b border-border/80 pb-3.5 lg:flex-row lg:items-center lg:justify-between">
                  <h2 id="search-heading" className="text-lg font-extrabold text-foreground sm:text-xl">
                    Tìm chuyến xe liên tỉnh
                  </h2>
                  <div
                    className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-semibold text-muted-foreground"
                    aria-label="Lợi ích khi tìm vé"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={14} className="text-primary" aria-hidden="true" />
                      63 tỉnh thành linh hoạt
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 size={14} className="text-primary" aria-hidden="true" />
                      So sánh giờ chạy tức thì
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <TicketCheck size={14} className="text-primary" aria-hidden="true" />
                      Giữ chỗ nhanh, giá minh bạch
                    </span>
                  </div>
                </div>

                <SearchForm onSubmit={handleSearch} compact />

                {/* Recent Searches & Quick Re-book Strip */}
                <QuickRebookStrip />
              </div>
            </div>
          </div>

          {/* Cinematic Hand-Framing Hero Visual cleanly spaced below the search card */}
          <div className="relative z-10 mt-10 lg:mt-14">
            <HandFramingHero />
          </div>
        </div>
      </section>

      <PopularRoutesSection />
      <StatsSection />

      {/* Bottom CTA Banner */}
      <section className="bg-background py-10 lg:py-14" aria-labelledby="cta-heading">
        <div className="mx-auto w-full max-w-[1520px] px-5 sm:px-8 lg:px-10 xl:px-12">
          <div className="group relative flex flex-col gap-6 overflow-hidden rounded-2xl border border-border bg-card px-6 py-8 shadow-sm transition-all duration-300 hover:border-primary/35 hover:shadow-md sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:px-12 lg:py-11">
            <CardWatermark variant="dong-son" position="top-right" />
            <div className="relative z-10 max-w-2xl space-y-2">
              <h2 id="cta-heading" className="text-2xl text-foreground sm:text-3xl lg:text-4xl">
                Sẵn sàng cho cung đường tiếp theo?
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Chọn tuyến xe phù hợp hôm nay, để ngày khởi hành chỉ còn là một điểm hẹn nhẹ nhàng.
              </p>
            </div>
            <div className="relative z-10 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-xs transition-colors hover:bg-primary-deep"
                onClick={() => scrollToSection('search-section')}
              >
                <Search size={18} aria-hidden="true" />
                <span>Tìm chuyến xe</span>
              </Button>
              <Button
                asChild
                variant="outline"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border-strong bg-card px-6 text-sm font-bold text-foreground transition-colors hover:border-primary hover:bg-accent hover:text-accent-foreground"
              >
                <a href="mailto:hello@vexeviet.vn?subject=T%C6%B0%20v%E1%BA%A5n%20%C4%91%E1%BA%B7t%20v%C3%A9">
                  Liên hệ tư vấn
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </FadeIn>
  )
}

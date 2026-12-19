import { Spinner } from '@/components/ui/spinner';

export default function ExploreLoading() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Accessible Status */}
        <div
          className="mb-4 flex items-center gap-2 text-xs font-medium text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          <Spinner size="sm" label="Đang tải trang Khám phá Việt Nam" />
          <span>Đang tải điểm đến khám phá…</span>
        </div>

        {/* Clean 2-Row Header Skeleton */}
        <div className="space-y-4 border-b border-border/70 pb-5" aria-hidden="true">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <div className="h-9 w-64 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
              <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-10 w-64 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="h-10 w-24 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-9 w-24 animate-pulse rounded-full bg-muted motion-reduce:animate-none"
                />
              ))}
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <div className="h-9 w-28 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="h-9 w-28 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
            </div>
          </div>
        </div>

        {/* Cinematic Photographic Hero Skeleton */}
        <div className="mt-6" aria-hidden="true">
          <div className="aspect-[4/5] w-full animate-pulse rounded-3xl bg-muted sm:aspect-[16/9] lg:aspect-[21/9] lg:max-h-[480px] motion-reduce:animate-none" />
        </div>

        {/* Compact Inline Vibe Strip Skeleton */}
        <div className="mt-5 flex items-center gap-2 overflow-hidden" aria-hidden="true">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div
              key={idx}
              className="h-9 w-24 shrink-0 animate-pulse rounded-full bg-muted motion-reduce:animate-none"
            />
          ))}
        </div>

        {/* Visual-First 3-Column Photo Cards Skeleton */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-hn-sm"
            >
              <div className="aspect-[4/3] w-full animate-pulse bg-muted motion-reduce:animate-none" />
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                  <div className="h-4 w-12 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                </div>
                <div className="h-4 w-5/6 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="flex items-center justify-between border-t border-border/60 pt-3">
                  <div className="h-5 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                  <div className="flex gap-2">
                    <div className="h-8 w-16 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                    <div className="h-8 w-20 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

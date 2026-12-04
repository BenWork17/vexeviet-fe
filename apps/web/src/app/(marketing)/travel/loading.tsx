import { Spinner } from '@/components/ui/spinner';

export default function TravelLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1680px] px-4 py-4">
        <div className="mb-3 flex items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-semibold text-muted-foreground shadow-hn-sm">
          <Spinner size="sm" label="Đang tải bản đồ du lịch" />
          <span>Đang tải bản đồ màu sống động và lịch trình du lịch…</span>
        </div>

        <div
          className="grid gap-4 lg:h-[calc(100dvh-160px)] lg:grid-cols-[420px_minmax(0,1fr)]"
          aria-hidden="true"
        >
          <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-hn-sm">
            <div className="h-10 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            <div className="h-28 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
          </div>
          <div className="min-h-[540px] animate-pulse rounded-2xl border border-border bg-muted lg:h-full motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}

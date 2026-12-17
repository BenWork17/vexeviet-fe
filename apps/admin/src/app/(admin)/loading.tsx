export default function AdminLoading() {
  return (
    <div className="space-y-5" role="status" aria-busy="true" aria-label="Đang tải dữ liệu quản trị">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="flex min-h-[97px] items-center gap-3.5 rounded-[20px] border border-border/50 bg-sheet px-4 py-4 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.05)]"
          >
            <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-raised motion-reduce:animate-none" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3 w-20 animate-pulse rounded bg-raised motion-reduce:animate-none" />
              <div className="h-6 w-24 animate-pulse rounded bg-raised motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-[320px] animate-pulse rounded-[20px] border border-border/50 bg-sheet shadow-[0_18px_40px_-12px_rgba(15,23,42,0.05)] motion-reduce:animate-none" />
        <div className="h-[320px] animate-pulse rounded-[20px] border border-border/50 bg-sheet shadow-[0_18px_40px_-12px_rgba(15,23,42,0.05)] motion-reduce:animate-none" />
      </div>
    </div>
  );
}

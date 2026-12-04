'use client';

import { useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp } from 'lucide-react';

export function AnalyticsSection({
  title = 'Phân tích nhanh',
  scopeLabel,
  rightSlot,
  defaultOpen = true,
  children,
}: {
  title?: string;
  scopeLabel?: string;
  rightSlot?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="mt-5" aria-label={title}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
            <BarChart3 className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
            {title}
          </span>
          {scopeLabel ? (
            <span className="rounded bg-raised px-2 py-0.5 text-[11px] text-muted">{scopeLabel}</span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {rightSlot}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            className="inline-flex h-7 items-center gap-1 rounded-control border border-border bg-sheet px-2 text-[12px] text-muted transition-colors duration-[120ms] hover:bg-active hover:text-ink"
          >
            {open ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                Thu gọn
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                Mở biểu đồ
              </>
            )}
          </button>
        </div>
      </div>

      {open ? children : null}
    </section>
  );
}

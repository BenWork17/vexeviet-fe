'use client';

import { CheckCircle2, Clock3, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { RefundPolicySummary } from './tripHubUtils';

const MILESTONES = [
  {
    id: 'full' as const,
    windowLabel: '> 24 giờ',
    percentLabel: 'Hoàn 100%',
    desc: 'Hủy miễn phí trước 24h khởi hành',
  },
  {
    id: 'half' as const,
    windowLabel: '12 – 24 giờ',
    percentLabel: 'Hoàn 50%',
    desc: 'Hoàn một nửa giá trị vé',
  },
  {
    id: 'none' as const,
    windowLabel: '< 12 giờ',
    percentLabel: 'Hoàn 0%',
    desc: 'Không áp dụng hoàn tiền',
  },
];

export function RefundPolicyTimeline({ policy }: { policy: RefundPolicySummary }) {
  return (
    <div className="mt-3 space-y-3">
      {/* Unified 3-milestone timeline bar */}
      <div
        className="grid grid-cols-3 gap-2"
        aria-label="Mốc hoàn tiền theo thời gian trước giờ khởi hành"
      >
        {MILESTONES.map((step) => {
          const isCurrent = policy.tier === step.id;
          return (
            <div
              key={step.id}
              className={cn(
                'relative rounded-lg border p-2.5 text-center transition-colors',
                isCurrent
                  ? step.id === 'full'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : step.id === 'half'
                      ? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                      : 'border-destructive bg-error-soft text-error-ink'
                  : 'border-border bg-muted/40 text-muted-foreground'
              )}
            >
              {isCurrent && (
                <span className="mb-1 inline-block rounded-full bg-foreground px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-background">
                  Mốc hiện tại
                </span>
              )}
              <p className="text-[11px] font-bold">{step.windowLabel}</p>
              <p className="mt-0.5 text-sm font-black">{step.percentLabel}</p>
              <p className="mt-0.5 text-[10px] leading-tight opacity-85">{step.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Applicable summary callout */}
      <div
        className={cn(
          'flex items-start gap-2.5 rounded-lg border p-3 text-xs',
          policy.tier === 'full' || policy.tier === 'pending-free'
            ? 'border-emerald-500/30 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
            : policy.tier === 'half'
              ? 'border-amber-500/30 bg-amber-50/70 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200'
              : 'border-destructive/30 bg-error-soft/70 text-error-ink'
        )}
      >
        {policy.tier === 'full' || policy.tier === 'pending-free' ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : policy.tier === 'half' ? (
          <Clock3 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <div className="space-y-0.5">
          <p className="font-bold">{policy.summaryText}</p>
          {policy.tier !== 'pending-free' && (
            <p className="font-medium opacity-90">
              Số tiền dự kiến hoàn lại:{' '}
              <strong className="font-mono">
                {policy.estimatedRefundAmount.toLocaleString('vi-VN')} ₫
              </strong>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

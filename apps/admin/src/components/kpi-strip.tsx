import Link from 'next/link';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';

export type KpiIconTone = 'orange' | 'gradient' | 'emerald' | 'sky' | 'amber' | 'rose' | 'soft';

export type KpiCell = {
  label: string;
  value: string;
  tone?: 'ink' | 'negative' | 'positive' | 'accent';
  icon?: ReactNode;
  iconTone?: KpiIconTone;
  delta?: string;
  deltaCaption?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  hint?: string;
  href?: string;
};

const iconWellTones: Record<KpiIconTone, string> = {
  orange: 'bg-active text-accent',
  gradient:
    'bg-gradient-to-br from-[#fb923c] via-[#f97316] to-[#ea580c] text-white shadow-[0_8px_18px_-4px_rgba(249,115,22,0.45)]',
  emerald: 'bg-pill-positive-bg text-positive',
  sky: 'bg-pill-info-bg text-info',
  amber: 'bg-pill-warning-bg text-warning',
  rose: 'bg-pill-negative-bg text-negative',
  soft: 'bg-raised text-ink',
};

const valueToneClass: Record<NonNullable<KpiCell['tone']>, string> = {
  ink: 'text-ink',
  negative: 'text-negative',
  positive: 'text-positive',
  accent: 'text-accent-deep',
};

const deltaToneClass: Record<NonNullable<KpiCell['deltaTone']>, string> = {
  positive: 'text-positive',
  negative: 'text-negative',
  neutral: 'text-muted',
};

function getValueSizeClass(value: string, denseRow: boolean): string {
  const len = value.trim().length;
  if (denseRow) {
    if (len >= 13) return 'text-[15px] sm:text-[18px] xl:text-[14px] 2xl:text-[18px]';
    if (len >= 9) return 'text-[17px] sm:text-[19px] xl:text-[16px] 2xl:text-[20px]';
    return 'text-[20px] sm:text-[22px] xl:text-[20px] 2xl:text-[23px]';
  }
  if (len >= 13) return 'text-[18px] sm:text-[20px] xl:text-[21px]';
  return 'text-[21px] sm:text-[24px]';
}

export function KpiStrip({ cells, className }: { cells: KpiCell[]; className?: string }) {
  const denseRow = cells.length >= 5;

  return (
    <div className={clsx('grid gap-4', className ?? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')}>
      {cells.map((cell) => {
        const iconTone = cell.iconTone ?? 'orange';
        const tone = cell.tone ?? 'ink';
        const deltaTone = cell.deltaTone ?? 'positive';
        const cardClasses = clsx(
          'group relative flex min-h-[97px] min-w-0 items-center rounded-[20px] border border-border/50 bg-sheet shadow-[0_18px_40px_-12px_rgba(15,23,42,0.06),0_2px_6px_rgba(15,23,42,0.03)]',
          denseRow ? 'gap-3 px-4 py-4 xl:gap-2.5 xl:px-3.5 2xl:gap-3.5 2xl:px-4' : 'gap-4 px-5 py-4',
          cell.href &&
            'transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-[0_20px_42px_-12px_rgba(249,115,22,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
        );

        const inner = (
          <>
            {cell.icon ? (
              <span
                aria-hidden="true"
                className={clsx(
                  'grid shrink-0 place-items-center rounded-full [&>svg]:h-5 [&>svg]:w-5 2xl:[&>svg]:h-6 2xl:[&>svg]:w-6',
                  denseRow ? 'h-12 w-12 xl:h-11 xl:w-11 2xl:h-14 2xl:w-14' : 'h-14 w-14 [&>svg]:h-6 [&>svg]:w-6',
                  iconWellTones[iconTone]
                )}
              >
                {cell.icon}
              </span>
            ) : null}

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium leading-tight text-muted" title={cell.label}>
                {cell.label}
              </p>
              <p
                className={clsx(
                  'mt-0.5 truncate font-sans font-bold leading-snug tracking-tight tabular',
                  getValueSizeClass(cell.value, denseRow),
                  valueToneClass[tone]
                )}
                title={cell.value}
              >
                {cell.value}
              </p>

              {cell.delta ? (
                <p className="mt-0.5 flex items-baseline gap-1 truncate text-[11.5px] leading-tight">
                  <span className={clsx('shrink-0 font-bold tabular', deltaToneClass[deltaTone])}>
                    {cell.delta}
                  </span>
                  {cell.deltaCaption ? (
                    <span className="truncate font-medium text-muted">{cell.deltaCaption}</span>
                  ) : null}
                </p>
              ) : cell.hint ? (
                <p className="mt-0.5 truncate text-[11.5px] font-medium leading-tight text-muted" title={cell.hint}>
                  {cell.hint}
                </p>
              ) : null}
            </div>
          </>
        );

        if (cell.href) {
          return (
            <Link key={cell.label} href={cell.href} className={cardClasses}>
              {inner}
            </Link>
          );
        }

        return (
          <div key={cell.label} className={cardClasses}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

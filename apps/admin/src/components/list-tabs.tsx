'use client';

import { useRef } from 'react';
import { clsx } from 'clsx';

export function ListTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  disabled = false,
  disabledTitle,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>;
  value: T;
  onChange: (next: T) => void;
  label: string;
  /** Renders the whole tablist inert — for a filter the endpoint cannot apply. */
  disabled?: boolean;
  disabledTitle?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  return (
    <div
      role="tablist"
      aria-label={label}
      aria-disabled={disabled || undefined}
      title={disabled ? disabledTitle : undefined}
      className="mt-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-border/60 bg-raised/70 p-1.5"
    >
      {tabs.map((tab, index) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            role="tab"
            type="button"
            aria-selected={active}
            disabled={disabled}
            tabIndex={disabled ? -1 : active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => {
              if (disabled) return;
              let nextIdx: number | null = null;
              if (event.key === 'ArrowRight') nextIdx = (index + 1) % tabs.length;
              else if (event.key === 'ArrowLeft') nextIdx = (index - 1 + tabs.length) % tabs.length;
              else if (event.key === 'Home') nextIdx = 0;
              else if (event.key === 'End') nextIdx = tabs.length - 1;
              if (nextIdx === null) return;
              event.preventDefault();
              const next = tabs[nextIdx];
              if (next) {
                onChange(next.id);
                refs.current[nextIdx]?.focus();
              }
            }}
            className={clsx(
              'relative inline-flex h-9 items-center whitespace-nowrap rounded-xl px-3.5 text-[13px] transition-all duration-150 focus-visible:outline-offset-1',
              disabled
                ? 'cursor-not-allowed text-control'
                : active
                  ? 'bg-accent font-semibold text-white shadow-[0_6px_16px_-6px_rgba(249,115,22,0.55)]'
                  : 'font-medium text-muted hover:bg-raised hover:text-ink'
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' ? (
              <span
                className={clsx(
                  'ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] tabular',
                  active ? 'bg-white/20 text-white' : 'bg-raised text-muted'
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

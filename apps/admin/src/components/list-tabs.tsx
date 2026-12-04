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
      className="mt-5 flex gap-6 overflow-x-auto border-b border-border px-0.5 pt-1"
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
              'relative -mb-px whitespace-nowrap pb-2.5 text-[13px] transition-colors duration-[120ms] focus-visible:outline-offset-0',
              disabled
                ? 'cursor-not-allowed text-control'
                : active
                  ? 'font-semibold text-ink'
                  : 'font-normal text-muted hover:text-ink'
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' ? <span className="ml-1.5 tabular text-muted">{tab.count}</span> : null}
            {active && !disabled ? <span aria-hidden="true" className="absolute -bottom-px left-0 right-0 h-[2px] bg-accent" /> : null}
          </button>
        );
      })}
    </div>
  );
}

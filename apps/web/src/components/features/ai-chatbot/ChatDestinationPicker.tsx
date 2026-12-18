'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import {
  normalizeVietnamese,
  POPULAR_CHAT_DESTINATIONS,
  searchDestinationSuggestions,
} from './chatbot-helpers';

interface ChatDestinationPickerProps {
  destination: string;
  origin: string;
  open: boolean;
  onOpenChange: (nextOpen: boolean) => void;
  onSelectDestination: (nextDestination: string) => void;
  onChangeOrigin: (nextOrigin: string) => void;
}

export function ChatDestinationPicker({
  destination,
  origin,
  open,
  onOpenChange,
  onSelectDestination,
  onChangeOrigin,
}: ChatDestinationPickerProps) {
  const [query, setQuery] = useState('');
  const [originDraft, setOriginDraft] = useState(origin);
  const wrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOriginDraft(origin);
  }, [origin]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);
    const handleOutsideClick = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        onOpenChange(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [open, onOpenChange]);

  const suggestions = useMemo(() => searchDestinationSuggestions(query, 10), [query]);
  const trimmedQuery = query.trim();
  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const normQuery = normalizeVietnamese(trimmedQuery);
    return suggestions.some(
      (item) =>
        normalizeVietnamese(item.value) === normQuery ||
        normalizeVietnamese(item.label) === normQuery,
    );
  }, [suggestions, trimmedQuery]);

  const applyDestination = (value: string) => {
    const cleaned = value.trim();
    if (!cleaned) return;
    onSelectDestination(cleaned);
    onOpenChange(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedQuery) return;
    if (suggestions.length > 0 && hasExactMatch) {
      applyDestination(suggestions[0]!.value);
      return;
    }
    applyDestination(trimmedQuery);
  };

  return (
    <div ref={wrapRef} className="vxc-dest-wrap">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Chọn điểm đến đang hỏi đáp: ${destination}`}
        className="vxc-dest-pill"
      >
        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{destination}</span>
        <ChevronDown
          className={cn('h-3.5 w-3.5 shrink-0 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className="vxc-dest-popover"
          role="dialog"
          aria-label="Chọn điểm đến cho Trợ lý AI"
        >
          <div className="vxc-dest-popover-head">
            <span className="vxc-dest-popover-title">Chọn điểm đến &amp; nơi đi</span>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Đóng chọn điểm đến"
              className="vxc-dest-popover-close"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="vxc-dest-search-row">
            <Search className="vxc-dest-search-icon h-3.5 w-3.5" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm hoặc nhập điểm đến (VD: Phú Quốc, Sa Pa)…"
              className="vxc-dest-search-input"
              maxLength={80}
            />
          </form>

          <div className="vxc-origin-row">
            <label htmlFor="vxc-origin-input" className="vxc-origin-label">
              Đi từ (tuỳ chọn):
            </label>
            <input
              id="vxc-origin-input"
              type="text"
              value={originDraft}
              onChange={(event) => {
                setOriginDraft(event.target.value);
                onChangeOrigin(event.target.value);
              }}
              placeholder="VD: Hà Nội, Huế, TP.HCM…"
              className="vxc-origin-input"
              maxLength={60}
            />
          </div>

          {!trimmedQuery && (
            <div className="vxc-dest-chips" aria-label="Điểm đến phổ biến">
              {POPULAR_CHAT_DESTINATIONS.slice(0, 8).map((item) => {
                const selected =
                  normalizeVietnamese(item.value) === normalizeVietnamese(destination);
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => applyDestination(item.value)}
                    className={cn('vxc-dest-chip', selected && 'is-selected')}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}

          <ul className="vxc-dest-list" role="listbox" aria-label="Danh sách điểm đến gợi ý">
            {trimmedQuery && !hasExactMatch && (
              <li>
                <button
                  type="button"
                  onClick={() => applyDestination(trimmedQuery)}
                  className="vxc-dest-option is-custom"
                >
                  <span className="truncate font-semibold">
                    Hỏi về &ldquo;{trimmedQuery}&rdquo;
                  </span>
                  <span className="vxc-dest-region">Tự nhập</span>
                </button>
              </li>
            )}

            {suggestions.map((item) => {
              const selected =
                normalizeVietnamese(item.value) === normalizeVietnamese(destination);
              return (
                <li key={item.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => applyDestination(item.value)}
                    className={cn('vxc-dest-option', selected && 'is-selected')}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Check
                        className={cn(
                          'h-3.5 w-3.5 shrink-0 text-primary',
                          selected ? 'opacity-100' : 'opacity-0',
                        )}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="vxc-dest-region">{item.regionLabel}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

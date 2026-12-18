'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, MapPin } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import {
  ALL_DESTINATIONS,
  resolveCityKey,
  searchDestinations,
  type QuickDestinationChip,
} from '@/components/features/travel-assistant/data/city-guides';

interface DestinationPickerProps {
  value: string;
  onValueChange: (destination: string, chip?: QuickDestinationChip) => void;
  placeholder?: string;
  disabled?: boolean;
}

const DROPDOWN_MAX_HEIGHT = 296;

export function DestinationPicker({
  value,
  onValueChange,
  placeholder = 'Chọn tỉnh/điểm đến…',
  disabled = false,
}: DestinationPickerProps) {
  const [open, setOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [inputValue, setInputValue] = React.useState(value);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [dropdownStyle, setDropdownStyle] = React.useState<React.CSSProperties>({});

  const inputRef = React.useRef<HTMLInputElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const listboxId = React.useId();

  const resolvedKey = React.useMemo(() => resolveCityKey(value), [value]);
  const selectedChip = React.useMemo(
    () => ALL_DESTINATIONS.find((item) => item.guideKey === resolvedKey) ?? null,
    [resolvedKey],
  );

  const filtered = React.useMemo(() => searchDestinations(searchQuery), [searchQuery]);

  const groups = React.useMemo(
    () => [
      { label: 'Miền Bắc', items: filtered.filter((item) => item.region === 'north') },
      {
        label: 'Miền Trung & Tây Nguyên',
        items: filtered.filter((item) => item.region === 'central'),
      },
      { label: 'Miền Nam & ĐBSCL', items: filtered.filter((item) => item.region === 'south') },
    ],
    [filtered],
  );

  const orderedItems = React.useMemo(
    () => groups.flatMap((group) => group.items),
    [groups],
  );

  const activeItem = activeIndex >= 0 ? orderedItems[activeIndex] : undefined;

  const updateDropdownPosition = React.useCallback(() => {
    const input = inputRef.current;
    if (!input) return;

    const rect = input.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 10;
    const spaceAbove = rect.top - 10;
    const openAbove = spaceBelow < DROPDOWN_MAX_HEIGHT && spaceAbove > spaceBelow;
    const availableSpace = Math.max(openAbove ? spaceAbove : spaceBelow, 120);
    const width = Math.max(rect.width, 264);
    const clampedLeft = Math.min(rect.left, Math.max(8, window.innerWidth - width - 8));

    setDropdownStyle({
      position: 'fixed',
      left: `${clampedLeft}px`,
      width: `${width}px`,
      top: openAbove ? undefined : `${rect.bottom + 5}px`,
      bottom: openAbove ? `${window.innerHeight - rect.top + 5}px` : undefined,
      maxHeight: `${Math.min(DROPDOWN_MAX_HEIGHT, availableSpace)}px`,
      zIndex: 99999,
    });
  }, []);

  React.useEffect(() => {
    if (document.activeElement !== inputRef.current) {
      setInputValue(selectedChip?.label || value);
      setSearchQuery('');
    }
  }, [selectedChip, value]);

  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (inputRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      setOpen(false);
      setInputValue(selectedChip?.label || value);
      setSearchQuery('');
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setInputValue(selectedChip?.label || value);
        setSearchQuery('');
      }
    };

    const reposition = (event?: Event) => {
      if (event?.target instanceof Node && dropdownRef.current?.contains(event.target)) {
        return;
      }
      updateDropdownPosition();
    };

    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', reposition, { capture: true, passive: true });
    window.addEventListener('resize', reposition, { passive: true });

    return () => {
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
    };
  }, [open, selectedChip, updateDropdownPosition, value]);

  React.useEffect(() => {
    if (!open) {
      setActiveIndex(-1);
      return;
    }
    const selectedIdx = orderedItems.findIndex((item) => item.guideKey === resolvedKey);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : orderedItems.length > 0 ? 0 : -1);
  }, [open, orderedItems, resolvedKey]);

  React.useEffect(() => {
    if (!open || !activeItem) return;
    const optionEl = document.getElementById(`${listboxId}-opt-${activeItem.id}`);
    optionEl?.scrollIntoView({ block: 'nearest' });
  }, [activeItem, listboxId, open]);

  const handleSelect = (item: QuickDestinationChip) => {
    setInputValue(item.label);
    setSearchQuery('');
    setOpen(false);
    setActiveIndex(-1);
    onValueChange(item.guideKey, item);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        updateDropdownPosition();
        setOpen(true);
        return;
      }
      if (orderedItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % orderedItems.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        updateDropdownPosition();
        setOpen(true);
        return;
      }
      if (orderedItems.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? orderedItems.length - 1 : prev - 1));
      }
      return;
    }

    if (event.key === 'Enter' && open) {
      const target = activeItem ?? (orderedItems.length === 1 ? orderedItems[0] : undefined);
      if (target) {
        event.preventDefault();
        handleSelect(target);
      }
    }
  };

  return (
    <div className="tm-dest-picker-wrap">
      <input
        ref={inputRef}
        type="text"
        value={inputValue}
        onChange={(event) => {
          const next = event.target.value;
          setInputValue(next);
          setSearchQuery(next);
          setOpen(true);
          updateDropdownPosition();
        }}
        onFocus={() => {
          updateDropdownPosition();
          setOpen(true);
          setSearchQuery('');
          inputRef.current?.select();
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={
          open && activeItem ? `${listboxId}-opt-${activeItem.id}` : undefined
        }
        className="tm-dest-picker-input"
      />
      <MapPin size={15} className="tm-dest-picker-icon" aria-hidden="true" />
      <ChevronDown
        size={15}
        className={cn('tm-dest-picker-chevron', open && 'is-open')}
        aria-hidden="true"
      />

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id={listboxId}
            ref={dropdownRef}
            role="listbox"
            aria-label="Danh sách tỉnh/thành du lịch Việt Nam"
            style={dropdownStyle}
            className="tm-dest-picker-popover"
          >
            {orderedItems.length === 0 ? (
              <p className="tm-dest-picker-empty">
                Không tìm thấy điểm đến &ldquo;{searchQuery}&rdquo;
              </p>
            ) : (
              groups.map(
                (group) =>
                  group.items.length > 0 && (
                    <div key={group.label} role="group" aria-label={group.label}>
                      <div className="tm-dest-picker-group-label" aria-hidden="true">
                        {group.label} ({group.items.length})
                      </div>
                      {group.items.map((item) => {
                        const flatIndex = orderedItems.indexOf(item);
                        const isSelected = resolvedKey === item.guideKey;
                        const isActive = flatIndex === activeIndex;
                        const showProvinceSuffix =
                          item.provinceName &&
                          item.provinceName.toLowerCase() !== item.label.toLowerCase();

                        return (
                          <button
                            key={item.id}
                            id={`${listboxId}-opt-${item.id}`}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseEnter={() => setActiveIndex(flatIndex)}
                            onClick={() => handleSelect(item)}
                            className={cn(
                              'tm-dest-picker-option',
                              isSelected && 'is-selected',
                              isActive && 'is-active',
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-1.5">
                              <Check
                                size={13}
                                className={cn('shrink-0', isSelected ? 'opacity-100' : 'opacity-0')}
                                aria-hidden="true"
                              />
                              <span className="truncate">
                                {item.label}
                                {showProvinceSuffix ? ` · ${item.provinceName}` : ''}
                              </span>
                            </span>
                            <span className="tm-dest-picker-option-meta">
                              {item.placeCount} điểm
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ),
              )
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}

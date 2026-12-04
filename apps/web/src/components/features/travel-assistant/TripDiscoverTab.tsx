'use client';

import type { CSSProperties } from 'react';
import { Calendar, Check, Clock, MapPin, Plus, RotateCcw, Sparkles, Star, SunMedium } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import type { CityGuide, PlaceCategory, TravelPlace } from './types';
import { CATEGORY_ORDER, CATEGORY_THEMES } from './data/map-styles';
import { formatMoney, getPlaceDistrict, getPlaceRating } from './utils/itinerary-helpers';
import { CategoryIcon, LandmarkImage } from './TripMapPrimitives';

interface TripDiscoverTabProps {
  guide: CityGuide;
  filteredPlaces: TravelPlace[];
  selectedIds: string[];
  selectedPlaceId: string | null;
  selectedPlaceDayMeta: Map<string, { day: number; color: string; order: number }>;
  categoryFilter: PlaceCategory | 'all';
  onChangeCategoryFilter: (cat: PlaceCategory | 'all') => void;
  onSelectPlace: (place: TravelPlace) => void;
  onHoverPlace: (placeId: string | null) => void;
  onTogglePlace: (placeId: string) => void;
  onApplyStarter: () => void;
  onClearAll: () => void;
}

export function TripDiscoverTab({
  guide,
  filteredPlaces,
  selectedIds,
  selectedPlaceId,
  selectedPlaceDayMeta,
  categoryFilter,
  onChangeCategoryFilter,
  onSelectPlace,
  onHoverPlace,
  onTogglePlace,
  onApplyStarter,
  onClearAll,
}: TripDiscoverTabProps) {
  const categoryCounts = new Map<PlaceCategory, number>();
  guide.places.forEach((place) => {
    categoryCounts.set(place.category, (categoryCounts.get(place.category) ?? 0) + 1);
  });

  const activeCategories = CATEGORY_ORDER.filter((cat) => (categoryCounts.get(cat) ?? 0) > 0);

  return (
    <div className="tm-discover-tab">
      {/* Editorial Destination Header Card */}
      <div
        className="tm-city-banner"
        style={{ '--tm-city-accent': guide.accentColor || '#0284C7' } as CSSProperties}
      >
        <div className="tm-city-banner-top">
          <div className="min-w-0">
            <h2 className="tm-city-title">{guide.center}</h2>
            {guide.tagline && <p className="tm-city-tagline">{guide.tagline}</p>}
          </div>
          <div className="tm-city-counter" aria-label="Số điểm đã chọn">
            <strong>{selectedIds.length}</strong>
            <span>/{guide.places.length}</span>
          </div>
        </div>

        <div className="tm-city-season-row">
          {guide.bestSeason && (
            <span className="tm-season-chip">
              <Calendar size={12} aria-hidden="true" />
              Đẹp nhất: {guide.bestSeason}
            </span>
          )}
          {guide.avgTemp && (
            <span className="tm-season-chip tm-season-chip--temp">
              <SunMedium size={12} aria-hidden="true" />
              {guide.avgTemp}
            </span>
          )}
        </div>

        <div className="tm-city-actions">
          <button
            type="button"
            onClick={onApplyStarter}
            className="tm-chip-action tm-chip-action--accent"
          >
            <Sparkles size={13} aria-hidden="true" />
            Gợi ý 3 điểm nổi bật
          </button>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="tm-chip-action"
            >
              <RotateCcw size={13} aria-hidden="true" />
              Bỏ chọn hết
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Chips (synced with Map Legend) */}
      <div className="tm-cat-filter-row" role="group" aria-label="Lọc địa điểm theo danh mục">
        <button
          type="button"
          onClick={() => onChangeCategoryFilter('all')}
          aria-pressed={categoryFilter === 'all'}
          className={cn('tm-cat-pill', categoryFilter === 'all' && 'is-active')}
        >
          Tất cả ({guide.places.length})
        </button>
        {activeCategories.map((cat) => {
          const theme = CATEGORY_THEMES[cat];
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onChangeCategoryFilter(active ? 'all' : cat)}
              aria-pressed={active}
              className={cn('tm-cat-pill', active && 'is-active')}
              style={
                {
                  '--tm-cat-color': theme.color,
                  '--tm-cat-bg': theme.softBg,
                  '--tm-cat-border': theme.softBorder,
                  '--tm-cat-ink': theme.textColor,
                } as CSSProperties
              }
            >
              <CategoryIcon category={cat} size={12} />
              <span>{theme.shortLabel}</span>
              <span className="tm-cat-pill-count">{categoryCounts.get(cat)}</span>
            </button>
          );
        })}
      </div>

      {/* Rich Photographic Place Cards */}
      <div className="tm-discover-list">
        {filteredPlaces.map((place) => {
          const isSelected = selectedIds.includes(place.id);
          const dayMeta = selectedPlaceDayMeta.get(place.id);
          const theme = CATEGORY_THEMES[place.category];
          const isFocused = selectedPlaceId === place.id;

          return (
            <article
              key={place.id}
              onMouseEnter={() => onHoverPlace(place.id)}
              onMouseLeave={() => onHoverPlace(null)}
              className={cn(
                'tm-place-card',
                isSelected && 'is-selected',
                isFocused && 'is-focused',
              )}
              style={
                {
                  '--tm-cat-color': theme.color,
                  '--tm-day-color': dayMeta?.color ?? theme.color,
                } as CSSProperties
              }
            >
              <button
                type="button"
                onClick={() => onSelectPlace(place)}
                className="tm-place-card-main"
                aria-label={`Xem chi tiết ${place.name} trên bản đồ`}
              >
                <div className="tm-place-card-thumb">
                  <LandmarkImage
                    name={place.name}
                    wikiSlug={place.wikiSlug}
                    imageUrl={place.imageUrl}
                    category={place.category}
                  />
                  {dayMeta && (
                    <span
                      className="tm-place-card-order"
                      style={{ backgroundColor: dayMeta.color }}
                    >
                      #{dayMeta.order}
                    </span>
                  )}
                </div>

                <div className="tm-place-card-body">
                  <div className="tm-place-card-top">
                    <span
                      className="tm-place-cat-badge"
                      style={{
                        backgroundColor: theme.softBg,
                        color: theme.textColor,
                        borderColor: theme.softBorder,
                      }}
                    >
                      <CategoryIcon category={place.category} size={11} />
                      {theme.shortLabel}
                    </span>
                    <span className="tm-place-rating">
                      <Star size={11} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                      {getPlaceRating(place)}
                    </span>
                  </div>

                  <h3 className="tm-place-card-name">{place.name}</h3>
                  <p className="tm-place-card-desc">{place.description}</p>

                  <div className="tm-place-card-meta">
                    <span>
                      <Clock size={11} aria-hidden="true" />
                      {place.bestTime} · {place.durationHours}h
                    </span>
                    <span>
                      <MapPin size={11} aria-hidden="true" />
                      {getPlaceDistrict(place, guide.center)}
                    </span>
                    <span className="tm-place-card-cost">
                      {place.cost === 0 ? 'Miễn phí' : formatMoney(place.cost)}
                    </span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onTogglePlace(place.id)}
                aria-pressed={isSelected}
                aria-label={isSelected ? `Bỏ ${place.name} khỏi lịch` : `Thêm ${place.name} vào lịch`}
                className={cn('tm-place-add-btn', isSelected && 'is-selected')}
                style={dayMeta ? { '--tm-day-color': dayMeta.color } as CSSProperties : undefined}
              >
                {isSelected ? (
                  <>
                    <Check size={13} aria-hidden="true" />
                    <span>Ngày {dayMeta?.day ?? 1}</span>
                  </>
                ) : (
                  <>
                    <Plus size={13} aria-hidden="true" />
                    <span>Thêm</span>
                  </>
                )}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

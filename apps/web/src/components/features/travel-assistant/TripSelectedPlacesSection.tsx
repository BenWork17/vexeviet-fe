'use client';

import type { CSSProperties } from 'react';
import { ChevronDown, MapPin, Star, Trash2 } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import { DEFAULT_DAY_ROUTE_COLOR, type TravelPlace } from './types';
import { CATEGORY_THEMES } from './data/map-styles';
import {
  formatMoney,
  getPlaceDetails,
  getPlaceDistrict,
  getPlaceRating,
  getPlaceTags,
} from './utils/itinerary-helpers';
import { CategoryIcon, LandmarkImage } from './TripMapPrimitives';

interface TripSelectedPlacesSectionProps {
  centerName: string;
  selectedPlaces: TravelPlace[];
  selectedPlaceDayMeta: Map<string, { day: number; color: string; order: number }>;
  activeDayIndex: number;
  expandedPlaceId: string | null;
  onToggleExpand: (placeId: string) => void;
  onTogglePlace: (placeId: string) => void;
  onFocusPlace?: (place: TravelPlace) => void;
}

export function TripSelectedPlacesSection({
  centerName,
  selectedPlaces,
  selectedPlaceDayMeta,
  activeDayIndex,
  expandedPlaceId,
  onToggleExpand,
  onTogglePlace,
  onFocusPlace,
}: TripSelectedPlacesSectionProps) {
  return (
    <section className="tm-panel" aria-labelledby="travel-places-title">
      <div className="tm-panel-head">
        <div>
          <h2 id="travel-places-title" className="tm-panel-title">
            Chi tiết địa điểm đã chọn
          </h2>
          <p className="tm-panel-note">{selectedPlaces.length} điểm đang nằm trong lịch trình</p>
        </div>
      </div>

      {selectedPlaces.length === 0 ? (
        <p className="tm-empty-box">
          Chưa có địa điểm nào trong lịch trình. Chọn điểm ở tab Khám phá hoặc bấm trực tiếp lên bản đồ.
        </p>
      ) : (
        <div className="tm-selected-list">
          {selectedPlaces.map((place) => {
            const dayMeta = selectedPlaceDayMeta.get(place.id);
            const dayColor = dayMeta?.color ?? DEFAULT_DAY_ROUTE_COLOR;
            const catTheme = CATEGORY_THEMES[place.category];
            const tags = getPlaceTags(place, centerName);
            const details = getPlaceDetails(place);
            const expanded = expandedPlaceId === place.id;

            return (
              <article
                key={place.id}
                className={cn('tm-selected-card', expanded && 'is-expanded')}
                style={{ '--tm-day-color': dayColor } as CSSProperties}
              >
                <div className="tm-selected-summary">
                  <button
                    type="button"
                    onClick={() => onToggleExpand(place.id)}
                    className="tm-selected-toggle"
                    aria-expanded={expanded}
                  >
                    <span className="tm-selected-thumb">
                      <LandmarkImage
                        name={place.name}
                        wikiSlug={place.wikiSlug || place.name}
                        imageUrl={place.imageUrl}
                        category={place.category}
                      />
                    </span>

                    <span className="tm-selected-copy">
                      <span className="tm-selected-badges">
                        <span
                          className="tm-place-cat-badge"
                          style={{
                            backgroundColor: catTheme.softBg,
                            color: catTheme.textColor,
                            borderColor: catTheme.softBorder,
                          }}
                        >
                          <CategoryIcon category={place.category} size={10} />
                          {catTheme.shortLabel}
                        </span>
                        <span
                          className="tm-day-pill-mini"
                          style={{ backgroundColor: dayColor }}
                        >
                          Ngày {dayMeta?.day ?? activeDayIndex + 1} · #{dayMeta?.order ?? 1}
                        </span>
                      </span>

                      <span className="tm-selected-name">{place.name}</span>

                      <span className="tm-selected-meta">
                        <span className="inline-flex items-center gap-0.5">
                          <Star size={11} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                          {getPlaceRating(place)}
                        </span>
                        <span>{place.bestTime}</span>
                        <span>{getPlaceDistrict(place, centerName)}</span>
                        <strong>{place.cost === 0 ? 'Miễn phí' : formatMoney(place.cost)}</strong>
                      </span>
                    </span>

                    <ChevronDown
                      size={16}
                      className={cn('tm-selected-chevron', expanded && 'is-open')}
                      aria-hidden="true"
                    />
                  </button>

                  <div className="tm-selected-quick-actions">
                    {onFocusPlace && (
                      <button
                        type="button"
                        onClick={() => onFocusPlace(place)}
                        className="tm-icon-btn tm-icon-btn--xs"
                        aria-label={`Định vị ${place.name} trên bản đồ`}
                        title="Xem trên bản đồ"
                      >
                        <MapPin size={13} aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onTogglePlace(place.id)}
                      className="tm-icon-btn tm-icon-btn--xs tm-icon-btn--danger"
                      aria-label={`Bỏ chọn ${place.name}`}
                      title="Bỏ khỏi lịch"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="tm-selected-details">
                    <div className="tm-detail-metrics">
                      <div className="tm-detail-metric">
                        <span className="tm-detail-metric-label">Khung giờ</span>
                        <strong>{place.bestTime}</strong>
                      </div>
                      <div className="tm-detail-metric">
                        <span className="tm-detail-metric-label">Thời lượng</span>
                        <strong>{place.durationHours}h</strong>
                      </div>
                      <div className="tm-detail-metric">
                        <span className="tm-detail-metric-label">Chi phí</span>
                        <strong>{place.cost === 0 ? 'Miễn phí' : formatMoney(place.cost)}</strong>
                      </div>
                    </div>

                    <p className="tm-selected-desc-full">{details.desc}</p>

                    <div className="tm-tag-row">
                      {tags.map((tag) => (
                        <span key={tag} className="tm-tag">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="tm-tip-box">
                      <p>
                        <strong>Giờ mở cửa:</strong> {details.hours}
                      </p>
                      <p>
                        <strong>Kinh nghiệm:</strong> {details.tip}
                      </p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

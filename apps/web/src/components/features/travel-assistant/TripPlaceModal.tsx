'use client';

import { useState, type CSSProperties } from 'react';
import { CalendarPlus, Check, Clock, Sparkles, Star, Trash2, Wallet, X } from 'lucide-react';
import { cn } from '@vexeviet/ui';
import { DAY_ROUTE_COLORS, type TravelPlace } from './types';
import { CATEGORY_THEMES } from './data/map-styles';
import { formatMoney, getPlaceDetails, getPlaceRating } from './utils/itinerary-helpers';
import { CategoryIcon, LandmarkImage } from './TripMapPrimitives';

interface TripPlaceModalProps {
  place: TravelPlace;
  selected: boolean;
  assignedDay?: number;
  dayCount: number;
  activeDayIndex: number;
  selectedActivities: string[];
  onClose: () => void;
  onToggleActivity: (placeId: string, activity: string) => void;
  onAddPlace: (placeId: string, targetDayIndex?: number) => void;
  onRemovePlace: (placeId: string) => void;
}

export function TripPlaceModal({
  place,
  selected,
  assignedDay,
  dayCount,
  activeDayIndex,
  selectedActivities,
  onClose,
  onToggleActivity,
  onAddPlace,
  onRemovePlace,
}: TripPlaceModalProps) {
  const details = getPlaceDetails(place);
  const catTheme = CATEGORY_THEMES[place.category];
  const [targetDayIndex, setTargetDayIndex] = useState(
    assignedDay ? assignedDay - 1 : activeDayIndex,
  );
  const safeTargetDayIndex = Math.min(targetDayIndex, Math.max(0, dayCount - 1));

  return (
    <div
      data-place-modal="true"
      role="dialog"
      aria-labelledby="travel-place-dialog-title"
      className="tm-place-modal"
    >
      <div className="tm-place-modal-media">
        <LandmarkImage
          name={place.name}
          wikiSlug={place.wikiSlug}
          imageUrl={place.imageUrl}
          category={place.category}
        />
        <div className="tm-place-modal-media-scrim" aria-hidden="true" />

        <span
          className="tm-place-modal-cat-pill"
          style={{
            backgroundColor: catTheme.color,
            color: '#FFFFFF',
          }}
        >
          <CategoryIcon category={place.category} size={12} />
          {catTheme.shortLabel}
        </span>

        <span className="tm-place-modal-rating">
          <Star size={12} className="fill-amber-400 text-amber-400" aria-hidden="true" />
          {getPlaceRating(place)}
        </span>

        <button
          type="button"
          onClick={onClose}
          className="tm-place-modal-close"
          aria-label="Đóng thông tin địa điểm"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="tm-place-modal-body">
        <h2 id="travel-place-dialog-title" className="tm-place-modal-title">
          {place.name}
        </h2>

        <div className="tm-detail-metrics">
          <div className="tm-detail-metric">
            <span className="tm-detail-metric-label">
              <Clock size={12} aria-hidden="true" />
              Giờ đẹp
            </span>
            <strong>{place.bestTime}</strong>
          </div>
          <div className="tm-detail-metric">
            <span className="tm-detail-metric-label">
              <Sparkles size={12} aria-hidden="true" />
              Thời lượng
            </span>
            <strong>{place.durationHours} giờ</strong>
          </div>
          <div className="tm-detail-metric">
            <span className="tm-detail-metric-label">
              <Wallet size={12} aria-hidden="true" />
              Dự kiến
            </span>
            <strong>{place.cost === 0 ? 'Miễn phí' : formatMoney(place.cost)}</strong>
          </div>
        </div>

        <p className="tm-place-modal-desc">{details.desc}</p>

        <div className="tm-modal-inset">
          <div className="tm-activity-head">
            <h3>Nên trải nghiệm tại đây</h3>
            <span>
              {selectedActivities.length}/{details.activities.length}
            </span>
          </div>
          <div className="tm-activity-list">
            {details.activities.map((activity) => {
              const activitySelected = selectedActivities.includes(activity);
              return (
                <button
                  key={activity}
                  type="button"
                  onClick={() => onToggleActivity(place.id, activity)}
                  aria-pressed={activitySelected}
                  className={cn('tm-activity-item', activitySelected && 'is-selected')}
                >
                  <span className="tm-activity-check" aria-hidden="true">
                    <Check size={12} />
                  </span>
                  <span>{activity}</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="tm-tip-box">{details.tip}</p>

        {dayCount > 1 && (
          <div className="tm-modal-day-picker" role="group" aria-label="Chọn ngày cho địa điểm">
            <span className="tm-modal-day-picker-label">Xếp vào:</span>
            <div className="tm-modal-day-chips">
              {Array.from({ length: dayCount }).map((_, idx) => {
                const dayColor = DAY_ROUTE_COLORS[idx % DAY_ROUTE_COLORS.length]!;
                const active = safeTargetDayIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTargetDayIndex(idx)}
                    aria-pressed={active}
                    className={cn('tm-modal-day-chip', active && 'is-active')}
                    style={{ '--tm-day-color': dayColor } as CSSProperties}
                  >
                    <span className="tm-day-dot" style={{ backgroundColor: dayColor }} aria-hidden="true" />
                    Ngày {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="tm-modal-actions">
          {selected ? (
            <>
              {dayCount > 1 && assignedDay !== safeTargetDayIndex + 1 ? (
                <button
                  type="button"
                  onClick={() => onAddPlace(place.id, safeTargetDayIndex)}
                  className="tm-btn tm-btn--primary flex-1"
                >
                  <CalendarPlus size={16} aria-hidden="true" />
                  Chuyển sang Ngày {safeTargetDayIndex + 1}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="tm-btn tm-btn--teal flex-1"
                >
                  <Check size={16} aria-hidden="true" />
                  Đã trong Ngày {assignedDay ?? activeDayIndex + 1}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onRemovePlace(place.id);
                  onClose();
                }}
                className="tm-btn tm-btn--danger-ghost"
                aria-label={`Bỏ ${place.name} khỏi lịch trình`}
                title="Gỡ khỏi lịch trình"
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onAddPlace(place.id, safeTargetDayIndex)}
              className="tm-btn tm-btn--primary w-full"
            >
              <CalendarPlus size={16} aria-hidden="true" />
              Thêm vào Ngày {safeTargetDayIndex + 1}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

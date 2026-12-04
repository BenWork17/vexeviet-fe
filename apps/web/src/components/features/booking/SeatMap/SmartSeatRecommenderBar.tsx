'use client';

import React from 'react';
import { Sparkles, Star, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  SEAT_PREFERENCE_OPTIONS,
  type SeatPreferenceId,
  type SeatRecommendationResult,
} from './seatRecommender';

interface SmartSeatRecommenderBarProps {
  activePreference: SeatPreferenceId | null;
  onSelectPreference: (preference: SeatPreferenceId | null) => void;
  recommendation: SeatRecommendationResult | null;
  selectedSeats: string[];
  onToggleSeat: (seatId: string) => void;
  onQuickApply: () => void;
  className?: string;
}

export function SmartSeatRecommenderBar({
  activePreference,
  onSelectPreference,
  recommendation,
  selectedSeats,
  onToggleSeat,
  onQuickApply,
  className,
}: SmartSeatRecommenderBarProps) {
  const recommendedCount = recommendation?.recommendedSeats.length ?? 0;
  const allRecommendedAlreadySelected =
    recommendedCount > 0 &&
    Boolean(
      recommendation?.recommendedSeats
        .slice(0, recommendation.preference === 'couple-family' ? 2 : 1)
        .every((item) => selectedSeats.includes(item.seat.id))
    );

  return (
    <section
      className={cn('sm3d-rec-panel', className)}
      aria-label="Gợi ý ghế thông minh"
      data-testid="smart-seat-recommender"
    >
      <div className="sm3d-rec-head">
        <div className="sm3d-rec-title-wrap">
          <span className="sm3d-rec-icon" aria-hidden="true">
            <Sparkles size={14} />
          </span>
          <div>
            <p className="sm3d-rec-title">Ghế chuẩn gu – Không lo say xe</p>
            <p className="sm3d-rec-subtitle">
              Chọn nhanh nhu cầu để làm nổi bật Top 2–3 chỗ tối ưu trên cả sơ đồ 2D &amp; 3D
            </p>
          </div>
        </div>

        {activePreference ? (
          <button
            type="button"
            onClick={() => onSelectPreference(null)}
            className="sm3d-rec-clear"
            aria-label="Tắt gợi ý ghế"
          >
            <X size={13} aria-hidden="true" />
            <span>Tắt gợi ý</span>
          </button>
        ) : null}
      </div>

      <div className="sm3d-rec-chips" role="group" aria-label="Tiêu chí gợi ý chỗ ngồi">
        {SEAT_PREFERENCE_OPTIONS.map((option) => {
          const isActive = activePreference === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isActive}
              title={option.shortDescription}
              onClick={() => onSelectPreference(isActive ? null : option.id)}
              className={cn('sm3d-rec-chip', isActive && 'is-active')}
              data-preference={option.id}
            >
              <Star size={13} aria-hidden="true" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      {recommendation ? (
        <div className="sm3d-rec-card" role="status" aria-live="polite">
          <div className="sm3d-rec-card-body">
            <p className="sm3d-rec-summary">
              <Star size={14} className="sm3d-rec-star" aria-hidden="true" />
              <span>{recommendation.summaryText}</span>
            </p>

            {recommendedCount > 0 ? (
              <div className="sm3d-rec-picks">
                {recommendation.recommendedSeats.map((item) => {
                  const isSelected = selectedSeats.includes(item.seat.id);
                  return (
                    <button
                      key={item.seat.id}
                      type="button"
                      onClick={() => onToggleSeat(item.seat.id)}
                      aria-pressed={isSelected}
                      className={cn('sm3d-rec-pick-pill', isSelected && 'is-selected')}
                    >
                      {isSelected ? (
                        <Check size={12} aria-hidden="true" />
                      ) : (
                        <Star size={11} aria-hidden="true" />
                      )}
                      <span>{item.seat.seatLabel}</span>
                      <span className="sm3d-rec-pick-price">
                        {Math.round(item.seat.finalPrice / 1000)}k
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {recommendedCount > 0 ? (
            <button
              type="button"
              onClick={onQuickApply}
              className="sm3d-rec-apply-btn"
              data-testid="smart-seat-quick-apply"
            >
              {allRecommendedAlreadySelected ? 'Đã chọn gợi ý ✓' : 'Chọn nhanh ghế gợi ý'}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

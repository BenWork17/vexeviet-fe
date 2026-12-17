'use client';

import { Sparkles } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui';

export const MAX_REPLY_LENGTH = 1000;

export type QuickReplyTemplate = {
  id: string;
  label: string;
  minRating: number;
  maxRating: number;
  body: string;
};

export const QUICK_REPLY_TEMPLATES: QuickReplyTemplate[] = [
  {
    id: 'thank-5',
    label: '5★ Cảm ơn',
    minRating: 5,
    maxRating: 5,
    body: 'Cảm ơn quý khách đã tin tưởng lựa chọn và dành đánh giá 5 sao cho nhà xe! Sự hài lòng của quý khách là động lực để đội ngũ tiếp tục giữ vững chất lượng phục vụ trên mọi hành trình.',
  },
  {
    id: 'feedback-34',
    label: '3–4★ Tiếp thu góp ý',
    minRating: 3,
    maxRating: 4,
    body: 'Cảm ơn quý khách đã đồng hành và chia sẻ góp ý quý báu. Nhà xe đã ghi nhận phản hồi để cải thiện chất lượng xe và dịch vụ tốt hơn trong các chuyến đi sắp tới.',
  },
  {
    id: 'apology-12',
    label: '1–2★ Xin lỗi & hỗ trợ',
    minRating: 1,
    maxRating: 2,
    body: 'Nhà xe thành thật xin lỗi về trải nghiệm chưa trọn vẹn của quý khách trong chuyến đi vừa qua. Bộ phận CSKH đã ghi nhận thông tin để kiểm tra và hỗ trợ thỏa đáng qua tổng đài 1900 6868.',
  },
  {
    id: 'service-promise',
    label: 'Cam kết đúng giờ',
    minRating: 1,
    maxRating: 5,
    body: 'Cảm ơn quý khách đã đồng hành cùng nhà xe! Chúng tôi luôn cam kết khởi hành đúng giờ, khoang xe sạch sẽ và phục vụ tận tâm. Rất mong tiếp tục đón tiếp quý khách ở hành trình tiếp theo.',
  },
];

export function ReviewReplyEditor({
  reviewId,
  rating,
  hasReply,
  value,
  error,
  submitting,
  onChange,
  onCancel,
  onSubmit,
}: {
  reviewId: string;
  rating: number;
  hasReply: boolean;
  value: string;
  error: string | null;
  submitting: boolean;
  onChange: (next: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="mt-3 rounded-card border border-border bg-raised p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`reply-${reviewId}`} className="text-small font-semibold text-ink">
          {hasReply ? 'Chỉnh sửa phản hồi nhà xe' : 'Viết phản hồi tới hành khách'}
        </label>
        <span className="text-small tabular text-muted">
          {value.length}/{MAX_REPLY_LENGTH}
        </span>
      </div>

      {/* Quick Reply Templates */}
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
          <Sparkles className="h-3 w-3 text-accent" aria-hidden="true" />
          Mẫu nhanh:
        </span>
        {QUICK_REPLY_TEMPLATES.map((tpl) => {
          const recommended = rating >= tpl.minRating && rating <= tpl.maxRating && tpl.id !== 'service-promise';
          return (
            <button
              key={tpl.id}
              type="button"
              disabled={submitting}
              onClick={() => onChange(tpl.body)}
              className={clsx(
                'rounded-control border px-2 py-0.5 text-[11px] font-semibold transition-colors duration-[120ms]',
                recommended
                  ? 'border-[#fdba74] bg-[#fff7ed] text-[#ea580c] hover:bg-[#ffedd5]'
                  : 'border-[#e2e8f0] bg-white text-[#64748b] hover:border-[#cbd5e1] hover:text-[#1e293b]'
              )}
            >
              {tpl.label}
            </button>
          );
        })}
      </div>

      <textarea
        id={`reply-${reviewId}`}
        rows={3}
        maxLength={MAX_REPLY_LENGTH}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && !submitting) onCancel();
        }}
        disabled={submitting}
        placeholder="Cảm ơn quý khách đã đồng hành cùng nhà xe..."
        className="w-full resize-none rounded-control border border-control bg-sheet px-3 py-2 text-[13px] text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60"
      />
      {error ? (
        <p role="alert" className="mt-1.5 text-small font-semibold text-negative">
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex items-center justify-end gap-2">
        <Button tone="secondary" size="sm" onClick={onCancel} disabled={submitting}>
          Hủy
        </Button>
        <Button tone="primary" size="sm" isLoading={submitting} onClick={onSubmit}>
          Lưu phản hồi
        </Button>
      </div>
    </div>
  );
}

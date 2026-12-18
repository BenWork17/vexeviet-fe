'use client';

import { AlertCircle, Bot, RotateCcw, Sparkles } from 'lucide-react';
import {
  RagCitationsDisclosure,
  RagModeBadge,
  RecommendedBusRoutesList,
} from '@/components/features/travel-assistant/TripRagEvidence';
import { formatMessageTime, type ChatMessage } from './chatbot-helpers';

interface WelcomeMessageCardProps {
  destination: string;
  origin?: string;
}

export function WelcomeMessageCard({ destination, origin }: WelcomeMessageCardProps) {
  return (
    <div className="vxc-msg-row vxc-msg-row--assistant">
      <span className="vxc-msg-avatar" aria-hidden="true">
        <Bot className="h-4 w-4" />
      </span>
      <div className="vxc-bubble vxc-bubble--assistant">
        <p className="text-[13px] font-bold text-foreground">
          Xin chào! Mình là Trợ lý Du lịch AI VeXeViet.
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Đang hỗ trợ điểm đến <strong className="text-foreground">{destination}</strong>
          {origin ? (
            <>
              {' '}
              (từ <strong className="text-foreground">{origin}</strong>)
            </>
          ) : null}
          . Bạn có thể hỏi mình về:
        </p>
        <ul className="vxc-welcome-list">
          <li>
            <span className="vxc-welcome-dot" aria-hidden="true" />
            <span>Lịch trình tham quan tối ưu theo ngày &amp; khung giờ</span>
          </li>
          <li>
            <span className="vxc-welcome-dot" aria-hidden="true" />
            <span>Đặc sản bản địa, khu ăn uống &amp; điểm check-in nổi bật</span>
          </li>
          <li>
            <span className="vxc-welcome-dot" aria-hidden="true" />
            <span>Mẹo di chuyển nội đô &amp; giờ đẹp tránh đông</span>
          </li>
          <li>
            <span className="vxc-welcome-dot" aria-hidden="true" />
            <span>Gợi ý nhà xe uy tín, giá vé thật &amp; nguồn trích dẫn RAG</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

interface ChatMessageBubbleProps {
  message: ChatMessage;
  loading: boolean;
  onSelectFollowUp: (prompt: string) => void;
  onRetry: (question: string) => void;
}

export function ChatMessageBubble({
  message,
  loading,
  onSelectFollowUp,
  onRetry,
}: ChatMessageBubbleProps) {
  const timeLabel = formatMessageTime(message.createdAt);

  if (message.role === 'user') {
    return (
      <div className="vxc-msg-row vxc-msg-row--user">
        <div className="vxc-bubble vxc-bubble--user">
          <p className="whitespace-pre-line break-words">{message.text}</p>
          {(message.destination || timeLabel) && (
            <div className="vxc-bubble-meta">
              {message.destination && (
                <span>
                  {message.origin ? `${message.origin} → ` : ''}
                  {message.destination}
                </span>
              )}
              {timeLabel && <span>{timeLabel}</span>}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="vxc-msg-row vxc-msg-row--assistant">
      <span className="vxc-msg-avatar" aria-hidden="true">
        <Bot className="h-4 w-4" />
      </span>

      <div className="vxc-bubble vxc-bubble--assistant">
        {message.error ? (
          <div className="vxc-error-card" role="alert">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold leading-snug">{message.error.message}</p>
                {message.error.requestId && (
                  <p className="vxc-error-reqid">Mã tham chiếu: {message.error.requestId}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => onRetry(message.error!.retryQuestion)}
              className="vxc-retry-btn"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Thử lại
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {(message.meta?.source === 'ai' || message.meta?.rag) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {message.meta?.source === 'ai' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-bold text-success-ink">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Gemini RAG
                  </span>
                )}
                <RagModeBadge rag={message.meta?.rag} />
              </div>
            )}

            <p className="whitespace-pre-line break-words text-[13px] leading-relaxed text-foreground">
              {message.answer?.answer ?? message.text}
            </p>

            {message.answer && message.answer.keyTakeaways.length > 0 && (
              <ul className="space-y-1 rounded-lg bg-accent/60 p-2.5 text-xs text-foreground">
                {message.answer.keyTakeaways.map((tip) => (
                  <li key={tip} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            )}

            {message.answer && message.answer.recommendedBusRoutes.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-muted-foreground">
                  Chuyến xe VeXeViet phù hợp
                </p>
                <RecommendedBusRoutesList routes={message.answer.recommendedBusRoutes} />
              </div>
            )}

            {message.answer && message.answer.citations.length > 0 && (
              <RagCitationsDisclosure citations={message.answer.citations} />
            )}

            {message.answer && message.answer.suggestedFollowUps.length > 0 && (
              <div className="space-y-1.5 pt-0.5">
                <p className="text-[11px] font-semibold text-muted-foreground">Gợi ý hỏi tiếp:</p>
                <div className="flex flex-wrap gap-1.5">
                  {message.answer.suggestedFollowUps.map((followUp) => (
                    <button
                      key={followUp}
                      type="button"
                      disabled={loading}
                      onClick={() => onSelectFollowUp(followUp)}
                      className="vxc-prompt-chip"
                    >
                      {followUp}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {timeLabel && (
              <div className="vxc-bubble-meta text-muted-foreground">
                <span>{timeLabel}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ChatTypingBubble({ destination }: { destination: string }) {
  return (
    <div className="vxc-msg-row vxc-msg-row--assistant" role="status" aria-live="polite">
      <span className="vxc-msg-avatar" aria-hidden="true">
        <Bot className="h-4 w-4" />
      </span>
      <div className="vxc-bubble vxc-bubble--assistant">
        <div className="flex items-center gap-2.5">
          <span className="vxc-typing-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="text-xs font-medium text-muted-foreground">
            Đang tra cứu dữ liệu {destination} &amp; chuyến xe thật…
          </span>
        </div>
      </div>
    </div>
  );
}

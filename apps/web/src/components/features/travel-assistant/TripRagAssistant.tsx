'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bot,
  ExternalLink,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { askTravelRag } from '@/lib/api/travel';
import { openAiChatbot } from '@/components/features/ai-chatbot/chatbot-events';
import {
  buildContextualQuickPrompts,
  createMessageId,
  extractChatbotError,
  formatMessageTime,
  MAX_QUESTION_LENGTH,
  MIN_QUESTION_LENGTH,
  type ChatMessage,
} from '@/components/features/ai-chatbot/chatbot-helpers';
import {
  RagCitationsDisclosure,
  RagModeBadge,
  RecommendedBusRoutesList,
} from './TripRagEvidence';

interface TripRagAssistantProps {
  origin?: string;
  destination: string;
  departureDate?: string | null;
}

export function TripRagAssistant({
  origin,
  destination,
  departureDate,
}: TripRagAssistantProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const requestSeqRef = useRef(0);
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    requestSeqRef.current += 1;
    setQuestion('');
    setLoading(false);
    setMessages([]);
  }, [destination]);

  useEffect(() => {
    if (messages.length === 0 && !loading) return;
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  const quickPrompts = useMemo(
    () =>
      buildContextualQuickPrompts({
        destination: destination || 'điểm đến này',
        origin: origin ?? '',
      }),
    [destination, origin],
  );

  const submitQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (trimmed.length < MIN_QUESTION_LENGTH || loading) return;

    const seq = ++requestSeqRef.current;
    const userMessage: ChatMessage = {
      id: createMessageId('user'),
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
      destination,
      origin: origin?.trim() || undefined,
    };

    setQuestion('');
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const response = await askTravelRag({
        question: trimmed,
        destination,
        origin: origin?.trim() || null,
        departureDate: departureDate || null,
      });

      if (requestSeqRef.current !== seq) return;

      const assistantMessage: ChatMessage = {
        id: createMessageId('assistant'),
        role: 'assistant',
        text: response.result.answer,
        createdAt: new Date().toISOString(),
        destination,
        origin: origin?.trim() || undefined,
        answer: response.result,
        meta: response.meta,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: unknown) {
      if (requestSeqRef.current !== seq) return;

      const parsedError = extractChatbotError(err);
      const errorMessage: ChatMessage = {
        id: createMessageId('assistant'),
        role: 'assistant',
        text: parsedError.message,
        createdAt: new Date().toISOString(),
        destination,
        origin: origin?.trim() || undefined,
        error: {
          message: parsedError.message,
          requestId: parsedError.requestId,
          code: parsedError.code,
          retryQuestion: trimmed,
        },
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      if (requestSeqRef.current === seq) {
        setLoading(false);
      }
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitQuestion(question);
  };

  const handleClear = () => {
    requestSeqRef.current += 1;
    setLoading(false);
    setMessages([]);
  };

  const handleOpenFloatingChat = () => {
    openAiChatbot({
      origin: origin?.trim() || undefined,
      destination,
      departureDate: departureDate ?? null,
    });
  };

  return (
    <section className="tm-panel" aria-labelledby="travel-rag-title">
      <div className="tm-panel-head mb-2.5 flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h2 id="travel-rag-title" className="tm-panel-title flex items-center gap-1.5">
            <MessageSquareText className="h-4 w-4 text-teal-600" aria-hidden="true" />
            Hỏi đáp du lịch (AI RAG)
          </h2>
          <p className="tm-panel-note">
            Tra cứu kho tri thức {destination}
            {origin ? ` & chuyến xe từ ${origin}` : ''} kèm nguồn trích dẫn.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              title="Xoá hội thoại hiện tại"
              aria-label="Xoá hội thoại hiện tại"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenFloatingChat}
            className="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
            Mở khung Chat nổi
          </button>
        </div>
      </div>

      {/* Multi-turn Chat History */}
      {messages.length > 0 && (
        <div
          className="mb-3 max-h-[380px] space-y-2.5 overflow-y-auto overscroll-contain rounded-xl border border-border bg-muted/40 p-2.5"
          aria-live="polite"
        >
          {messages.map((message) => {
            const timeLabel = formatMessageTime(message.createdAt);

            if (message.role === 'user') {
              return (
                <div key={message.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-gradient-to-br from-[#f97316] to-[#ea580c] px-3 py-2 text-xs font-semibold text-white shadow-sm">
                    <p className="whitespace-pre-line break-words">{message.text}</p>
                    {timeLabel && (
                      <p className="mt-0.5 text-right text-[10px] opacity-80">{timeLabel}</p>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div key={message.id} className="flex items-start gap-2">
                <span
                  className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f97316] to-[#ea580c] text-white"
                  aria-hidden="true"
                >
                  <Bot className="h-3.5 w-3.5" />
                </span>

                <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-border bg-card p-2.5 shadow-sm">
                  {message.error ? (
                    <div
                      role="alert"
                      className="rounded-lg border border-error/35 bg-error-soft p-2.5 text-xs text-error-ink"
                    >
                      <div className="flex items-start gap-1.5">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold leading-snug">{message.error.message}</p>
                          {message.error.requestId && (
                            <p className="mt-1 inline-block rounded bg-error/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                              Mã tham chiếu: {message.error.requestId}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void submitQuestion(message.error!.retryQuestion)}
                        className="mt-2 inline-flex items-center gap-1 rounded-md border border-error/40 bg-card px-2.5 py-1 text-[11px] font-bold text-error-ink transition-colors hover:bg-error/10 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Thử lại
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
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

                      <p className="whitespace-pre-line break-words text-xs leading-relaxed text-foreground">
                        {message.answer?.answer ?? message.text}
                      </p>

                      {message.answer && message.answer.keyTakeaways.length > 0 && (
                        <ul className="space-y-1 rounded-lg bg-accent/50 p-2 text-xs text-foreground">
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
                          <RecommendedBusRoutesList
                            routes={message.answer.recommendedBusRoutes}
                          />
                        </div>
                      )}

                      {message.answer && message.answer.citations.length > 0 && (
                        <RagCitationsDisclosure citations={message.answer.citations} />
                      )}

                      {message.answer && message.answer.suggestedFollowUps.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-[11px] font-semibold text-muted-foreground">
                            Gợi ý hỏi tiếp:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {message.answer.suggestedFollowUps.map((followUp) => (
                              <button
                                key={followUp}
                                type="button"
                                disabled={loading}
                                onClick={() => void submitQuestion(followUp)}
                                className="tm-preset-chip text-left"
                              >
                                {followUp}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {timeLabel && (
                        <p className="text-right text-[10px] text-muted-foreground">{timeLabel}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground" role="status">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
              <span>Đang tra cứu dữ liệu {destination}…</span>
            </div>
          )}

          <div ref={threadEndRef} />
        </div>
      )}

      {/* Contextual Quick Prompts */}
      <div className="mb-2.5 flex flex-wrap gap-1.5">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => void submitQuestion(prompt)}
            className="tm-preset-chip text-left"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <label htmlFor="travel-rag-input" className="sr-only">
          Câu hỏi du lịch cho trợ lý RAG
        </label>
        <input
          id="travel-rag-input"
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={`Hỏi về ăn uống, giờ mở cửa, xe đi ${destination}…`}
          maxLength={MAX_QUESTION_LENGTH}
          className="tm-input flex-1"
        />
        <button
          type="submit"
          disabled={loading || question.trim().length < MIN_QUESTION_LENGTH}
          aria-label="Gửi câu hỏi RAG"
          className="tm-btn tm-btn--primary tm-btn--icon-sq shrink-0"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </form>
    </section>
  );
}

'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Loader2, MessageSquareText, Send, Sparkles } from 'lucide-react';
import type { TravelAnalysisMeta, TravelAskResult } from '@vexeviet/types';
import { askTravelRag } from '@/lib/api/travel';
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
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<TravelAskResult | null>(null);
  const [meta, setMeta] = useState<TravelAnalysisMeta | null>(null);

  useEffect(() => {
    setQuestion('');
    setError(null);
    setAnswer(null);
    setMeta(null);
  }, [destination]);

  const quickPrompts = useMemo(() => {
    const city = destination || 'điểm đến này';
    const items = [
      `Đặc sản nên thử khi đến ${city}?`,
      `Khung giờ đi tham quan ở ${city} để tránh đông?`,
    ];
    if (origin && origin.trim() && origin.trim().toLowerCase() !== city.toLowerCase()) {
      items.push(`Xe từ ${origin} đi ${city} hãng nào uy tín?`);
    } else {
      items.push(`Mẹo di chuyển nội đô và tiết kiệm chi phí ở ${city}?`);
    }
    return items;
  }, [destination, origin]);

  const submitQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (trimmed.length < 4 || loading) return;

    setQuestion(trimmed);
    setLoading(true);
    setError(null);

    try {
      const response = await askTravelRag({
        question: trimmed,
        destination,
        origin: origin?.trim() || null,
        departureDate: departureDate || null,
      });
      setAnswer(response.result);
      setMeta(response.meta);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi câu hỏi tới trợ lý RAG lúc này. Vui lòng thử lại.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitQuestion(question);
  };

  return (
    <section
      className="travel-panel bg-card! border! border-border! rounded-xl! p-3.5! shadow-xs"
      aria-labelledby="travel-rag-title"
    >
      <div className="travel-panel-head mb-2.5!">
        <div>
          <h2 id="travel-rag-title" className="travel-panel-title flex items-center gap-1.5">
            <MessageSquareText className="h-4 w-4 text-primary" aria-hidden="true" />
            Hỏi đáp du lịch (AI RAG)
          </h2>
          <p className="travel-panel-note">
            Tra cứu kho tri thức {destination}
            {origin ? ` & chuyến xe từ ${origin}` : ''} kèm nguồn trích dẫn.
          </p>
        </div>
      </div>

      <div className="mb-2.5 flex flex-wrap gap-1.5">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => void submitQuestion(prompt)}
            className="rounded-full border border-input bg-background px-2.5 py-1 text-left text-[11px] font-medium text-foreground transition-colors hover:border-primary/60 hover:bg-accent/60 disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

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
          maxLength={350}
          className="travel-input flex-1 rounded-lg! border! border-input! bg-field! text-xs! focus:border-primary!"
        />
        <button
          type="submit"
          disabled={loading || question.trim().length < 4}
          aria-label="Gửi câu hỏi RAG"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </form>

      {error && (
        <p className="travel-error mt-2" role="alert">
          {error}
        </p>
      )}

      {answer && (
        <div className="mt-3 space-y-2.5 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {meta?.source === 'ai' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-bold text-success-ink">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Gemini RAG
              </span>
            )}
            <RagModeBadge rag={meta?.rag} />
          </div>

          <p className="whitespace-pre-line text-xs leading-relaxed text-foreground">
            {answer.answer}
          </p>

          {answer.keyTakeaways.length > 0 && (
            <ul className="space-y-1 rounded-lg bg-accent/40 p-2.5 text-xs text-foreground">
              {answer.keyTakeaways.map((tip) => (
                <li key={tip} className="flex items-start gap-1.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          )}

          {answer.recommendedBusRoutes.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Chuyến xe VeXeViet phù hợp
              </p>
              <RecommendedBusRoutesList routes={answer.recommendedBusRoutes} />
            </div>
          )}

          <RagCitationsDisclosure citations={answer.citations} />

          {answer.suggestedFollowUps.length > 0 && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-muted-foreground">Gợi ý hỏi tiếp:</p>
              <div className="flex flex-wrap gap-1.5">
                {answer.suggestedFollowUps.map((followUp) => (
                  <button
                    key={followUp}
                    type="button"
                    disabled={loading}
                    onClick={() => void submitQuestion(followUp)}
                    className="rounded-md border border-border bg-background px-2 py-1 text-left text-[11px] text-foreground transition-colors hover:border-primary/50 hover:bg-accent/50 disabled:opacity-50"
                  >
                    {followUp}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

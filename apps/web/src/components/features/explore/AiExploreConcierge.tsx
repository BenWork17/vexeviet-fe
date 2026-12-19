'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquareText,
  Orbit,
  RotateCcw,
  Send,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  AI_QUICK_PROMPTS,
  EXPLORE_VIBES,
  formatVndCurrency,
  matchDestinationsByAiPromptOrVibe,
  type AiMatchResult,
  type AiQuickPromptPreset,
  type BudgetLevel,
  type ExploreDestination,
  type ExploreRegion,
  type ExploreVibeId,
  type ScoredExploreDestination,
} from '@/lib/data/explore-destinations';
import { openAiChatbot } from '@/components/features/ai-chatbot/chatbot-events';
import { AiNextGenLab } from './AiNextGenLab';
import { getShortDestinationName } from './EditorialArticleCard';

export interface AiExploreConciergeProps {
  promptQuery?: string;
  onPromptQueryChange?: (query: string) => void;
  selectedVibes?: ExploreVibeId[];
  onToggleVibe?: (vibeId: ExploreVibeId) => void;
  onSetVibes?: (vibes: ExploreVibeId[]) => void;
  selectedRegion?: 'Tất cả' | ExploreRegion;
  onRegionChange?: (region: 'Tất cả' | ExploreRegion) => void;
  selectedBudget?: 'Tất cả' | BudgetLevel;
  onBudgetChange?: (budget: 'Tất cả' | BudgetLevel) => void;
  aiMatchResult?: AiMatchResult;
  onAiMatchChange?: (result: AiMatchResult, isActive: boolean) => void;
  selectedDestinationIds?: string[];
  onToggleSelectDestination?: (destinationId: string) => void;
  onSelectMultipleDestinations?: (destinationIds: string[]) => void;
  onReadArticle?: (destination: ExploreDestination) => void;
  onOpen3DCamera?: (destination: ExploreDestination) => void;
  onOpenTripDrawer?: () => void;
  onResetAi?: () => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const VIBE_DISPLAY_ORDER: ExploreVibeId[] = [
  'beach',
  'healing',
  'food',
  'culture',
  'nature',
  'photography',
  'adventure',
  'family',
  'budget',
  'nightlife',
];

export function AiExploreConcierge({
  promptQuery: controlledQuery,
  onPromptQueryChange,
  selectedVibes: controlledVibes,
  onToggleVibe,
  onSetVibes,
  selectedRegion = 'Tất cả',
  onRegionChange,
  selectedBudget: controlledBudget,
  onBudgetChange,
  aiMatchResult: externalMatchResult,
  onAiMatchChange,
  selectedDestinationIds = [],
  onToggleSelectDestination,
  onSelectMultipleDestinations,
  onReadArticle,
  onOpen3DCamera,
  onResetAi,
  isOpen: controlledOpen,
  onOpenChange,
}: AiExploreConciergeProps) {
  const [internalQuery, setInternalQuery] = useState('');
  const [internalVibes, setInternalVibes] = useState<ExploreVibeId[]>([]);
  const [internalBudget, setInternalBudget] = useState<'Tất cả' | BudgetLevel>('Tất cả');
  const [internalOpen, setInternalOpen] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [showAdvancedTools, setShowAdvancedTools] = useState(false);
  const [promptHint, setPromptHint] = useState<string | null>(null);

  const promptInputRef = useRef<HTMLInputElement>(null);

  const query = controlledQuery !== undefined ? controlledQuery : internalQuery;
  const selectedVibes = controlledVibes !== undefined ? controlledVibes : internalVibes;
  const budget = controlledBudget !== undefined ? controlledBudget : internalBudget;
  const isDrawerOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const setDrawerOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!query.trim() && selectedVibes.length === 0 && budget === 'Tất cả') {
      setActivePresetId(null);
    }
  }, [query, selectedVibes.length, budget]);

  const orderedVibes = useMemo(() => {
    const map = new Map(EXPLORE_VIBES.map((v) => [v.id, v]));
    return VIBE_DISPLAY_ORDER.map((id) => map.get(id)).filter(
      (v): v is (typeof EXPLORE_VIBES)[number] => Boolean(v),
    );
  }, []);

  const isAiActive =
    query.trim().length > 0 ||
    selectedVibes.length > 0 ||
    budget !== 'Tất cả' ||
    Boolean(activePresetId);

  const computedMatchResult = useMemo(() => {
    if (externalMatchResult) return externalMatchResult;
    return matchDestinationsByAiPromptOrVibe(
      query,
      selectedVibes,
      selectedRegion === 'Tất cả' ? undefined : selectedRegion,
      budget === 'Tất cả' ? undefined : budget,
    );
  }, [externalMatchResult, query, selectedVibes, selectedRegion, budget]);

  const topMatches: ScoredExploreDestination[] = computedMatchResult.matches.slice(0, 3);

  const handleQueryChange = (nextQuery: string) => {
    setInternalQuery(nextQuery);
    onPromptQueryChange?.(nextQuery);
    setPromptHint(null);
    if (!nextQuery.trim()) setActivePresetId(null);
  };

  const handleToggleVibe = (vibeId: ExploreVibeId) => {
    setActivePresetId(null);
    setPromptHint(null);
    if (onToggleVibe) {
      onToggleVibe(vibeId);
      return;
    }
    const next = selectedVibes.includes(vibeId)
      ? selectedVibes.filter((id) => id !== vibeId)
      : [...selectedVibes, vibeId];
    setInternalVibes(next);
    onSetVibes?.(next);
  };

  const handleApplyPreset = (preset: AiQuickPromptPreset) => {
    setPromptHint(null);
    setActivePresetId(preset.id);
    setInternalQuery(preset.prompt);
    onPromptQueryChange?.(preset.prompt);
    setInternalVibes(preset.vibes);
    onSetVibes?.(preset.vibes);

    if (preset.region) {
      onRegionChange?.(preset.region);
    } else if (selectedRegion !== 'Tất cả') {
      onRegionChange?.('Tất cả');
    }

    const nextBudget: 'Tất cả' | BudgetLevel = preset.budgetLevel ?? 'Tất cả';
    setInternalBudget(nextBudget);
    onBudgetChange?.(nextBudget);

    const nextResult = matchDestinationsByAiPromptOrVibe(
      preset.prompt,
      preset.vibes,
      preset.region,
      preset.budgetLevel,
    );
    onAiMatchChange?.(nextResult, true);
  };

  const handleBudgetSelect = (nextBudget: 'Tất cả' | BudgetLevel) => {
    setPromptHint(null);
    setInternalBudget(nextBudget);
    onBudgetChange?.(nextBudget);
  };

  const handleSubmitPrompt = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim() && selectedVibes.length === 0 && budget === 'Tất cả') {
      setPromptHint('Nhập mô tả chuyến đi hoặc chọn một phong cách bên trên.');
      promptInputRef.current?.focus();
      return;
    }
    setPromptHint(null);
    onAiMatchChange?.(computedMatchResult, true);
  };

  const handleResetAll = () => {
    setActivePresetId(null);
    setPromptHint(null);
    setInternalQuery('');
    setInternalVibes([]);
    setInternalBudget('Tất cả');
    onPromptQueryChange?.('');
    onSetVibes?.([]);
    onBudgetChange?.('Tất cả');
    onResetAi?.();
    onAiMatchChange?.(matchDestinationsByAiPromptOrVibe('', []), false);
  };

  const handleClipTopThree = () => {
    const topIds = topMatches.map((d) => d.id);
    if (onSelectMultipleDestinations) {
      onSelectMultipleDestinations(topIds);
    } else if (onToggleSelectDestination) {
      topIds.forEach((id) => {
        if (!selectedDestinationIds.includes(id)) {
          onToggleSelectDestination(id);
        }
      });
    }
  };

  const handleOpenGlobalChatbot = () => {
    const topDest = topMatches[0];
    const promptText =
      query.trim() ||
      (selectedVibes.length > 0
        ? `Gợi ý lịch trình du lịch Việt Nam theo phong cách ${selectedVibes
            .map((id) => EXPLORE_VIBES.find((v) => v.id === id)?.shortLabel)
            .filter(Boolean)
            .join(', ')}`
        : 'Gợi ý cho tôi điểm đến và chuyến xe phù hợp cuối tuần này');

    openAiChatbot({
      destination: topDest?.province,
      origin: topDest?.suggestedOrigin,
      prompt: promptText,
    });
  };

  return (
    <section
      id="ai-explore-concierge"
      aria-label="Khám phá theo phong cách và gợi ý AI"
      className="w-full bg-background py-3"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Compact Inline Vibe Pill Strip (Default Calm View) */}
        <div className="explore-no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setDrawerOpen(!isDrawerOpen)}
            aria-expanded={isDrawerOpen}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-all ${
              isDrawerOpen || isAiActive
                ? 'bg-primary text-primary-foreground shadow-2xs hover:bg-primary-deep'
                : 'border border-primary/35 bg-accent text-accent-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Gợi ý nhanh bằng AI</span>
            {isDrawerOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <span className="h-5 w-px shrink-0 bg-border/80" aria-hidden="true" />

          {orderedVibes.map((vibe) => {
            const isSelected = selectedVibes.includes(vibe.id);
            return (
              <button
                key={vibe.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleToggleVibe(vibe.id)}
                className={`inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-foreground text-background shadow-2xs'
                    : 'border border-border/80 bg-card text-foreground/80 hover:border-primary/40 hover:bg-accent/50 hover:text-foreground'
                }`}
              >
                {vibe.shortLabel}
              </button>
            );
          })}

          {isAiActive && (
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold text-primary transition-colors hover:bg-accent"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Xóa lọc</span>
            </button>
          )}
        </div>

        {/* Expandable On-Demand AI Drawer */}
        {isDrawerOpen && (
          <div className="hn-fade-in mt-3 rounded-2xl border border-border bg-card p-4 shadow-hn sm:p-5">
            {/* Drawer Top Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-primary">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 id="ai-concierge-heading" className="text-base font-bold text-foreground sm:text-lg">
                  Tìm điểm đến theo gu bằng AI
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenGlobalChatbot}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-primary/35 bg-accent px-3 text-xs font-bold text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hỏi Trợ lý VeXeViet</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Thu gọn gợi ý AI"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Prompt Input + Budget Row */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <form onSubmit={handleSubmitPrompt} className="relative flex-1">
                <input
                  ref={promptInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  placeholder="VD: Săn mây 3N2Đ yên tĩnh, đi biển cùng gia đình, phượt tiết kiệm..."
                  aria-label="Mô tả chuyến đi mong muốn"
                  className="h-11 w-full rounded-full border border-input bg-field pr-24 pl-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring-focus focus:outline-none"
                />
                <button
                  type="submit"
                  className="absolute top-1.5 right-1.5 inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-deep"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Gợi ý</span>
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['Tất cả', 'Tiết kiệm', 'Cân bằng', 'Cao cấp'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={budget === lvl}
                    onClick={() => handleBudgetSelect(lvl)}
                    className={`h-9 rounded-full px-3 text-xs font-bold transition-colors ${
                      budget === lvl
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-surface-soft text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    {lvl === 'Tất cả' ? 'Mọi ngân sách' : lvl}
                  </button>
                ))}
              </div>
            </div>

            {promptHint && (
              <p role="status" className="mt-2 text-xs font-semibold text-primary">
                {promptHint}
              </p>
            )}

            {/* Compact 1-Click Preset Chips */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {AI_QUICK_PROMPTS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleApplyPreset(preset)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border border-primary bg-accent text-accent-foreground'
                        : 'border border-border/80 bg-surface-soft text-foreground/85 hover:border-primary/40 hover:bg-accent/40'
                    }`}
                  >
                    <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Top 3 AI Picks */}
            <div className="mt-4 border-t border-border/70 pt-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Gợi ý hàng đầu • {computedMatchResult.suggestedDurationDays} ngày (~
                  <strong className="font-mono text-foreground">
                    {formatVndCurrency(computedMatchResult.estimatedTotalBudget)}
                  </strong>
                  )
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClipTopThree}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent px-3 text-xs font-bold text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Lưu Top 3</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAdvancedTools((prev) => !prev)}
                    aria-expanded={showAdvancedTools}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface-soft px-3 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-foreground"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>Báo nói &amp; Tìm qua ảnh</span>
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {topMatches.map((item) => {
                  const isClipped = selectedDestinationIds.includes(item.id);
                  const shortName = getShortDestinationName(item);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl border border-border/80 bg-surface-soft/60 p-2.5 transition-colors hover:border-primary/40 hover:bg-card"
                    >
                      <button
                        type="button"
                        onClick={() => onReadArticle?.(item)}
                        className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted"
                      >
                        <img
                          src={item.heroImage}
                          alt={shortName}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => onReadArticle?.(item)}
                            className="truncate text-sm font-bold text-foreground hover:text-primary"
                          >
                            {shortName}
                          </button>
                          <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                            {item.matchPercentage}%
                          </span>
                        </div>

                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-muted-foreground">
                            {item.busPriceFormatted}
                          </span>

                          <div className="flex items-center gap-1">
                            {onOpen3DCamera && (
                              <button
                                type="button"
                                onClick={() => onOpen3DCamera(item)}
                                aria-label={`Xem 360° tại ${shortName}`}
                                title="Xem 360°"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-foreground/80 hover:border-primary hover:text-primary"
                              >
                                <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onToggleSelectDestination?.(item.id)}
                              aria-pressed={isClipped}
                              aria-label={isClipped ? `Bỏ lưu ${shortName}` : `Lưu ${shortName}`}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                                isClipped
                                  ? 'bg-primary text-primary-foreground'
                                  : 'border border-border bg-card text-foreground/80 hover:border-primary hover:text-primary'
                              }`}
                            >
                              {isClipped ? (
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {showAdvancedTools && (
                <div className="mt-4">
                  <AiNextGenLab
                    selectedDestinationIds={selectedDestinationIds}
                    onToggleSelectDestination={onToggleSelectDestination}
                    onReadArticle={onReadArticle}
                    onOpen3DCamera={onOpen3DCamera}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

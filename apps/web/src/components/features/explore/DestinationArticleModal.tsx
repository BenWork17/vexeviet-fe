'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  Bus,
  Check,
  CheckSquare,
  Clock,
  Compass,
  MapPin,
  MessageSquareText,
  Orbit,
  Play,
  Share2,
  Sparkles,
  Square,
  Sun,
  Ticket,
  Utensils,
  Volume2,
  Wallet,
  X,
} from 'lucide-react';
import {
  EXPLORE_DESTINATIONS,
  formatVndCurrency,
  type ExploreDestination,
} from '@/lib/data/explore-destinations';
import { openAiChatbot } from '@/components/features/ai-chatbot/chatbot-events';
import { Destination3DCameraView } from './Destination3DCameraModal';
import {
  formatCompactDuration,
  getShortDestinationName,
} from './EditorialArticleCard';
import {
  formatAudioClock,
  useSpeechNarration,
} from './hooks/useSpeechNarration';
import {
  buildArticleShareUrl,
  buildExploreSearchUrl,
  buildExploreTravelUrl,
  shareOrCopyUrl,
} from './hooks/useExploreStorage';

export interface DestinationArticleModalProps {
  destination: ExploreDestination | null;
  article?: ExploreDestination | null;
  isOpen?: boolean;
  onClose: () => void;
  isSelected?: boolean;
  onToggleSelect?: (destinationId: string) => void;
  selectedHighlightIds?: string[];
  onToggleHighlight?: (highlightId: string, destinationId?: string) => void;
  initialTab?: 'article' | 'camera-3d';
  onOpen3DCamera?: (destination: ExploreDestination) => void;
  onSelectDestination?: (destination: ExploreDestination) => void;
  onShareArticle?: (destination: ExploreDestination) => void;
}

type ModalTab = 'overview' | 'highlights' | 'tips' | 'camera-3d';

const FALLBACK_MODAL_IMG =
  'https://placehold.co/1200x750/faf9f7/c2410c?text=VeXeViet+Discovery';

export function DestinationArticleModal({
  destination: propDestination,
  article,
  isOpen = true,
  onClose,
  isSelected = false,
  onToggleSelect,
  selectedHighlightIds = [],
  onToggleHighlight,
  initialTab = 'article',
  onSelectDestination,
  onShareArticle,
}: DestinationArticleModalProps) {
  const activeDestination = propDestination ?? article ?? null;
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [brokenImageUrls, setBrokenImageUrls] = useState<Set<string>>(() => new Set());
  const [activeTab, setActiveTab] = useState<ModalTab>(
    initialTab === 'camera-3d' ? 'camera-3d' : 'overview',
  );
  const [copiedShare, setCopiedShare] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const narration = useSpeechNarration(activeDestination?.id);
  const { stop: stopNarration } = narration;

  useEffect(() => {
    setActiveImageIndex(0);
    setBrokenImageUrls(new Set());
    setActiveTab(initialTab === 'camera-3d' ? 'camera-3d' : 'overview');
    setCopiedShare(false);
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [activeDestination?.id, initialTab]);

  useEffect(() => {
    if (!isOpen || !activeDestination || activeTab !== 'overview') {
      stopNarration();
    }
  }, [isOpen, activeDestination, activeTab, stopNarration]);

  useEffect(() => {
    if (!activeDestination || !isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeDestination, isOpen, onClose]);

  const relatedDestinations = useMemo(() => {
    if (!activeDestination) return [];
    return EXPLORE_DESTINATIONS.filter((d) => d.id !== activeDestination.id)
      .map((d) => {
        const sameRegion = d.region === activeDestination.region ? 2 : 0;
        const sharedVibes = d.vibes.filter((v) => activeDestination.vibes.includes(v)).length;
        return { dest: d, score: sameRegion + sharedVibes };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.dest);
  }, [activeDestination]);

  if (!activeDestination || !isOpen) return null;

  const shortName = getShortDestinationName(activeDestination);
  const compactDuration = formatCompactDuration(activeDestination);
  const allImages = Array.from(
    new Set([activeDestination.heroImage, ...(activeDestination.gallery || [])]),
  );
  const rawCurrentImage = allImages[activeImageIndex] || activeDestination.heroImage;
  const currentImage = brokenImageUrls.has(rawCurrentImage)
    ? FALLBACK_MODAL_IMG
    : rawCurrentImage;

  const searchUrl = buildExploreSearchUrl(
    activeDestination.province,
    activeDestination.suggestedOrigin,
  );
  const travelUrl = buildExploreTravelUrl(
    activeDestination.province,
    activeDestination.suggestedOrigin,
  );

  const handleMarkBroken = (url: string) => {
    setBrokenImageUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  };

  const handleShare = async () => {
    if (onShareArticle) {
      onShareArticle(activeDestination);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
      return;
    }
    const status = await shareOrCopyUrl({
      title: activeDestination.title,
      text: activeDestination.standfirst || activeDestination.subtitle,
      url: buildArticleShareUrl(activeDestination),
    });
    if (status !== 'failed') {
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
    }
  };

  const checkedHighlights = activeDestination.highlights.filter((h) =>
    selectedHighlightIds.includes(h.id),
  );
  const checkedActivitiesCost = checkedHighlights.reduce(
    (sum, h) => sum + h.estimatedCostVnd,
    0,
  );

  const handleSelectAllHighlights = () => {
    if (!onToggleHighlight) return;
    const allChecked = checkedHighlights.length === activeDestination.highlights.length;
    activeDestination.highlights.forEach((hl) => {
      const checked = selectedHighlightIds.includes(hl.id);
      if (allChecked && checked) onToggleHighlight(hl.id, activeDestination.id);
      else if (!allChecked && !checked) onToggleHighlight(hl.id, activeDestination.id);
    });
  };

  const tabs: Array<{ id: Exclude<ModalTab, 'camera-3d'>; label: string }> = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'highlights', label: `Điểm nổi bật (${activeDestination.highlights.length})` },
    { id: 'tips', label: 'Mẹo & Di chuyển' },
  ];

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-article-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hn-sheet-up relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-border bg-background text-foreground shadow-2xl sm:rounded-3xl">
        {/* Clean Sticky Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border/80 bg-card px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2
              id="modal-article-title"
              className="truncate text-xl leading-tight text-foreground sm:text-2xl"
            >
              {shortName}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>
                {activeDestination.province} • {activeDestination.region}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'camera-3d' ? 'overview' : 'camera-3d')}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors ${
                activeTab === 'camera-3d'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-primary/35 bg-accent text-accent-foreground hover:bg-primary hover:text-primary-foreground'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {activeTab === 'camera-3d' ? 'Quay lại bài' : 'Xem 360°'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSelect?.(activeDestination.id)}
              aria-pressed={isSelected}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors ${
                isSelected
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-surface-soft text-foreground hover:border-primary'
              }`}
            >
              {isSelected ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Bookmark className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isSelected ? 'Đã lưu' : 'Lưu vào sổ tay'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label={`Chia sẻ ${shortName}`}
              title="Chia sẻ"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-soft text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              {copiedShare ? (
                <Check className="h-4 w-4 text-success-ink" aria-hidden="true" />
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-soft text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Progressive-Disclosure Tab Bar */}
        <div
          className="explore-no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-border/70 bg-card px-5 sm:px-7"
          role="tablist"
          aria-label="Nội dung chi tiết điểm đến"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  scrollContainerRef.current?.scrollTo({ top: 0 });
                }}
                className={`relative shrink-0 px-3.5 py-3 text-xs font-bold transition-colors sm:text-sm ${
                  active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-3 bottom-0 left-3 h-0.5 rounded-full bg-primary"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Content */}
        <div
          ref={scrollContainerRef}
          className="flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7"
        >
          {activeTab === 'camera-3d' && (
            <Destination3DCameraView
              destination={activeDestination}
              isSelected={isSelected}
              onToggleSelect={onToggleSelect}
              selectedHighlightIds={selectedHighlightIds}
              onToggleHighlight={onToggleHighlight}
              isEmbedded={true}
            />
          )}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Photo Showcase & Thumbnails */}
              <div className="space-y-2.5">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-muted">
                  <img
                    src={currentImage}
                    alt={shortName}
                    onError={() => handleMarkBroken(rawCurrentImage)}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setActiveTab('camera-3d')}
                    className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md transition-colors hover:bg-primary"
                  >
                    <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mở góc nhìn 360°</span>
                  </button>
                </div>

                {allImages.length > 1 && (
                  <div className="explore-no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                    {allImages.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        className={`h-14 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                          activeImageIndex === idx
                            ? 'border-primary'
                            : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={brokenImageUrls.has(imgUrl) ? FALLBACK_MODAL_IMG : imgUrl}
                          alt={`Ảnh ${idx + 1}`}
                          onError={() => handleMarkBroken(imgUrl)}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 3 Airy Key Fact Tiles */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-surface-soft p-3.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <Sun className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Mùa đẹp nhất
                  </span>
                  <p className="mt-1 text-sm font-bold text-foreground">
                    {activeDestination.bestMonths}
                  </p>
                </div>
                <div className="rounded-2xl bg-surface-soft p-3.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Di chuyển xe khách
                  </span>
                  <p className="mt-1 text-sm font-bold text-foreground">
                    {compactDuration} từ {activeDestination.suggestedOrigin}
                  </p>
                </div>
                <div className="rounded-2xl bg-surface-soft p-3.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <Wallet className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Chi phí dự kiến
                  </span>
                  <p className="mt-1 text-sm font-bold text-foreground">
                    {activeDestination.estimatedBudgetFormatted}
                  </p>
                </div>
              </div>

              {/* Compact Audio Narration Strip */}
              <div className="rounded-2xl border border-primary/20 bg-accent/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Nghe thuyết minh nhanh</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      narration.toggle(
                        `${activeDestination.title}. ${activeDestination.aiAudioSummary}`,
                      )
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-deep"
                  >
                    {narration.isPlaying ? (
                      <>
                        <span className="explore-audio-bars" aria-hidden="true">
                          <span />
                          <span />
                          <span />
                          <span />
                        </span>
                        <span>Dừng</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" aria-hidden="true" />
                        <span>Phát</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-foreground/85">
                  {activeDestination.aiAudioSummary}
                </p>
                {(narration.isPlaying || narration.progress > 0) && (
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-card">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-200"
                        style={{ width: `${narration.progress}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {formatAudioClock(narration.elapsedSeconds)} /{' '}
                      {formatAudioClock(narration.estimatedDurationSeconds)}
                    </span>
                  </div>
                )}
              </div>

              {/* Spacious Reading Body */}
              <div className="space-y-4 text-[15px] leading-7 text-foreground/90">
                <p className="text-base font-medium leading-relaxed text-foreground">
                  {activeDestination.subtitle}
                </p>
                {activeDestination.storyParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
                <blockquote className="my-4 rounded-r-2xl border-l-4 border-primary bg-surface-soft px-5 py-3.5 text-sm italic leading-relaxed text-foreground">
                  {activeDestination.pullQuote}
                </blockquote>
              </div>

              {/* Related Destinations */}
              {onSelectDestination && relatedDestinations.length > 0 && (
                <div className="border-t border-border/70 pt-5">
                  <h3 className="mb-3 text-base font-bold text-foreground">
                    Điểm đến liên quan
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {relatedDestinations.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => onSelectDestination(rel)}
                        className="group flex items-center gap-3 rounded-xl border border-border/80 bg-card p-2.5 text-left transition-colors hover:border-primary/50"
                      >
                        <img
                          src={rel.heroImage}
                          alt={getShortDestinationName(rel)}
                          loading="lazy"
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-foreground group-hover:text-primary">
                            {getShortDestinationName(rel)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Từ {rel.busPriceFormatted}
                          </p>
                        </div>
                        <ArrowRight
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'highlights' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                  Tích chọn hoạt động yêu thích để thêm vào Sổ tay hành trình.
                </p>
                <button
                  type="button"
                  onClick={handleSelectAllHighlights}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-primary/35 bg-accent px-3.5 text-xs font-bold text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {checkedHighlights.length === activeDestination.highlights.length
                      ? 'Bỏ chọn tất cả'
                      : 'Chọn tất cả'}
                  </span>
                </button>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {activeDestination.highlights.map((hl) => {
                  const checked = selectedHighlightIds.includes(hl.id);
                  return (
                    <button
                      key={hl.id}
                      type="button"
                      onClick={() => onToggleHighlight?.(hl.id, activeDestination.id)}
                      aria-pressed={checked}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                        checked
                          ? 'border-primary bg-accent/70 shadow-2xs'
                          : 'border-border/80 bg-card hover:border-primary/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            {checked ? (
                              <CheckSquare
                                className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                                aria-hidden="true"
                              />
                            ) : (
                              <Square
                                className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                            )}
                            <span className="text-sm font-bold leading-snug text-foreground">
                              {hl.title}
                            </span>
                          </div>
                          <span className="shrink-0 rounded-full bg-surface-soft px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                            {hl.estimatedCost}
                          </span>
                        </div>
                        <p className="mt-2 pl-6 text-xs leading-relaxed text-muted-foreground">
                          {hl.description}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-2.5 pl-6 text-[11px] font-medium text-muted-foreground">
                        <span>{hl.duration}</span>
                        <span>•</span>
                        <span>Giờ đẹp: {hl.goldenHour}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {checkedHighlights.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-accent px-4 py-3 text-xs">
                  <span className="font-bold text-foreground">
                    Đã chọn {checkedHighlights.length} trải nghiệm
                  </span>
                  <span className="font-mono font-extrabold text-primary">
                    Ước tính: {formatVndCurrency(checkedActivitiesCost)}
                  </span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'tips' && (
            <div className="space-y-5">
              {/* Bus Route & Transport Card */}
              <div className="rounded-2xl border border-border/80 bg-card p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Bus className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Gợi ý di chuyển bằng xe khách</span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div>
                    <span className="text-xs text-muted-foreground">Tuyến phổ biến</span>
                    <p className="mt-0.5 text-sm font-bold text-foreground">
                      {activeDestination.suggestedOrigin} → {activeDestination.province}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Loại xe &amp; thời gian</span>
                    <p className="mt-0.5 text-sm font-bold text-foreground">
                      {activeDestination.recommendedBusType} ({compactDuration})
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Giá vé tham khảo</span>
                    <p className="mt-0.5 font-mono text-sm font-extrabold text-primary">
                      Từ {activeDestination.busPriceFormatted}
                    </p>
                  </div>
                </div>
              </div>

              {/* AI Tip + Ask Chatbot */}
              <div className="rounded-2xl border border-primary/25 bg-accent/55 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                    <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                    Mẹo bản địa
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openAiChatbot({
                        origin: activeDestination.suggestedOrigin,
                        destination: activeDestination.province,
                        prompt: `Tư vấn lịch trình chi tiết và đặt vé xe đi ${shortName} (${activeDestination.province})`,
                      })
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-deep"
                  >
                    <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hỏi Trợ lý AI</span>
                  </button>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-foreground/90">
                  {activeDestination.aiInsight}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Thời tiết: {activeDestination.weatherSummary} • Mật độ khách:{' '}
                  {activeDestination.crowdLevel}
                </p>
              </div>

              {/* Local Specialties */}
              <div className="rounded-2xl border border-border/80 bg-card p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Utensils className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Đặc sản nên thử</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeDestination.localSpecialties.map((item, idx) => (
                    <span
                      key={idx}
                      className="rounded-full bg-surface-soft px-3.5 py-1.5 text-xs font-semibold text-foreground"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Clean Sticky Conversion Footer */}
        <div className="flex flex-col gap-3 border-t border-border/80 bg-card px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-foreground">
              {activeDestination.suggestedOrigin} → {activeDestination.province}
            </span>
            <span className="text-muted-foreground">•</span>
            <span className="font-mono font-extrabold text-primary">
              Từ {activeDestination.busPriceFormatted}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={travelUrl}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-surface-soft px-4 text-xs font-bold text-foreground transition-colors hover:border-primary hover:bg-accent sm:flex-initial"
            >
              <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Bản đồ</span>
            </Link>

            <Link
              href={searchUrl}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-xs font-bold text-primary-foreground shadow-2xs transition-colors hover:bg-primary-deep sm:flex-initial"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>Đặt vé xe</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

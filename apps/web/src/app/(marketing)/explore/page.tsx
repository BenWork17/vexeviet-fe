'use client';

import '@/styles/explore.css';
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  EXPLORE_DESTINATIONS,
  EXPLORE_VIBES,
  generateAiTripPlanFromSelection,
  getDestinationByIdOrSlug,
  getLeadDestination,
  matchDestinationsByAiPromptOrVibe,
  type AiMatchResult,
  type BudgetLevel,
  type ExploreDestination,
  type ExploreVibeId,
  type ScoredExploreDestination,
} from '@/lib/data/explore-destinations';
import {
  AiExploreConcierge,
  Destination3DCameraModal,
  DestinationArticleModal,
  EditorialMasthead,
  EditorialNewspaperGrid,
  LeadStoryHero,
  TripClippingBar,
  type CategoryFilterValue,
  type ExploreSortValue,
  type RegionFilterValue,
} from '@/components/features/explore';
import {
  buildArticleShareUrl,
  shareOrCopyUrl,
  useExplorePersistence,
} from '@/components/features/explore/hooks/useExploreStorage';
import { useToast } from '@/components/error/ToastProvider';
import { FadeIn } from '@/components/motion';
import { Spinner } from '@/components/ui/spinner';

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function ExplorePageContent() {
  const searchParams = useSearchParams();
  const { showSuccess, showInfo } = useToast();

  const urlTripIds = useMemo(() => {
    const raw = searchParams.get('trip');
    if (!raw) return undefined;
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [searchParams]);

  const urlSpotIds = useMemo(() => {
    const raw = searchParams.get('spots');
    if (!raw) return undefined;
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [searchParams]);

  // Newspaper Masthead Filters
  const [selectedRegion, setSelectedRegion] = useState<RegionFilterValue>('Tất cả');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterValue>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ExploreSortValue>('editorial');
  const [onlyClipped, setOnlyClipped] = useState(false);

  // AI Vibe Matcher & Concierge State
  const [aiPromptQuery, setAiPromptQuery] = useState('');
  const [selectedVibes, setSelectedVibes] = useState<ExploreVibeId[]>([]);
  const [selectedBudget, setSelectedBudget] = useState<'Tất cả' | BudgetLevel>('Tất cả');

  // Persisted Trip Clipping ("Sổ Tay Hành Trình") & Entertainment Checklists
  const {
    selectedDestinationIds,
    setSelectedDestinationIds,
    selectedHighlightIds,
    setSelectedHighlightIds,
    resetPersistence,
  } = useExplorePersistence(urlTripIds, urlSpotIds);
  const [isTripDrawerOpen, setIsTripDrawerOpen] = useState(false);

  // Full Editorial Reader Modal State
  const [activeArticle, setActiveArticle] = useState<ExploreDestination | null>(null);

  // Interactive 3D Camera / Flycam Modal State
  const [active3DCameraDestination, setActive3DCameraDestination] =
    useState<ExploreDestination | null>(null);

  const aiConciergeSectionRef = useRef<HTMLDivElement>(null);
  const newspaperGridRef = useRef<HTMLDivElement>(null);
  const handledDeepLinkRef = useRef<string | null>(null);

  // Open deep-linked article (?article=<slug>) or shared trip drawer (?trip=...)
  useEffect(() => {
    const articleSlug = searchParams.get('article');
    const tripParam = searchParams.get('trip');
    const key = `${articleSlug ?? ''}|${tripParam ?? ''}`;
    if (!key || handledDeepLinkRef.current === key) return;
    handledDeepLinkRef.current = key;

    if (articleSlug) {
      const target = getDestinationByIdOrSlug(articleSlug);
      if (target) {
        setActiveArticle(target);
      }
    } else if (tripParam) {
      setIsTripDrawerOpen(true);
    }
  }, [searchParams]);

  const isAiFilterActive =
    aiPromptQuery.trim().length > 0 ||
    selectedVibes.length > 0 ||
    selectedBudget !== 'Tất cả';

  // Compute AI Match Result whenever AI inputs or region filter change
  const aiMatchResult = useMemo(() => {
    return matchDestinationsByAiPromptOrVibe(
      aiPromptQuery,
      selectedVibes,
      selectedRegion !== 'Tất cả' ? selectedRegion : undefined,
      selectedBudget !== 'Tất cả' ? selectedBudget : undefined,
    );
  }, [aiPromptQuery, selectedVibes, selectedRegion, selectedBudget]);

  // Active AI Filter badge label for the Masthead
  const activeAiFilterLabel = useMemo(() => {
    if (!isAiFilterActive) return null;
    const parts: string[] = [];
    if (selectedVibes.length > 0) {
      const labels = selectedVibes
        .map((id) => EXPLORE_VIBES.find((v) => v.id === id)?.shortLabel)
        .filter(Boolean);
      if (labels.length > 0) {
        parts.push(labels.join(', '));
      }
    }
    if (selectedBudget !== 'Tất cả') {
      parts.push(`Ngân sách ${selectedBudget}`);
    }
    if (aiPromptQuery.trim()) {
      const q = aiPromptQuery.trim();
      parts.push(`"${q.length > 26 ? `${q.slice(0, 26)}…` : q}"`);
    }
    return parts.join(' • ') || 'Đang lọc theo AI';
  }, [isAiFilterActive, selectedVibes, selectedBudget, aiPromptQuery]);

  // Filter & sort destinations for the Newspaper Grid and Lead Story
  const filteredDestinations = useMemo<
    Array<ExploreDestination | ScoredExploreDestination>
  >(() => {
    const sourceList: Array<ExploreDestination | ScoredExploreDestination> =
      isAiFilterActive ? aiMatchResult.matches : EXPLORE_DESTINATIONS;

    const normalizedSearch = normalizeSearchText(searchQuery);

    const filtered = sourceList.filter((dest) => {
      if (selectedRegion !== 'Tất cả' && dest.region !== selectedRegion) {
        return false;
      }
      if (selectedCategory !== 'Tất cả' && dest.category !== selectedCategory) {
        return false;
      }
      if (onlyClipped && !selectedDestinationIds.includes(dest.id)) {
        return false;
      }
      if (normalizedSearch.length > 0) {
        const searchableText = normalizeSearchText(
          [
            dest.title,
            dest.subtitle,
            dest.standfirst,
            dest.province,
            dest.displayLocation,
            dest.category,
            dest.region,
            dest.vibeTags.join(' '),
            dest.localSpecialties.join(' '),
            dest.highlights.map((h) => `${h.title} ${h.description}`).join(' '),
          ].join(' '),
        );
        if (!searchableText.includes(normalizedSearch)) {
          return false;
        }
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...filtered].sort((a, b) => a.busPriceFrom - b.busPriceFrom);
    }
    if (sortBy === 'budget-asc') {
      return [...filtered].sort((a, b) => a.estimatedBudgetPerDay - b.estimatedBudgetPerDay);
    }
    if (sortBy === 'read-time') {
      return [...filtered].sort((a, b) => a.readTimeMinutes - b.readTimeMinutes);
    }
    return filtered;
  }, [
    isAiFilterActive,
    aiMatchResult.matches,
    searchQuery,
    selectedRegion,
    selectedCategory,
    onlyClipped,
    selectedDestinationIds,
    sortBy,
  ]);

  // Determine the Front-Page Lead Story based on current AI or editorial filter state
  const leadDestination = useMemo<
    ExploreDestination | ScoredExploreDestination
  >(() => {
    if (isAiFilterActive && filteredDestinations.length > 0) {
      return filteredDestinations[0]!;
    }
    const explicitLead = filteredDestinations.find((d) => d.isLeadStory);
    return explicitLead ?? filteredDestinations[0] ?? getLeadDestination();
  }, [isAiFilterActive, filteredDestinations]);

  const leadAiMatchPercentage =
    isAiFilterActive && 'matchPercentage' in leadDestination
      ? leadDestination.matchPercentage
      : undefined;

  const leadAiMatchReasons =
    isAiFilterActive && 'matchReasons' in leadDestination
      ? leadDestination.matchReasons
      : undefined;

  // Compute AI-generated trip plan for the TripClippingBar
  const customTripPlan = useMemo(() => {
    return generateAiTripPlanFromSelection(
      selectedDestinationIds,
      selectedHighlightIds,
    );
  }, [selectedDestinationIds, selectedHighlightIds]);

  // Handlers
  const handleToggleVibe = useCallback((vibeId: ExploreVibeId) => {
    setSelectedVibes((prev) =>
      prev.includes(vibeId) ? prev.filter((item) => item !== vibeId) : [...prev, vibeId],
    );
  }, []);

  const handleToggleSelectDestination = useCallback(
    (destinationId: string) => {
      const target = EXPLORE_DESTINATIONS.find((d) => d.id === destinationId);
      const exists = selectedDestinationIds.includes(destinationId);

      if (exists) {
        setSelectedDestinationIds((prev) => prev.filter((id) => id !== destinationId));
        if (target) {
          const targetHighlightIds = new Set(target.highlights.map((h) => h.id));
          setSelectedHighlightIds((hPrev) =>
            hPrev.filter((hId) => !targetHighlightIds.has(hId)),
          );
          showInfo('Đã bỏ ghim', `${target.displayLocation} đã được gỡ khỏi Sổ tay hành trình.`);
        }
      } else {
        setSelectedDestinationIds((prev) =>
          prev.includes(destinationId) ? prev : [...prev, destinationId],
        );
        if (target) {
          showSuccess('Đã ghim vào Sổ tay', `Đã thêm ${target.displayLocation} vào hành trình của bạn.`);
        }
      }
    },
    [selectedDestinationIds, setSelectedDestinationIds, setSelectedHighlightIds, showInfo, showSuccess],
  );

  const handleRemoveDestination = useCallback(
    (destinationId: string) => {
      const target = EXPLORE_DESTINATIONS.find((d) => d.id === destinationId);
      setSelectedDestinationIds((prev) => prev.filter((id) => id !== destinationId));
      if (target) {
        const targetHighlightIds = new Set(target.highlights.map((h) => h.id));
        setSelectedHighlightIds((prev) =>
          prev.filter((hId) => !targetHighlightIds.has(hId)),
        );
      }
    },
    [setSelectedDestinationIds, setSelectedHighlightIds],
  );

  const handleSelectMultipleDestinations = useCallback(
    (destinationIds: string[]) => {
      setSelectedDestinationIds((prev) => {
        const merged = new Set([...prev, ...destinationIds]);
        return Array.from(merged);
      });
      setIsTripDrawerOpen(true);
      showSuccess(
        'Đã ghim gợi ý AI',
        `Đã tổng hợp ${destinationIds.length} điểm đến nổi bật vào Sổ tay hành trình.`,
      );
    },
    [setSelectedDestinationIds, showSuccess],
  );

  const handleToggleHighlight = useCallback(
    (highlightId: string, destinationId?: string) => {
      const isCurrentlySelected = selectedHighlightIds.includes(highlightId);
      setSelectedHighlightIds((prev) =>
        prev.includes(highlightId)
          ? prev.filter((id) => id !== highlightId)
          : [...prev, highlightId],
      );

      // Only auto-clip parent destination when CHECKING a highlight (not when unchecking)
      if (!isCurrentlySelected) {
        const parentDestinationId =
          destinationId ??
          EXPLORE_DESTINATIONS.find((d) =>
            d.highlights.some((h) => h.id === highlightId),
          )?.id;

        if (parentDestinationId) {
          setSelectedDestinationIds((prev) =>
            prev.includes(parentDestinationId) ? prev : [...prev, parentDestinationId],
          );
        }
      }
    },
    [selectedHighlightIds, setSelectedDestinationIds, setSelectedHighlightIds],
  );

  const handleClearAllClippings = useCallback(() => {
    resetPersistence();
    setOnlyClipped(false);
    setIsTripDrawerOpen(false);
    showInfo('Đã xóa Sổ tay', 'Toàn bộ điểm đến và hoạt động đã ghim đã được làm trống.');
  }, [resetPersistence, showInfo]);

  const handleResetAi = useCallback(() => {
    setAiPromptQuery('');
    setSelectedVibes([]);
    setSelectedBudget('Tất cả');
  }, []);

  const handleResetAllFilters = useCallback(() => {
    setSelectedRegion('Tất cả');
    setSelectedCategory('Tất cả');
    setSearchQuery('');
    setSortBy('editorial');
    setOnlyClipped(false);
    setAiPromptQuery('');
    setSelectedVibes([]);
    setSelectedBudget('Tất cả');
  }, []);

  const handleAiMatchChange = useCallback(
    (result: AiMatchResult, isActive: boolean) => {
      if (!isActive) return;
      const topName = result.matches[0]?.displayLocation;
      showSuccess(
        'AI đã biên tập trang báo',
        topName
          ? `Tìm thấy ${result.matches.length} địa danh hợp gu — nổi bật nhất: ${topName}.`
          : `Đã cập nhật ${result.matches.length} gợi ý điểm đến.`,
      );
      newspaperGridRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    },
    [showSuccess],
  );

  const handleTickerClick = useCallback(
    (index: number) => {
      if (index === 0) {
        handleResetAllFilters();
        newspaperGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (index === 1) {
        setSelectedRegion('Tất cả');
        setSelectedCategory('Tất cả');
        setSearchQuery('');
        setSelectedVibes(['healing', 'photography']);
        setAiPromptQuery('Săn mây sương sớm Sa Pa Đà Lạt');
        aiConciergeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (index === 2) {
        setSelectedRegion('Tất cả');
        setSearchQuery('Đà Lạt');
        newspaperGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        setSelectedRegion('Miền Trung');
        setSelectedCategory('Di sản & Văn hóa');
        setSearchQuery('');
        newspaperGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [handleResetAllFilters],
  );

  const handleShareArticle = useCallback(
    async (destination: ExploreDestination) => {
      const url = buildArticleShareUrl(destination);
      const outcome = await shareOrCopyUrl({
        title: destination.title,
        text: destination.standfirst || destination.subtitle,
        url,
      });
      if (outcome === 'copied') {
        showSuccess('Đã sao chép liên kết', `Sẵn sàng gửi bài viết ${destination.displayLocation} cho bạn bè.`);
      } else if (outcome === 'shared') {
        showSuccess('Đã chia sẻ bài viết', destination.displayLocation);
      }
    },
    [showSuccess],
  );

  const handleScrollToAiConcierge = useCallback(() => {
    aiConciergeSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  const handleReadArticle = useCallback((destination: ExploreDestination) => {
    setActiveArticle(destination);
  }, []);

  const handleCloseArticleModal = useCallback(() => {
    setActiveArticle(null);
  }, []);

  const handleOpen3DCamera = useCallback((destination: ExploreDestination) => {
    setActive3DCameraDestination(destination);
  }, []);

  const handleClose3DCamera = useCallback(() => {
    setActive3DCameraDestination(null);
  }, []);

  return (
    <div className="min-h-screen bg-background pb-24 text-foreground">
      <FadeIn>
        {/* 1. Newspaper Masthead, Weather/Season Ticker & Filter Bar */}
        <EditorialMasthead
          selectedRegion={selectedRegion}
          onRegionChange={setSelectedRegion}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onlyClipped={onlyClipped}
          onToggleOnlyClipped={() => setOnlyClipped((prev) => !prev)}
          totalArticlesCount={EXPLORE_DESTINATIONS.length}
          filteredArticlesCount={filteredDestinations.length}
          selectedTripCount={selectedDestinationIds.length}
          onOpenTripDrawer={() => setIsTripDrawerOpen(true)}
          onScrollToAiConcierge={handleScrollToAiConcierge}
          onResetFilters={handleResetAllFilters}
          onClearAiFilter={handleResetAi}
          onTickerClick={handleTickerClick}
          activeAiFilterLabel={activeAiFilterLabel}
        />

        {/* 2. Front-Page Cover Story / Lead Feature (hidden when active filter yields 0 results) */}
        {filteredDestinations.length > 0 && (
          <LeadStoryHero
            destination={leadDestination}
            isSelected={selectedDestinationIds.includes(leadDestination.id)}
            onToggleSelect={handleToggleSelectDestination}
            onReadArticle={handleReadArticle}
            onOpen3DCamera={handleOpen3DCamera}
            onShareArticle={handleShareArticle}
            selectedHighlightIds={selectedHighlightIds}
            onToggleHighlight={handleToggleHighlight}
            aiMatchPercentage={leadAiMatchPercentage}
            aiMatchReasons={leadAiMatchReasons}
          />
        )}

        {/* 3. Interactive AI Vibe & Persona Matcher + Next-Gen AI Showcase */}
        <div ref={aiConciergeSectionRef}>
          <AiExploreConcierge
            promptQuery={aiPromptQuery}
            onPromptQueryChange={setAiPromptQuery}
            selectedVibes={selectedVibes}
            onToggleVibe={handleToggleVibe}
            onSetVibes={setSelectedVibes}
            selectedRegion={selectedRegion}
            onRegionChange={setSelectedRegion}
            selectedBudget={selectedBudget}
            onBudgetChange={setSelectedBudget}
            aiMatchResult={aiMatchResult}
            onAiMatchChange={handleAiMatchChange}
            selectedDestinationIds={selectedDestinationIds}
            onToggleSelectDestination={handleToggleSelectDestination}
            onSelectMultipleDestinations={handleSelectMultipleDestinations}
            onReadArticle={handleReadArticle}
            onOpen3DCamera={handleOpen3DCamera}
            onOpenTripDrawer={() => setIsTripDrawerOpen(true)}
            onResetAi={handleResetAi}
          />
        </div>

        {/* 4. Multi-Column Editorial Newspaper Grid with Entertainment Checklists */}
        <div ref={newspaperGridRef}>
          <EditorialNewspaperGrid
            destinations={filteredDestinations}
            selectedDestinationIds={selectedDestinationIds}
            onToggleSelectDestination={handleToggleSelectDestination}
            onReadArticle={handleReadArticle}
            onOpen3DCamera={handleOpen3DCamera}
            onShareArticle={handleShareArticle}
            selectedHighlightIds={selectedHighlightIds}
            onToggleHighlight={handleToggleHighlight}
            showAiMatchBadge={isAiFilterActive}
            onResetFilters={handleResetAllFilters}
            sectionTitle={
              onlyClipped
                ? 'Danh Sách Địa Danh Bạn Đã Ghim Trong Sổ Tay'
                : selectedRegion !== 'Tất cả'
                  ? `Ấn Phẩm Chuyên Đề ${selectedRegion}: Danh Lam & Điểm Vui Chơi`
                  : 'Chuyên Mục Danh Lam Thắng Cảnh & Điểm Vui Chơi Giải Trí'
            }
            sectionSubtitle={
              isAiFilterActive
                ? aiMatchResult.editorialSummary
                : 'Tích chọn các hoạt động vui chơi bạn yêu thích ngay trên từng bài báo để AI tổng hợp lộ trình & dự toán chi phí xe khách.'
            }
          />
        </div>
      </FadeIn>

      {/* 5. Full Editorial Article Reader Modal */}
      <DestinationArticleModal
        destination={activeArticle}
        isOpen={Boolean(activeArticle)}
        onClose={handleCloseArticleModal}
        isSelected={
          activeArticle ? selectedDestinationIds.includes(activeArticle.id) : false
        }
        onToggleSelect={handleToggleSelectDestination}
        selectedHighlightIds={selectedHighlightIds}
        onToggleHighlight={handleToggleHighlight}
        onSelectDestination={handleReadArticle}
        onShareArticle={handleShareArticle}
      />

      {/* 6. Interactive 3D Camera / Flycam Viewfinder Modal */}
      <Destination3DCameraModal
        destination={active3DCameraDestination}
        isOpen={Boolean(active3DCameraDestination)}
        onClose={handleClose3DCamera}
        isSelected={
          active3DCameraDestination
            ? selectedDestinationIds.includes(active3DCameraDestination.id)
            : false
        }
        onToggleSelect={handleToggleSelectDestination}
        selectedHighlightIds={selectedHighlightIds}
        onToggleHighlight={handleToggleHighlight}
      />

      {/* 7. Floating "Sổ Tay Hành Trình" & AI Multi-Day Trip Planner Drawer */}
      <TripClippingBar
        selectedDestinationIds={selectedDestinationIds}
        selectedHighlightIds={selectedHighlightIds}
        onRemoveDestination={handleRemoveDestination}
        onToggleSelectDestination={handleToggleSelectDestination}
        onClearAll={handleClearAllClippings}
        onReadArticle={handleReadArticle}
        onOpen3DCamera={handleOpen3DCamera}
        onCopySuccess={(msg) => showSuccess('Thành công', msg)}
        isOpen={isTripDrawerOpen}
        onOpenChange={setIsTripDrawerOpen}
        customTripPlan={customTripPlan}
      />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Spinner size="md" label="Đang tải chuyên trang Khám Phá Việt Nam" />
        </div>
      }
    >
      <ExplorePageContent />
    </Suspense>
  );
}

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
  getShortDestinationName,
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

  // Discovery Filters
  const [selectedRegion, setSelectedRegion] = useState<RegionFilterValue>('Tất cả');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterValue>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ExploreSortValue>('editorial');
  const [onlyClipped, setOnlyClipped] = useState(false);

  // On-Demand AI Vibe Discovery State (Collapsed by default for clean viewport)
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  const [aiPromptQuery, setAiPromptQuery] = useState('');
  const [selectedVibes, setSelectedVibes] = useState<ExploreVibeId[]>([]);
  const [selectedBudget, setSelectedBudget] = useState<'Tất cả' | BudgetLevel>('Tất cả');

  // Persisted Saved Destinations & Highlights
  const {
    selectedDestinationIds,
    setSelectedDestinationIds,
    selectedHighlightIds,
    setSelectedHighlightIds,
    resetPersistence,
  } = useExplorePersistence(urlTripIds, urlSpotIds);
  const [isTripDrawerOpen, setIsTripDrawerOpen] = useState(false);

  // Progressive-Disclosure Detail Modal & 360° Camera Modal
  const [activeArticle, setActiveArticle] = useState<ExploreDestination | null>(null);
  const [active3DCameraDestination, setActive3DCameraDestination] =
    useState<ExploreDestination | null>(null);

  const aiConciergeSectionRef = useRef<HTMLDivElement>(null);
  const gridSectionRef = useRef<HTMLDivElement>(null);
  const handledDeepLinkRef = useRef<string | null>(null);

  useEffect(() => {
    const articleSlug = searchParams.get('article');
    const tripParam = searchParams.get('trip');
    const key = `${articleSlug ?? ''}|${tripParam ?? ''}`;
    if (!key || handledDeepLinkRef.current === key) return;
    handledDeepLinkRef.current = key;

    if (articleSlug) {
      const target = getDestinationByIdOrSlug(articleSlug);
      if (target) setActiveArticle(target);
    } else if (tripParam) {
      setIsTripDrawerOpen(true);
    }
  }, [searchParams]);

  const isAiFilterActive =
    aiPromptQuery.trim().length > 0 ||
    selectedVibes.length > 0 ||
    selectedBudget !== 'Tất cả';

  const aiMatchResult = useMemo(() => {
    return matchDestinationsByAiPromptOrVibe(
      aiPromptQuery,
      selectedVibes,
      selectedRegion !== 'Tất cả' ? selectedRegion : undefined,
      selectedBudget !== 'Tất cả' ? selectedBudget : undefined,
    );
  }, [aiPromptQuery, selectedVibes, selectedRegion, selectedBudget]);

  const activeAiFilterLabel = useMemo(() => {
    if (!isAiFilterActive) return null;
    const parts: string[] = [];
    if (selectedVibes.length > 0) {
      const labels = selectedVibes
        .map((id) => EXPLORE_VIBES.find((v) => v.id === id)?.shortLabel)
        .filter(Boolean);
      if (labels.length > 0) parts.push(labels.join(', '));
    }
    if (selectedBudget !== 'Tất cả') parts.push(selectedBudget);
    if (aiPromptQuery.trim()) {
      const q = aiPromptQuery.trim();
      parts.push(q.length > 20 ? `${q.slice(0, 20)}…` : q);
    }
    return parts.join(' • ') || 'Gợi ý AI';
  }, [isAiFilterActive, selectedVibes, selectedBudget, aiPromptQuery]);

  const filteredDestinations = useMemo<
    Array<ExploreDestination | ScoredExploreDestination>
  >(() => {
    const sourceList: Array<ExploreDestination | ScoredExploreDestination> =
      isAiFilterActive ? aiMatchResult.matches : EXPLORE_DESTINATIONS;

    const normalizedSearch = normalizeSearchText(searchQuery);

    const filtered = sourceList.filter((dest) => {
      if (selectedRegion !== 'Tất cả' && dest.region !== selectedRegion) return false;
      if (selectedCategory !== 'Tất cả' && dest.category !== selectedCategory) return false;
      if (onlyClipped && !selectedDestinationIds.includes(dest.id)) return false;
      if (normalizedSearch.length > 0) {
        const searchableText = normalizeSearchText(
          [
            dest.title,
            dest.subtitle,
            dest.province,
            dest.displayLocation,
            dest.category,
            dest.region,
            dest.vibeTags.join(' '),
            dest.localSpecialties.join(' '),
            dest.highlights.map((h) => h.title).join(' '),
          ].join(' '),
        );
        if (!searchableText.includes(normalizedSearch)) return false;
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

  const customTripPlan = useMemo(() => {
    return generateAiTripPlanFromSelection(
      selectedDestinationIds,
      selectedHighlightIds,
    );
  }, [selectedDestinationIds, selectedHighlightIds]);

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
          showInfo('Đã bỏ lưu', `Đã gỡ ${getShortDestinationName(target)} khỏi sổ tay.`);
        }
      } else {
        setSelectedDestinationIds((prev) =>
          prev.includes(destinationId) ? prev : [...prev, destinationId],
        );
        if (target) {
          showSuccess('Đã lưu vào sổ tay', getShortDestinationName(target));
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
      setSelectedDestinationIds((prev) => Array.from(new Set([...prev, ...destinationIds])));
      setIsTripDrawerOpen(true);
      showSuccess('Đã lưu gợi ý AI', `Đã thêm ${destinationIds.length} điểm đến vào sổ tay.`);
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
    showInfo('Đã làm trống sổ tay', 'Toàn bộ điểm đến đã lưu đã được xóa.');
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
      const top = result.matches[0];
      showSuccess(
        'Đã cập nhật gợi ý AI',
        top
          ? `Nổi bật nhất: ${getShortDestinationName(top)} (${top.matchPercentage}% hợp gu).`
          : `Tìm thấy ${result.matches.length} điểm đến phù hợp.`,
      );
      gridSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [showSuccess],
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
        showSuccess('Đã sao chép liên kết', getShortDestinationName(destination));
      } else if (outcome === 'shared') {
        showSuccess('Đã chia sẻ', getShortDestinationName(destination));
      }
    },
    [showSuccess],
  );

  const handleToggleAiPanel = useCallback(() => {
    setIsAiPanelOpen((prev) => {
      const next = !prev;
      if (next) {
        window.requestAnimationFrame(() => {
          aiConciergeSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
          });
        });
      }
      return next;
    });
  }, []);

  const sectionTitle = onlyClipped
    ? 'Điểm đến đã lưu'
    : selectedRegion !== 'Tất cả'
      ? `Điểm đến ${selectedRegion}`
      : 'Khám phá tất cả điểm đến';

  return (
    <div className="min-h-screen bg-background pb-44 text-foreground md:pb-24">
      <FadeIn>
        {/* 1. Airy Discovery Header & Filter Bar */}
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
          onToggleAiPanel={handleToggleAiPanel}
          isAiPanelOpen={isAiPanelOpen}
          onResetFilters={handleResetAllFilters}
          onClearAiFilter={handleResetAi}
          activeAiFilterLabel={activeAiFilterLabel}
        />

        {/* 2. Full-Bleed Photographic Hero Spotlight */}
        {filteredDestinations.length > 0 && (
          <LeadStoryHero
            destination={leadDestination}
            isSelected={selectedDestinationIds.includes(leadDestination.id)}
            onToggleSelect={handleToggleSelectDestination}
            onReadArticle={setActiveArticle}
            onOpen3DCamera={setActive3DCameraDestination}
            onShareArticle={handleShareArticle}
            selectedHighlightIds={selectedHighlightIds}
            onToggleHighlight={handleToggleHighlight}
            aiMatchPercentage={leadAiMatchPercentage}
          />
        )}

        {/* 3. Compact Inline Vibe Strip + Collapsible AI Drawer */}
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
            onReadArticle={setActiveArticle}
            onOpen3DCamera={setActive3DCameraDestination}
            onOpenTripDrawer={() => setIsTripDrawerOpen(true)}
            onResetAi={handleResetAi}
            isOpen={isAiPanelOpen}
            onOpenChange={setIsAiPanelOpen}
          />
        </div>

        {/* 4. Visual-First Photo Destination Grid */}
        <div ref={gridSectionRef}>
          <EditorialNewspaperGrid
            destinations={filteredDestinations}
            selectedDestinationIds={selectedDestinationIds}
            onToggleSelectDestination={handleToggleSelectDestination}
            onReadArticle={setActiveArticle}
            onOpen3DCamera={setActive3DCameraDestination}
            onShareArticle={handleShareArticle}
            selectedHighlightIds={selectedHighlightIds}
            onToggleHighlight={handleToggleHighlight}
            showAiMatchBadge={isAiFilterActive}
            onResetFilters={handleResetAllFilters}
            sectionTitle={sectionTitle}
          />
        </div>
      </FadeIn>

      {/* 5. Progressive-Disclosure Tabbed Detail Modal */}
      <DestinationArticleModal
        destination={activeArticle}
        isOpen={Boolean(activeArticle)}
        onClose={() => setActiveArticle(null)}
        isSelected={
          activeArticle ? selectedDestinationIds.includes(activeArticle.id) : false
        }
        onToggleSelect={handleToggleSelectDestination}
        selectedHighlightIds={selectedHighlightIds}
        onToggleHighlight={handleToggleHighlight}
        onSelectDestination={setActiveArticle}
        onShareArticle={handleShareArticle}
      />

      {/* 6. Interactive 360° Camera Modal */}
      <Destination3DCameraModal
        destination={active3DCameraDestination}
        isOpen={Boolean(active3DCameraDestination)}
        onClose={() => setActive3DCameraDestination(null)}
        isSelected={
          active3DCameraDestination
            ? selectedDestinationIds.includes(active3DCameraDestination.id)
            : false
        }
        onToggleSelect={handleToggleSelectDestination}
        selectedHighlightIds={selectedHighlightIds}
        onToggleHighlight={handleToggleHighlight}
      />

      {/* 7. Slim Floating Saved-Destinations Bar & Itinerary Drawer */}
      <TripClippingBar
        selectedDestinationIds={selectedDestinationIds}
        selectedHighlightIds={selectedHighlightIds}
        onRemoveDestination={handleRemoveDestination}
        onToggleSelectDestination={handleToggleSelectDestination}
        onClearAll={handleClearAllClippings}
        onReadArticle={setActiveArticle}
        onOpen3DCamera={setActive3DCameraDestination}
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
          <Spinner size="md" label="Đang tải trang Khám phá Việt Nam" />
        </div>
      }
    >
      <ExplorePageContent />
    </Suspense>
  );
}

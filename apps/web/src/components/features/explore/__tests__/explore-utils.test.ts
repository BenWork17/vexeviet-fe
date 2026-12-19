import { describe, expect, it } from 'vitest';
import {
  EXPLORE_DESTINATIONS,
  generateAiTripPlanFromSelection,
  matchDestinationsByAiPromptOrVibe,
} from '@/lib/data/explore-destinations';
import {
  formatCompactDuration,
  getConciseTagline,
  getShortDestinationName,
} from '../EditorialArticleCard';
import {
  buildArticleShareUrl,
  buildExploreSearchUrl,
  buildExploreTravelUrl,
  buildTripShareUrl,
  formatTripPlanForClipboard,
  getTodayIsoDate,
} from '../hooks/useExploreStorage';
import { formatAudioClock } from '../hooks/useSpeechNarration';

describe('Explore helpers & URL builders', () => {
  it('builds search URLs with origin, destination, today departureDate and passengers', () => {
    const url = buildExploreSearchUrl('Đà Lạt', 'TP. Hồ Chí Minh', 2);
    const parsed = new URL(`https://vexeviet.vn${url}`);

    expect(parsed.pathname).toBe('/search');
    expect(parsed.searchParams.get('origin')).toBe('TP. Hồ Chí Minh');
    expect(parsed.searchParams.get('destination')).toBe('Đà Lạt');
    expect(parsed.searchParams.get('departureDate')).toBe(getTodayIsoDate());
    expect(parsed.searchParams.get('passengers')).toBe('2');
  });

  it('builds travel planner URLs with origin, destination and departureDate', () => {
    const url = buildExploreTravelUrl('Quảng Ninh', 'Hà Nội');
    const parsed = new URL(`https://vexeviet.vn${url}`);

    expect(parsed.pathname).toBe('/travel');
    expect(parsed.searchParams.get('origin')).toBe('Hà Nội');
    expect(parsed.searchParams.get('destination')).toBe('Quảng Ninh');
    expect(parsed.searchParams.get('departureDate')).toBe(getTodayIsoDate());
  });

  it('builds shareable article and trip URLs', () => {
    const dest = EXPLORE_DESTINATIONS[0]!;
    expect(buildArticleShareUrl(dest)).toContain(`article=${encodeURIComponent(dest.slug)}`);

    const tripUrl = buildTripShareUrl([dest.id], [dest.highlights[0]!.id]);
    expect(tripUrl).toContain(`trip=${encodeURIComponent(dest.id)}`);
    expect(tripUrl).toContain(`spots=${encodeURIComponent(dest.highlights[0]!.id)}`);
  });

  it('formats clipped trip plan for clipboard with custom departure origin', () => {
    const first = EXPLORE_DESTINATIONS[0]!;
    const plan = generateAiTripPlanFromSelection([first.id], [first.highlights[0]!.id]);
    const text = formatTripPlanForClipboard(plan, 'Đà Nẵng');

    expect(text).toContain('[VeXeViet Discovery]');
    expect(text).toContain('Đà Nẵng');
    expect(text).toContain(first.displayLocation);
    expect(text).toContain(plan.totalEstimatedCostFormatted);
  });

  it('matches destinations by prompt and region cleanly', () => {
    const result = matchDestinationsByAiPromptOrVibe('Di sản phố cổ', ['culture'], 'Miền Trung');
    expect(result.matches.length).toBeGreaterThan(0);
    expect(result.matches.every((d) => d.region === 'Miền Trung')).toBe(true);
  });

  it('formats audio narration clock properly', () => {
    expect(formatAudioClock(0)).toBe('00:00');
    expect(formatAudioClock(75)).toBe('01:15');
    expect(formatAudioClock(-5)).toBe('00:00');
  });

  it('extracts concise visual-first card name, tagline and duration for all destinations', () => {
    for (const dest of EXPLORE_DESTINATIONS) {
      const shortName = getShortDestinationName(dest);
      const tagline = getConciseTagline(dest);
      const duration = formatCompactDuration(dest);

      expect(shortName.length).toBeGreaterThan(0);
      expect(shortName).not.toContain('•');
      expect(tagline.length).toBeGreaterThan(0);
      expect(duration).toContain('giờ');
    }
  });
});

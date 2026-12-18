import type { CityGuide, LocalTransportOption, PlaceCategory, PlaceDetails } from '../types';
import {
  NORTH_CITY_ALIASES,
  NORTH_CITY_GUIDES,
  NORTH_QUICK_CHIPS,
} from './regions/north-guides';
import {
  CENTRAL_CITY_ALIASES,
  CENTRAL_CITY_GUIDES,
  CENTRAL_PLACE_DETAILS,
  CENTRAL_QUICK_CHIPS,
} from './regions/central-guides';
import {
  SOUTH_CITY_ALIASES,
  SOUTH_CITY_GUIDES,
  SOUTH_QUICK_CHIPS,
} from './regions/south-guides';

export type VietnamRegionId = 'featured' | 'north' | 'central' | 'south';
export type DestinationRegion = 'north' | 'central' | 'south';

export interface QuickDestinationChip {
  id: string;
  label: string;
  guideKey: string;
  destination: string;
  provinceName: string;
  region: DestinationRegion;
  suggestedOrigin: string;
  accent: string;
  seasonTag: string;
  placeCount: number;
  aliases: string[];
}

export interface DestinationRegionMeta {
  id: VietnamRegionId;
  label: string;
  shortLabel: string;
  count: number;
}

/**
 * Unified Vietnam tourist destination guides across all 3 regions:
 * - Miền Bắc: 22 destinations (408 places — 6 flagships × 50)
 * - Miền Trung & Tây Nguyên: 19 destinations (476 places — 7 flagships × 50 + 2 × 25)
 * - Miền Nam & ĐBSCL: 18 destinations (310 places — 4 flagships × 50 + Côn Đảo × 20)
 * Total: 59 destinations, 1,194 curated real places with verified WGS84 coordinates.
 */
export const CITY_GUIDES: Record<string, CityGuide> = {
  ...NORTH_CITY_GUIDES,
  ...CENTRAL_CITY_GUIDES,
  ...SOUTH_CITY_GUIDES,
};

export const CITY_ALIASES: Array<{ guideKey: string; aliases: string[] }> = [
  ...NORTH_CITY_ALIASES,
  ...CENTRAL_CITY_ALIASES,
  ...SOUTH_CITY_ALIASES,
];

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

const ALIAS_LOOKUP_BY_GUIDE = new Map<string, string[]>(
  CITY_ALIASES.map((item) => [item.guideKey, item.aliases]),
);

function buildRegionDestinations(
  chips: Array<{
    id: string;
    label: string;
    destination: string;
    suggestedOrigin: string;
    accent: string;
    seasonTag: string;
  }>,
  guides: Record<string, CityGuide>,
  region: DestinationRegion,
): QuickDestinationChip[] {
  const guideKeys = Object.keys(guides);
  return chips.map((chip) => {
    const matchedKey =
      (guides[chip.label] ? chip.label : undefined) ??
      (guides[chip.destination] ? chip.destination : undefined) ??
      guideKeys.find((key) => {
        const g = guides[key];
        return (
          normalizeVi(key) === normalizeVi(chip.label) ||
          normalizeVi(key) === normalizeVi(chip.destination) ||
          (g?.provinceName && normalizeVi(g.provinceName) === normalizeVi(chip.destination))
        );
      }) ??
      chip.label;

    const guide = guides[matchedKey];
    const provinceName = guide?.provinceName || chip.destination || matchedKey;

    return {
      ...chip,
      guideKey: matchedKey,
      destination: matchedKey,
      provinceName,
      region,
      placeCount: guide?.places.length ?? 0,
      aliases: ALIAS_LOOKUP_BY_GUIDE.get(matchedKey) ?? [],
    };
  });
}

export const NORTH_DESTINATIONS = buildRegionDestinations(
  NORTH_QUICK_CHIPS,
  NORTH_CITY_GUIDES,
  'north',
);
export const CENTRAL_DESTINATIONS = buildRegionDestinations(
  CENTRAL_QUICK_CHIPS,
  CENTRAL_CITY_GUIDES,
  'central',
);
export const SOUTH_DESTINATIONS = buildRegionDestinations(
  SOUTH_QUICK_CHIPS,
  SOUTH_CITY_GUIDES,
  'south',
);

export const ALL_DESTINATIONS: QuickDestinationChip[] = [
  ...NORTH_DESTINATIONS,
  ...CENTRAL_DESTINATIONS,
  ...SOUTH_DESTINATIONS,
];

const FEATURED_DESTINATION_IDS = [
  'danang',
  'phuquoc',
  'dalat',
  'hanoi',
  'hcm',
  'hue',
  'hoian',
  'nhatrang',
  'halong',
  'sapa',
  'hagiang',
  'ninhbinh',
  'quynhon',
  'vungtau',
  'cantho',
  'quangbinh',
  'phanthiet',
  'haiphong',
] as const;

const DESTINATION_BY_ID = new Map(ALL_DESTINATIONS.map((item) => [item.id, item]));

export const QUICK_DESTINATIONS: QuickDestinationChip[] = FEATURED_DESTINATION_IDS.map((id) =>
  DESTINATION_BY_ID.get(id),
).filter((item): item is QuickDestinationChip => Boolean(item));

export const DESTINATION_REGIONS: DestinationRegionMeta[] = [
  {
    id: 'featured',
    label: 'Nổi bật',
    shortLabel: 'Nổi bật',
    count: QUICK_DESTINATIONS.length,
  },
  {
    id: 'north',
    label: 'Miền Bắc',
    shortLabel: 'Miền Bắc',
    count: NORTH_DESTINATIONS.length,
  },
  {
    id: 'central',
    label: 'Miền Trung & Tây Nguyên',
    shortLabel: 'Miền Trung & TN',
    count: CENTRAL_DESTINATIONS.length,
  },
  {
    id: 'south',
    label: 'Miền Nam & ĐBSCL',
    shortLabel: 'Miền Nam',
    count: SOUTH_DESTINATIONS.length,
  },
];

export const TOTAL_TOURISM_PLACES = Object.values(CITY_GUIDES).reduce(
  (sum, guide) => sum + guide.places.length,
  0,
);

export function getDestinationsByRegion(region: VietnamRegionId): QuickDestinationChip[] {
  if (region === 'north') return NORTH_DESTINATIONS;
  if (region === 'central') return CENTRAL_DESTINATIONS;
  if (region === 'south') return SOUTH_DESTINATIONS;
  return QUICK_DESTINATIONS;
}

export function searchDestinations(query: string): QuickDestinationChip[] {
  const normalized = normalizeVi(query);
  if (!normalized) return ALL_DESTINATIONS;

  return ALL_DESTINATIONS.filter((dest) => {
    const labelNorm = normalizeVi(dest.label);
    const keyNorm = normalizeVi(dest.guideKey);
    const provinceNorm = normalizeVi(dest.provinceName);
    const seasonNorm = normalizeVi(dest.seasonTag);

    if (
      labelNorm.includes(normalized) ||
      keyNorm.includes(normalized) ||
      provinceNorm.includes(normalized) ||
      seasonNorm.includes(normalized)
    ) {
      return true;
    }

    return dest.aliases.some((alias) => {
      const aliasNorm = normalizeVi(alias);
      return aliasNorm.includes(normalized) || normalized.includes(aliasNorm);
    });
  });
}

export const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  landmark: 'Danh thắng',
  beach: 'Biển & Vịnh',
  food: 'Ẩm thực',
  culture: 'Văn hóa',
  nature: 'Thiên nhiên',
};

export const CITY_TRANSPORT_OPTIONS: LocalTransportOption[] = [
  { id: 'walk', label: 'Đi bộ', price: 0, note: 'Phù hợp các điểm gần nhau, tiết kiệm chi phí.' },
  { id: 'motorbike', label: 'Xe máy', price: 0, note: 'Linh hoạt nhất cho lịch trình nội đô.' },
  { id: 'car4', label: 'Ô tô 4 chỗ', price: 0, note: 'Thoải mái cho nhóm nhỏ hoặc gia đình.' },
  { id: 'car7', label: 'Ô tô 7 chỗ', price: 0, note: 'Thoải mái cho nhóm lớn hơn hoặc gia đình.' },
  { id: 'bus', label: 'Xe buýt', price: 0, note: 'Tiết kiệm, phù hợp tuyến phổ biến trong thành phố.' },
];

export const PLACE_DETAILS: Record<string, PlaceDetails> = {
  ...CENTRAL_PLACE_DETAILS,
};

export function resolveCityKey(destination: string): string | null {
  const normalized = normalizeVi(destination || '');
  if (!normalized) return null;

  const keys = Object.keys(CITY_GUIDES);

  // 1. Exact key or exact alias match first (avoids partial substring collisions)
  const exactKey = keys.find((city) => normalizeVi(city) === normalized);
  if (exactKey) return exactKey;

  const exactAlias = CITY_ALIASES.find(({ aliases }) =>
    aliases.some((alias) => normalizeVi(alias) === normalized),
  );
  if (exactAlias && CITY_GUIDES[exactAlias.guideKey]) {
    return exactAlias.guideKey;
  }

  // 2. Exact provinceName match (e.g. "Lâm Đồng" -> "Đà Lạt", "Kiên Giang" -> "Phú Quốc")
  const exactProvince = keys.find((city) => {
    const prov = CITY_GUIDES[city]?.provinceName;
    return prov ? normalizeVi(prov) === normalized : false;
  });
  if (exactProvince) return exactProvince;

  // 3. Longest alias substring match
  let bestMatch: { key: string; score: number } | null = null;
  for (const { guideKey, aliases } of CITY_ALIASES) {
    if (!CITY_GUIDES[guideKey]) continue;
    for (const rawAlias of aliases) {
      const alias = normalizeVi(rawAlias);
      if (alias.length < 3) continue;
      if (normalized.includes(alias) || alias.includes(normalized)) {
        const score = Math.min(alias.length, normalized.length);
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { key: guideKey, score };
        }
      }
    }
  }
  if (bestMatch) return bestMatch.key;

  // 4. Direct partial match against guide key
  const partialKey = keys.find((city) => {
    const cityNorm = normalizeVi(city);
    return normalized.includes(cityNorm) || cityNorm.includes(normalized);
  });
  return partialKey ?? null;
}

export function resolveCityGuide(destination: string): CityGuide {
  const key = resolveCityKey(destination);
  if (key && CITY_GUIDES[key]) {
    return CITY_GUIDES[key]!;
  }

  return {
    center: destination || 'Thành phố đã chọn',
    provinceName: destination || undefined,
    tagline: 'Khám phá địa điểm nổi bật và tự do sắp xếp lịch trình trên bản đồ',
    bestSeason: 'Quanh năm',
    avgTemp: '24–30°C',
    accentColor: '#F97316',
    startPoint: { name: 'Điểm xuất phát trung tâm', lat: 16.0544, lng: 108.2022 },
    places: [
      { id: 'center', name: 'Trung tâm thành phố', category: 'landmark', description: 'Điểm bắt đầu thuận tiện cho lịch trình.', cost: 0, durationHours: 1, bestTime: '09:00', lat: 16.0544, lng: 108.2022 },
      { id: 'local-food', name: 'Nhà hàng địa phương', category: 'food', description: 'Bữa ăn đặc sản theo vùng.', cost: 180000, durationHours: 1.5, bestTime: '18:00', lat: 16.062, lng: 108.22 },
      { id: 'viewpoint', name: 'Điểm ngắm cảnh', category: 'nature', description: 'Điểm tham quan dễ kết hợp trong ngày.', cost: 100000, durationHours: 2, bestTime: '15:00', lat: 16.075, lng: 108.21 },
    ],
    localTransport: [
      { label: 'Taxi/Grab', price: 300000, note: 'Linh hoạt nhất khi chưa có lịch cố định.' },
      { label: 'Thuê xe máy', price: 170000, note: 'Tiết kiệm cho nhóm nhỏ.' },
      { label: 'Xe riêng theo ngày', price: 850000, note: 'Phù hợp gia đình hoặc nhiều hành lý.' },
    ],
  };
}

/**
 * Resolves the canonical VeXeViet booking province name for `/search` and bus route queries
 * (e.g. "Phú Quốc" -> "Kiên Giang", "Đà Lạt" -> "Lâm Đồng", "Huế" -> "Thừa Thiên Huế").
 */
export function resolveBusProvinceName(destination: string): string {
  const key = resolveCityKey(destination);
  if (key && CITY_GUIDES[key]?.provinceName) {
    return CITY_GUIDES[key]!.provinceName!;
  }
  return destination;
}

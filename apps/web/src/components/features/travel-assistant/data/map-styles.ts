import type { StyleSpecification } from 'maplibre-gl';
import type { PlaceCategory } from '../types';

export type MapStyleId = 'vivid' | 'terrain' | 'satellite';

export interface MapBasemapOption {
  id: MapStyleId;
  label: string;
  shortLabel: string;
  description: string;
  style: string | StyleSpecification;
  fallbackStyle?: string | StyleSpecification;
  isDarkBackdrop?: boolean;
}

/**
 * Reliable public, zero-API-key colorful basemaps verified live:
 * - OpenFreeMap Liberty: full-color vector tiles (blue oceans, lush green parks,
 *   warm golden motorways, 3D buildings on tilt, CORS *, no key required).
 * - CARTO Voyager GL: colorful editorial vector fallback if OpenFreeMap fails.
 * - Esri World Topo Map: vibrant shaded relief + terrain topography raster.
 * - Esri World Imagery + World Boundaries & Places overlay: crisp satellite + labels.
 */
export const OPENFREEMAP_LIBERTY_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
export const CARTO_VOYAGER_STYLE = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json';

export const ESRI_TERRAIN_STYLE: StyleSpecification = {
  version: 8,
  name: 'VeXeViet Colorful Terrain',
  sources: {
    'esri-world-topo': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Tiles © Esri — Esri, HERE, Garmin, OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'esri-world-topo-layer',
      type: 'raster',
      source: 'esri-world-topo',
      paint: {
        'raster-saturation': 0.14,
        'raster-contrast': 0.06,
      },
    },
  ],
};

export const ESRI_SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  name: 'VeXeViet Satellite Hybrid',
  sources: {
    'esri-world-imagery': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
    },
    'esri-reference-labels': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Labels © Esri',
    },
  },
  layers: [
    {
      id: 'esri-world-imagery-layer',
      type: 'raster',
      source: 'esri-world-imagery',
      paint: {
        'raster-saturation': 0.1,
        'raster-brightness-min': 0.04,
      },
    },
    {
      id: 'esri-reference-labels-layer',
      type: 'raster',
      source: 'esri-reference-labels',
      paint: {
        'raster-opacity': 0.92,
      },
    },
  ],
};

export const MAP_BASEMAP_OPTIONS: MapBasemapOption[] = [
  {
    id: 'vivid',
    label: 'Sống động 3D',
    shortLabel: 'Sống động',
    description: 'Bản đồ màu vector sắc nét kèm tòa nhà 3D và chữ Việt chuẩn',
    style: OPENFREEMAP_LIBERTY_STYLE,
    fallbackStyle: CARTO_VOYAGER_STYLE,
    isDarkBackdrop: false,
  },
  {
    id: 'terrain',
    label: 'Địa hình màu',
    shortLabel: 'Địa hình',
    description: 'Nổi bật địa hình núi non, sông biển và đường đèo',
    style: ESRI_TERRAIN_STYLE,
    fallbackStyle: CARTO_VOYAGER_STYLE,
    isDarkBackdrop: false,
  },
  {
    id: 'satellite',
    label: 'Vệ tinh thực tế',
    shortLabel: 'Vệ tinh',
    description: 'Ảnh vệ tinh độ phân giải cao kèm tên địa danh',
    style: ESRI_SATELLITE_STYLE,
    fallbackStyle: ESRI_TERRAIN_STYLE,
    isDarkBackdrop: true,
  },
];

export interface CategoryTheme {
  id: PlaceCategory;
  label: string;
  shortLabel: string;
  color: string;
  softBg: string;
  softBorder: string;
  textColor: string;
  gradient: string;
}

export const CATEGORY_THEMES: Record<PlaceCategory, CategoryTheme> = {
  landmark: {
    id: 'landmark',
    label: 'Check-in & Danh thắng',
    shortLabel: 'Danh thắng',
    color: '#E11D48',
    softBg: '#FFF1F2',
    softBorder: '#FECDD3',
    textColor: '#BE123C',
    gradient: 'linear-gradient(135deg, #FB7185 0%, #E11D48 100%)',
  },
  beach: {
    id: 'beach',
    label: 'Biển & Vịnh',
    shortLabel: 'Biển',
    color: '#0284C7',
    softBg: '#F0F9FF',
    softBorder: '#BAE6FD',
    textColor: '#0369A1',
    gradient: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)',
  },
  food: {
    id: 'food',
    label: 'Ẩm thực địa phương',
    shortLabel: 'Ẩm thực',
    color: '#D97706',
    softBg: '#FFFBEB',
    softBorder: '#FDE68A',
    textColor: '#B45309',
    gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
  },
  culture: {
    id: 'culture',
    label: 'Văn hóa & Di sản',
    shortLabel: 'Văn hóa',
    color: '#7C3AED',
    softBg: '#F5F3FF',
    softBorder: '#DDD6FE',
    textColor: '#6D28D9',
    gradient: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
  },
  nature: {
    id: 'nature',
    label: 'Thiên nhiên & Núi rừng',
    shortLabel: 'Thiên nhiên',
    color: '#059669',
    softBg: '#ECFDF5',
    softBorder: '#A7F3D0',
    textColor: '#047857',
    gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
  },
};

export const CATEGORY_ORDER: PlaceCategory[] = [
  'landmark',
  'beach',
  'food',
  'culture',
  'nature',
];

export function getBasemapById(id: MapStyleId): MapBasemapOption {
  return MAP_BASEMAP_OPTIONS.find((item) => item.id === id) ?? MAP_BASEMAP_OPTIONS[0]!;
}

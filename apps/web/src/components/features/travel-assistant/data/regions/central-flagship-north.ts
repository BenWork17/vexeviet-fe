import type { CityGuide } from '../../types';
import { DANANG_GUIDE } from './central-danang';
import { HUE_GUIDE } from './central-hue';
import { HOIAN_GUIDE } from './central-hoian';
import { QUANGBINH_GUIDE } from './central-quangbinh';

/**
 * Miền Trung flagship hubs (Bắc & Trung Trung Bộ):
 * Đà Nẵng (50), Huế (50), Hội An (50), Quảng Bình (25) — 175 địa điểm.
 */
export const CENTRAL_FLAGSHIP_NORTH_GUIDES: Record<string, CityGuide> = {
  'Đà Nẵng': DANANG_GUIDE,
  'Huế': HUE_GUIDE,
  'Hội An': HOIAN_GUIDE,
  'Quảng Bình': QUANGBINH_GUIDE,
};

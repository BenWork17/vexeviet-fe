import type { CityGuide } from '../../types';
import { SOUTH_HCM_GUIDE } from './south-hcm';
import { SOUTH_PHUQUOC_GUIDE } from './south-phuquoc';
import { SOUTH_VUNGTAU_GUIDE } from './south-vungtau';
import { SOUTH_CANTHO_GUIDE } from './south-cantho';
import { SOUTH_CONDAO_GUIDE } from './south-condao';

/**
 * 5 Flagship Southern Vietnam & Mekong Delta hubs (220 total places):
 * - Hồ Chí Minh (50), Phú Quốc (50), Vũng Tàu (50), Cần Thơ (50), Côn Đảo (20)
 */
export const SOUTH_FLAGSHIP_GUIDES: Record<string, CityGuide> = {
  'Hồ Chí Minh': SOUTH_HCM_GUIDE,
  'Phú Quốc': SOUTH_PHUQUOC_GUIDE,
  'Vũng Tàu': SOUTH_VUNGTAU_GUIDE,
  'Cần Thơ': SOUTH_CANTHO_GUIDE,
  'Côn Đảo': SOUTH_CONDAO_GUIDE,
};

import type { CityGuide } from '../../types';
import { CENTRAL_DALAT_GUIDE } from './central-dalat';
import { CENTRAL_NHATRANG_GUIDE } from './central-nhatrang';
import { CENTRAL_PHANTHIET_GUIDE } from './central-phanthiet';
import { CENTRAL_PHUYEN_GUIDE } from './central-phuyen';
import { CENTRAL_QUYNHON_GUIDE } from './central-quynhon';

/**
 * Miền Trung & Tây Nguyên flagship hubs (Nam Trung Bộ & Đà Lạt):
 * Đà Lạt (50), Nha Trang (50), Quy Nhơn (50), Phú Yên (25), Phan Thiết - Mũi Né (50) — 225 địa điểm.
 */
export const CENTRAL_FLAGSHIP_SOUTH_GUIDES: Record<string, CityGuide> = {
  'Đà Lạt': CENTRAL_DALAT_GUIDE,
  'Nha Trang': CENTRAL_NHATRANG_GUIDE,
  'Quy Nhơn': CENTRAL_QUYNHON_GUIDE,
  'Phú Yên': CENTRAL_PHUYEN_GUIDE,
  'Phan Thiết - Mũi Né': CENTRAL_PHANTHIET_GUIDE,
};

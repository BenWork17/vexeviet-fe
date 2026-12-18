import type { CityGuide } from '../../types';
import { HANOI_GUIDE } from './north-hanoi';
import { HALONG_GUIDE } from './north-halong';
import { SAPA_GUIDE } from './north-sapa';
import { NINHBINH_GUIDE } from './north-ninhbinh';
import { HAGIANG_GUIDE } from './north-hagiang';
import { HAIPHONG_GUIDE } from './north-haiphong';

export const NORTH_FLAGSHIP_GUIDES: Record<string, CityGuide> = {
  'Hà Nội': HANOI_GUIDE,
  'Hạ Long': HALONG_GUIDE,
  'Sa Pa': SAPA_GUIDE,
  'Ninh Bình': NINHBINH_GUIDE,
  'Hà Giang': HAGIANG_GUIDE,
  'Hải Phòng': HAIPHONG_GUIDE,
};

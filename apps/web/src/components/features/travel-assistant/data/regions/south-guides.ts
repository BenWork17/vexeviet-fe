import type { CityGuide } from '../../types';
import { SOUTH_FLAGSHIP_GUIDES } from './south-flagship';
import { SOUTH_SOUTHEAST_GUIDES } from './south-southeast';
import { SOUTH_MEKONG_GUIDES } from './south-mekong';

export interface SouthCityAlias {
  guideKey: string;
  aliases: string[];
}

export interface SouthQuickChip {
  id: string;
  label: string;
  destination: string;
  suggestedOrigin: string;
  accent: string;
  seasonTag: string;
}

/**
 * Comprehensive Southern Vietnam & Mekong Delta tourist guides (18 destinations, 310 places):
 * - 5 Flagship hubs (220): Hồ Chí Minh (50), Phú Quốc (50), Vũng Tàu (50), Cần Thơ (50), Côn Đảo (20)
 * - 4 Southeast & West Sea hubs (26): Tây Ninh (7), Đồng Nai (7), Bình Phước (6), Hà Tiên (6)
 * - 9 Mekong Delta provinces (64): Tiền Giang (7), Bến Tre (7), Đồng Tháp (7), An Giang (8),
 *   Vĩnh Long (7), Trà Vinh (7), Sóc Trăng (7), Bạc Liêu (7), Cà Mau (7)
 *
 * Purely industrial/transit Southern provinces intentionally omitted:
 * Bình Dương, Long An, Hậu Giang.
 */
export const SOUTH_CITY_GUIDES: Record<string, CityGuide> = {
  ...SOUTH_FLAGSHIP_GUIDES,
  ...SOUTH_SOUTHEAST_GUIDES,
  ...SOUTH_MEKONG_GUIDES,
};

export const SOUTH_CITY_ALIASES: SouthCityAlias[] = [
  { guideKey: 'Hồ Chí Minh', aliases: ['ho chi minh', 'sai gon', 'saigon', 'tp hcm', 'tphcm', 'tp.hcm', 'hcm'] },
  { guideKey: 'Phú Quốc', aliases: ['phu quoc', 'phuquoc', 'kien giang', 'rach gia', 'dao ngoc'] },
  { guideKey: 'Côn Đảo', aliases: ['con dao', 'condao', 'con son'] },
  { guideKey: 'Vũng Tàu', aliases: ['vung tau', 'vungtau', 'ba ria - vung tau', 'ba ria vung tau', 'ba ria', 'ho tram', 'long hai'] },
  { guideKey: 'Cần Thơ', aliases: ['can tho', 'cantho', 'tay do', 'cai rang'] },
  { guideKey: 'Hà Tiên', aliases: ['ha tien', 'hatien', 'nam du', 'mui nai'] },
  { guideKey: 'Tây Ninh', aliases: ['tay ninh', 'tayninh', 'nui ba den'] },
  { guideKey: 'Đồng Nai', aliases: ['dong nai', 'dongnai', 'bien hoa', 'cat tien'] },
  { guideKey: 'Bình Phước', aliases: ['binh phuoc', 'binhphuoc', 'dong xoai', 'bu gia map'] },
  { guideKey: 'Tiền Giang', aliases: ['tien giang', 'tiengiang', 'my tho', 'cai be'] },
  { guideKey: 'Bến Tre', aliases: ['ben tre', 'bentre', 'xu dua', 'con phung'] },
  { guideKey: 'Đồng Tháp', aliases: ['dong thap', 'dongthap', 'cao lanh', 'sa dec', 'tram chim'] },
  { guideKey: 'An Giang', aliases: ['an giang', 'angiang', 'long xuyen', 'chau doc', 'tra su', 'tri ton'] },
  { guideKey: 'Vĩnh Long', aliases: ['vinh long', 'vinhlong', 'mang thit', 'an binh'] },
  { guideKey: 'Trà Vinh', aliases: ['tra vinh', 'travinh', 'ao ba om'] },
  { guideKey: 'Sóc Trăng', aliases: ['soc trang', 'soctrang', 'nga nam'] },
  { guideKey: 'Bạc Liêu', aliases: ['bac lieu', 'baclieu'] },
  { guideKey: 'Cà Mau', aliases: ['ca mau', 'camau', 'dat mui', 'u minh'] },
];

export const SOUTH_QUICK_CHIPS: SouthQuickChip[] = [
  { id: 'hcm', label: 'TP.HCM', destination: 'Hồ Chí Minh', suggestedOrigin: 'Cần Thơ', accent: '#F97316', seasonTag: 'Nhịp sống sôi động' },
  { id: 'phuquoc', label: 'Phú Quốc', destination: 'Phú Quốc', suggestedOrigin: 'Hồ Chí Minh', accent: '#0284C7', seasonTag: 'Đảo Ngọc & Hoàng hôn' },
  { id: 'vungtau', label: 'Vũng Tàu', destination: 'Vũng Tàu', suggestedOrigin: 'Hồ Chí Minh', accent: '#0EA5E9', seasonTag: 'Biển xanh & Hồ Tràm' },
  { id: 'cantho', label: 'Cần Thơ', destination: 'Cần Thơ', suggestedOrigin: 'Hồ Chí Minh', accent: '#0D9488', seasonTag: 'Chợ nổi Cái Răng' },
  { id: 'condao', label: 'Côn Đảo', destination: 'Côn Đảo', suggestedOrigin: 'Hồ Chí Minh', accent: '#0369A1', seasonTag: 'Biển hoang sơ & Di tích' },
  { id: 'angiang', label: 'An Giang', destination: 'An Giang', suggestedOrigin: 'Hồ Chí Minh', accent: '#0D9488', seasonTag: 'Trà Sư & Thất Sơn' },
  { id: 'tayninh', label: 'Tây Ninh', destination: 'Tây Ninh', suggestedOrigin: 'Hồ Chí Minh', accent: '#D97706', seasonTag: 'Núi Bà Đen săn mây' },
  { id: 'bentre', label: 'Bến Tre', destination: 'Bến Tre', suggestedOrigin: 'Hồ Chí Minh', accent: '#10B981', seasonTag: 'Xứ dừa sông nước' },
  { id: 'dongthap', label: 'Đồng Tháp', destination: 'Đồng Tháp', suggestedOrigin: 'Hồ Chí Minh', accent: '#EC4899', seasonTag: 'Làng hoa Sa Đéc & Sen' },
  { id: 'camau', label: 'Cà Mau', destination: 'Cà Mau', suggestedOrigin: 'Hồ Chí Minh', accent: '#047857', seasonTag: 'Cực Nam Tổ quốc' },
  { id: 'tiengiang', label: 'Tiền Giang', destination: 'Tiền Giang', suggestedOrigin: 'Hồ Chí Minh', accent: '#16A34A', seasonTag: 'Cù lao & Hủ tiếu Mỹ Tho' },
  { id: 'dongnai', label: 'Đồng Nai', destination: 'Đồng Nai', suggestedOrigin: 'Hồ Chí Minh', accent: '#059669', seasonTag: 'Rừng Cát Tiên & Trị An' },
  { id: 'baclieu', label: 'Bạc Liêu', destination: 'Bạc Liêu', suggestedOrigin: 'Hồ Chí Minh', accent: '#2563EB', seasonTag: 'Điện gió & Đờn ca' },
  { id: 'soctrang', label: 'Sóc Trăng', destination: 'Sóc Trăng', suggestedOrigin: 'Hồ Chí Minh', accent: '#9333EA', seasonTag: 'Chùa Khmer & Bánh pía' },
  { id: 'travinh', label: 'Trà Vinh', destination: 'Trà Vinh', suggestedOrigin: 'Hồ Chí Minh', accent: '#CA8A04', seasonTag: 'Ao Bà Om & Chùa cổ' },
  { id: 'vinhlong', label: 'Vĩnh Long', destination: 'Vĩnh Long', suggestedOrigin: 'Hồ Chí Minh', accent: '#EA580C', seasonTag: 'Lò gạch đỏ & Miệt vườn' },
  { id: 'hatien', label: 'Hà Tiên', destination: 'Hà Tiên', suggestedOrigin: 'Hồ Chí Minh', accent: '#0891B2', seasonTag: 'Mũi Nai & Đảo Nam Du' },
  { id: 'binhphuoc', label: 'Bình Phước', destination: 'Bình Phước', suggestedOrigin: 'Hồ Chí Minh', accent: '#15803D', seasonTag: 'Bù Gia Mập & Bù Lạch' },
];

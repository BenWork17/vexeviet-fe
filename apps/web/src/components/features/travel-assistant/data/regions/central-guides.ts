import type { CityGuide } from '../../types';
import { CENTRAL_FLAGSHIP_NORTH_GUIDES } from './central-flagship-north';
import { CENTRAL_FLAGSHIP_SOUTH_GUIDES } from './central-flagship-south';
import { CENTRAL_COAST_GUIDES } from './central-coast';
import { CENTRAL_HIGHLANDS_GUIDES } from './central-highlands';
import { CENTRAL_PLACE_DETAILS } from './central-details';

export interface CentralCityAlias {
  guideKey: string;
  aliases: string[];
}

export interface CentralQuickChip {
  id: string;
  label: string;
  destination: string;
  suggestedOrigin: string;
  accent: string;
  seasonTag: string;
}

/**
 * Toàn bộ 19 tỉnh/thành du lịch Miền Trung & Tây Nguyên (189 địa điểm thực tế).
 */
export const CENTRAL_CITY_GUIDES: Record<string, CityGuide> = {
  ...CENTRAL_FLAGSHIP_NORTH_GUIDES,
  ...CENTRAL_FLAGSHIP_SOUTH_GUIDES,
  ...CENTRAL_COAST_GUIDES,
  ...CENTRAL_HIGHLANDS_GUIDES,
};

/**
 * Alias chuẩn ASCII không dấu hỗ trợ tra cứu theo tên tỉnh, thành phố và điểm du lịch nổi tiếng.
 * Tránh các chuỗi ngắn gây trùng khớp chéo liên vùng (vd: không dùng 'vinh' đơn lẻ).
 */
export const CENTRAL_CITY_ALIASES: CentralCityAlias[] = [
  { guideKey: 'Đà Nẵng', aliases: ['da nang', 'danang', 'ba na', 'son tra'] },
  { guideKey: 'Huế', aliases: ['hue', 'thua thien hue', 'lang co', 'co do hue'] },
  { guideKey: 'Hội An', aliases: ['hoi an', 'hoian', 'quang nam', 'cu lao cham', 'my son'] },
  { guideKey: 'Đà Lạt', aliases: ['da lat', 'dalat', 'lam dong', 'langbiang', 'cau dat'] },
  { guideKey: 'Nha Trang', aliases: ['nha trang', 'nhatrang', 'khanh hoa', 'cam ranh', 'ninh van'] },
  { guideKey: 'Quảng Bình', aliases: ['quang binh', 'dong hoi', 'phong nha', 'nhat le'] },
  { guideKey: 'Quy Nhơn', aliases: ['quy nhon', 'quynhon', 'qui nhon', 'binh dinh', 'ky co', 'eo gio'] },
  { guideKey: 'Phú Yên', aliases: ['phu yen', 'tuy hoa', 'ghenh da dia', 'mui dien'] },
  { guideKey: 'Phan Thiết - Mũi Né', aliases: ['phan thiet', 'mui ne', 'muine', 'binh thuan', 'dao phu quy', 'bau trang'] },
  { guideKey: 'Thanh Hóa', aliases: ['thanh hoa', 'sam son', 'pu luong', 'hai tien'] },
  { guideKey: 'Nghệ An', aliases: ['nghe an', 'cua lo', 'tp vinh', 'vinh nghe an', 'pu mat'] },
  { guideKey: 'Hà Tĩnh', aliases: ['ha tinh', 'thien cam', 'vung ang'] },
  { guideKey: 'Quảng Trị', aliases: ['quang tri', 'dong ha', 'vinh moc', 'con co', 'cua tung'] },
  { guideKey: 'Quảng Ngãi', aliases: ['quang ngai', 'ly son', 'dao ly son'] },
  { guideKey: 'Ninh Thuận', aliases: ['ninh thuan', 'phan rang', 'vinh hy', 'hang rai'] },
  { guideKey: 'Kon Tum', aliases: ['kon tum', 'kontum', 'mang den'] },
  { guideKey: 'Gia Lai', aliases: ['gia lai', 'pleiku', 'chu dang ya'] },
  { guideKey: 'Đắk Lắk', aliases: ['dak lak', 'daklak', 'dac lac', 'buon ma thuot', 'ban me thuot', 'buon don'] },
  { guideKey: 'Đắk Nông', aliases: ['dak nong', 'daknong', 'gia nghia', 'ta dung', 'chu bluk'] },
];

/**
 * Quick-select destination chips (9 flagship hubs trước, tiếp theo 10 tỉnh Miền Trung & Tây Nguyên).
 */
export const CENTRAL_QUICK_CHIPS: CentralQuickChip[] = [
  { id: 'danang', label: 'Đà Nẵng', destination: 'Đà Nẵng', suggestedOrigin: 'Thừa Thiên Huế', accent: '#0284C7', seasonTag: 'Biển & Cầu Rồng' },
  { id: 'hue', label: 'Huế', destination: 'Thừa Thiên Huế', suggestedOrigin: 'Đà Nẵng', accent: '#7C3AED', seasonTag: 'Di sản Cố đô' },
  { id: 'hoian', label: 'Hội An', destination: 'Quảng Nam', suggestedOrigin: 'Đà Nẵng', accent: '#D97706', seasonTag: 'Phố cổ đèn lồng' },
  { id: 'dalat', label: 'Đà Lạt', destination: 'Lâm Đồng', suggestedOrigin: 'Hồ Chí Minh', accent: '#059669', seasonTag: 'Săn mây & Thông reo' },
  { id: 'nhatrang', label: 'Nha Trang', destination: 'Khánh Hòa', suggestedOrigin: 'Hồ Chí Minh', accent: '#0EA5E9', seasonTag: 'Vịnh biển xanh' },
  { id: 'quangbinh', label: 'Quảng Bình', destination: 'Quảng Bình', suggestedOrigin: 'Thừa Thiên Huế', accent: '#0D9488', seasonTag: 'Kỳ quan hang động' },
  { id: 'quynhon', label: 'Quy Nhơn', destination: 'Bình Định', suggestedOrigin: 'Đà Nẵng', accent: '#0284C7', seasonTag: 'Kỳ Co & Eo Gió' },
  { id: 'phuyen', label: 'Phú Yên', destination: 'Phú Yên', suggestedOrigin: 'Bình Định', accent: '#0EA5E9', seasonTag: 'Ghềnh Đá Đĩa' },
  { id: 'phanthiet', label: 'Phan Thiết - Mũi Né', destination: 'Bình Thuận', suggestedOrigin: 'Hồ Chí Minh', accent: '#F97316', seasonTag: 'Đồi cát & Biển nắng' },
  { id: 'thanhhoa', label: 'Thanh Hóa', destination: 'Thanh Hóa', suggestedOrigin: 'Hà Nội', accent: '#0284C7', seasonTag: 'Sầm Sơn & Pù Luông' },
  { id: 'nghean', label: 'Nghệ An', destination: 'Nghệ An', suggestedOrigin: 'Hà Nội', accent: '#059669', seasonTag: 'Làng Sen & Cửa Lò' },
  { id: 'hatinh', label: 'Hà Tĩnh', destination: 'Hà Tĩnh', suggestedOrigin: 'Nghệ An', accent: '#0D9488', seasonTag: 'Biển Thiên Cầm' },
  { id: 'quangtri', label: 'Quảng Trị', destination: 'Quảng Trị', suggestedOrigin: 'Thừa Thiên Huế', accent: '#E11D48', seasonTag: 'Ký ức & Đảo Cồn Cỏ' },
  { id: 'quangngai', label: 'Quảng Ngãi', destination: 'Quảng Ngãi', suggestedOrigin: 'Đà Nẵng', accent: '#0284C7', seasonTag: 'Đảo núi lửa Lý Sơn' },
  { id: 'ninhthuan', label: 'Ninh Thuận', destination: 'Ninh Thuận', suggestedOrigin: 'Khánh Hòa', accent: '#D97706', seasonTag: 'Vĩnh Hy & Vườn nho' },
  { id: 'kontum', label: 'Kon Tum', destination: 'Kon Tum', suggestedOrigin: 'Đà Nẵng', accent: '#059669', seasonTag: 'Rừng thông Măng Đen' },
  { id: 'gialai', label: 'Gia Lai', destination: 'Gia Lai', suggestedOrigin: 'Đà Nẵng', accent: '#0D9488', seasonTag: 'Biển Hồ & Chư Đăng Ya' },
  { id: 'daklak', label: 'Đắk Lắk', destination: 'Đắk Lắk', suggestedOrigin: 'Hồ Chí Minh', accent: '#92400E', seasonTag: 'Thủ phủ cà phê' },
  { id: 'daknong', label: 'Đắk Nông', destination: 'Đắk Nông', suggestedOrigin: 'Hồ Chí Minh', accent: '#059669', seasonTag: 'Hồ Tà Đùng & Hang đá' },
];

export { CENTRAL_PLACE_DETAILS };

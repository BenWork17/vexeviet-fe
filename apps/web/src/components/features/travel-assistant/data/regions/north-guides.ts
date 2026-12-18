import type { CityGuide } from '../../types';
import { NORTH_FLAGSHIP_GUIDES } from './north-flagship';
import { NORTH_PROVINCE_GUIDES } from './north-provinces';

export interface NorthCityAlias {
  guideKey: string;
  aliases: string[];
}

export interface NorthQuickChip {
  id: string;
  label: string;
  destination: string;
  suggestedOrigin: string;
  accent: string;
  seasonTag: string;
}

export const NORTH_CITY_GUIDES: Record<string, CityGuide> = {
  ...NORTH_FLAGSHIP_GUIDES,
  ...NORTH_PROVINCE_GUIDES,
};

export const NORTH_CITY_ALIASES: NorthCityAlias[] = [
  { guideKey: 'Hà Nội', aliases: ['ha noi', 'hanoi', 'hoan kiem', 'thu do'] },
  { guideKey: 'Hạ Long', aliases: ['ha long', 'halong', 'quang ninh', 'quangninh', 'bai chay', 'dao co to', 'vinh ha long'] },
  { guideKey: 'Sa Pa', aliases: ['sa pa', 'sapa', 'lao cai', 'laocai', 'fansipan', 'bac ha'] },
  { guideKey: 'Ninh Bình', aliases: ['ninh binh', 'ninhbinh', 'trang an', 'tam coc', 'hoa lu', 'bai dinh'] },
  { guideKey: 'Hà Giang', aliases: ['ha giang', 'hagiang', 'dong van', 'meo vac', 'lung cu', 'hoang su phi'] },
  { guideKey: 'Hải Phòng', aliases: ['hai phong', 'haiphong', 'cat ba', 'do son', 'vinh lan ha'] },
  { guideKey: 'Cao Bằng', aliases: ['cao bang', 'caobang', 'ban gioc', 'pac bo'] },
  { guideKey: 'Sơn La', aliases: ['son la', 'sonla', 'moc chau', 'ta xua'] },
  { guideKey: 'Hòa Bình', aliases: ['hoa binh', 'hoabinh', 'mai chau', 'kim boi', 'thung nai'] },
  { guideKey: 'Yên Bái', aliases: ['yen bai', 'yenbai', 'mu cang chai', 'tram tau', 'suoi giang'] },
  { guideKey: 'Lạng Sơn', aliases: ['lang son', 'langson', 'mau son', 'bac son'] },
  { guideKey: 'Điện Biên', aliases: ['dien bien', 'dienbien', 'dien bien phu', 'a pa chai'] },
  { guideKey: 'Lai Châu', aliases: ['lai chau', 'laichau', 'sin ho', 'sin suoi ho', 'pu ta leng'] },
  { guideKey: 'Bắc Kạn', aliases: ['bac kan', 'backan', 'bac can', 'ho ba be'] },
  { guideKey: 'Tuyên Quang', aliases: ['tuyen quang', 'tuyenquang', 'na hang', 'tan trao'] },
  { guideKey: 'Thái Nguyên', aliases: ['thai nguyen', 'thainguyen', 'ho nui coc', 'tan cuong'] },
  { guideKey: 'Phú Thọ', aliases: ['phu tho', 'phutho', 'viet tri', 'den hung', 'long coc'] },
  { guideKey: 'Vĩnh Phúc', aliases: ['vinh phuc', 'vinhphuc', 'tam dao', 'tay thien', 'dai lai'] },
  { guideKey: 'Bắc Ninh', aliases: ['bac ninh', 'bacninh', 'kinh bac', 'lang dong ho'] },
  { guideKey: 'Hà Nam', aliases: ['ha nam', 'hanam', 'phu ly', 'tam chuc'] },
  { guideKey: 'Nam Định', aliases: ['nam dinh', 'namdinh', 'thinh long', 'phu day'] },
  { guideKey: 'Bắc Giang', aliases: ['bac giang', 'bacgiang', 'tay yen tu', 'dong cao'] },
];

export const NORTH_QUICK_CHIPS: NorthQuickChip[] = [
  { id: 'hanoi', label: 'Hà Nội', destination: 'Hà Nội', suggestedOrigin: 'Quảng Ninh', accent: '#E11D48', seasonTag: 'Phố cổ & Ẩm thực' },
  { id: 'halong', label: 'Hạ Long', destination: 'Quảng Ninh', suggestedOrigin: 'Hà Nội', accent: '#0284C7', seasonTag: 'Vịnh di sản' },
  { id: 'sapa', label: 'Sa Pa', destination: 'Lào Cai', suggestedOrigin: 'Hà Nội', accent: '#10B981', seasonTag: 'Ruộng bậc thang' },
  { id: 'ninhbinh', label: 'Ninh Bình', destination: 'Ninh Bình', suggestedOrigin: 'Hà Nội', accent: '#059669', seasonTag: 'Tràng An & Hang Múa' },
  { id: 'hagiang', label: 'Hà Giang', destination: 'Hà Giang', suggestedOrigin: 'Hà Nội', accent: '#D97706', seasonTag: 'Mã Pí Lèng & Nho Quế' },
  { id: 'haiphong', label: 'Hải Phòng', destination: 'Hải Phòng', suggestedOrigin: 'Hà Nội', accent: '#0EA5E9', seasonTag: 'Cát Bà & Food tour' },
  { id: 'caobang', label: 'Cao Bằng', destination: 'Cao Bằng', suggestedOrigin: 'Hà Nội', accent: '#0D9488', seasonTag: 'Thác Bản Giốc' },
  { id: 'sonla', label: 'Sơn La', destination: 'Sơn La', suggestedOrigin: 'Hà Nội', accent: '#16A34A', seasonTag: 'Mộc Châu & Tà Xùa' },
  { id: 'hoabinh', label: 'Hòa Bình', destination: 'Hòa Bình', suggestedOrigin: 'Hà Nội', accent: '#15803D', seasonTag: 'Mai Châu & Thung Nai' },
  { id: 'yenbai', label: 'Yên Bái', destination: 'Yên Bái', suggestedOrigin: 'Hà Nội', accent: '#CA8A04', seasonTag: 'Mù Cang Chải' },
  { id: 'langson', label: 'Lạng Sơn', destination: 'Lạng Sơn', suggestedOrigin: 'Hà Nội', accent: '#7C3AED', seasonTag: 'Mẫu Sơn & Bắc Sơn' },
  { id: 'dienbien', label: 'Điện Biên', destination: 'Điện Biên', suggestedOrigin: 'Hà Nội', accent: '#DC2626', seasonTag: 'Di tích & Hoa ban' },
  { id: 'laichau', label: 'Lai Châu', destination: 'Lai Châu', suggestedOrigin: 'Hà Nội', accent: '#047857', seasonTag: 'Sìn Hồ & Ô Quy Hồ' },
  { id: 'backan', label: 'Bắc Kạn', destination: 'Bắc Kạn', suggestedOrigin: 'Hà Nội', accent: '#0284C7', seasonTag: 'Hồ Ba Bể' },
  { id: 'tuyenquang', label: 'Tuyên Quang', destination: 'Tuyên Quang', suggestedOrigin: 'Hà Nội', accent: '#0F766E', seasonTag: 'Na Hang & Tân Trào' },
  { id: 'thainguyen', label: 'Thái Nguyên', destination: 'Thái Nguyên', suggestedOrigin: 'Hà Nội', accent: '#15803D', seasonTag: 'Đồi chè & Núi Cốc' },
  { id: 'phutho', label: 'Phú Thọ', destination: 'Phú Thọ', suggestedOrigin: 'Hà Nội', accent: '#B45309', seasonTag: 'Đền Hùng & Long Cốc' },
  { id: 'vinhphuc', label: 'Vĩnh Phúc', destination: 'Vĩnh Phúc', suggestedOrigin: 'Hà Nội', accent: '#0D9488', seasonTag: 'Tam Đảo & Tây Thiên' },
  { id: 'bacninh', label: 'Bắc Ninh', destination: 'Bắc Ninh', suggestedOrigin: 'Hà Nội', accent: '#9333EA', seasonTag: 'Quan họ & Chùa cổ' },
  { id: 'hanam', label: 'Hà Nam', destination: 'Hà Nam', suggestedOrigin: 'Hà Nội', accent: '#D97706', seasonTag: 'Chùa Tam Chúc' },
  { id: 'namdinh', label: 'Nam Định', destination: 'Nam Định', suggestedOrigin: 'Hà Nội', accent: '#0369A1', seasonTag: 'Nhà thờ Đổ & Phở bò' },
  { id: 'bacgiang', label: 'Bắc Giang', destination: 'Bắc Giang', suggestedOrigin: 'Hà Nội', accent: '#059669', seasonTag: 'Tây Yên Tử & Đồng Cao' },
];

export { NORTH_FLAGSHIP_GUIDES, NORTH_PROVINCE_GUIDES };

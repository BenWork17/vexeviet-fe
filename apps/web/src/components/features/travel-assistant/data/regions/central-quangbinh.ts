import type { CityGuide, PlaceCategory, TravelPlace } from '../../types';
import { CENTRAL_IMAGES as IMG } from './central-media';

type ImageKey = keyof typeof IMG;

const p = (
  id: string,
  name: string,
  category: PlaceCategory,
  description: string,
  cost: number,
  durationHours: number,
  bestTime: string,
  lat: number,
  lng: number,
  img: ImageKey,
  wikiSlug?: string,
): TravelPlace => ({
  id,
  name,
  category,
  description,
  cost,
  durationHours,
  bestTime,
  lat,
  lng,
  imageUrl: IMG[img],
  ...(wikiSlug ? { wikiSlug } : {}),
});

/** Quảng Bình — 25 địa điểm du lịch thực tế (đầy đủ hang động, biển, di tích & ẩm thực). */
export const QUANGBINH_GUIDE: CityGuide = {
  center: 'Đồng Hới - Quảng Bình',
  provinceName: 'Quảng Bình',
  tagline: 'Vương quốc hang động Phong Nha - Kẻ Bàng, Tú Làn, suối ngọc & bãi biển Nhật Lệ nguyên sơ',
  bestSeason: 'Tháng 3 – Tháng 8',
  avgTemp: '26–32°C',
  accentColor: '#0D9488',
  startPoint: { name: 'Khách sạn trung tâm Đồng Hới', lat: 17.4689, lng: 106.6223 },
  places: [
    p('nhat-le', 'Biển Nhật Lệ', 'beach', 'Bãi biển cát trắng mịn ngay trung tâm Đồng Hới, nước trong xanh và hoàng hôn rực rỡ.', 50000, 2, '16:30', 17.485, 106.6325, 'beachIsland', 'Nhat_Le_beach_Quang_Binh'),
    p('phong-nha', 'Động Phong Nha - Kẻ Bàng', 'nature', 'Di sản thiên nhiên thế giới với hành trình thuyền máy ngược dòng sông Son vào hang nước kỳ vĩ.', 450000, 4.5, '08:00', 17.5906, 106.2836, 'riverKarst', 'Phong_Nha-Ke_Bang_National_Park'),
    p('thien-duong', 'Động Thiên Đường', 'nature', 'Hang động khô dài nhất châu Á với hệ thống nhũ đá tráng lệ dọc cầu gỗ 1km mát lạnh quanh năm.', 300000, 3, '09:00', 17.5203, 106.2269, 'caveCanyon', 'Paradise_Cave,_Vietnam'),
    p('quang-phu', 'Đồi cát Quang Phú', 'landmark', 'Những triền cát trắng tinh khôi trải dài ven biển, tuyệt đẹp để trượt cát và chụp ảnh nắng sớm.', 60000, 1.5, '16:00', 17.5347, 106.6043, 'sandDunes'),
    p('dong-hoi-food', 'Hải sản Đồng Hới', 'food', 'Thưởng thức mực nhảy, cá khoai, đẻn biển và hải sản nướng ven đường Trương Pháp sát biển Nhật Lệ.', 220000, 1.5, '18:30', 17.4832, 106.6228, 'seafoodFeast'),
    p('suoi-nuoc-mooc', 'Suối Nước Moọc', 'nature', 'Dòng suối xanh ngọc bích mát lạnh 20°C giữa rừng nguyên sinh Phong Nha, chèo kayak và tắm suối.', 180000, 2.5, '10:00', 17.5517, 106.2583, 'waterfallForest'),
    p('song-chay-hang-toi', 'Sông Chày - Hang Tối', 'nature', 'Đu dây zipline dài 400m qua sông Chày xanh ngọc, chèo kayak và tắm bùn tự nhiên trong hang.', 450000, 3, '13:30', 17.5472, 106.2656, 'riverKarst'),
    p('bai-da-nhay', 'Bãi Đá Nhảy', 'beach', 'Quần thể ghềnh đá bị sóng biển bào mòn muôn hình vạn trạng ngay dưới chân đèo Lý Hòa.', 0, 1.5, '06:30', 17.6489, 106.5261, 'coastalCliff'),
    p('thung-lung-hava-hang-en', 'Hang Én & Thung lũng Hava', 'nature', 'Khám phá thung lũng ngọc bích Hava và cửa ngõ chinh phục Hang Én kỳ vĩ trong lõi vườn quốc gia.', 250000, 3.5, '09:00', 17.5361, 106.2719, 'caveCanyon'),
    p('lang-bich-hoa-canh-duong', 'Làng bích họa Cảnh Dương', 'culture', 'Làng chài gần 400 năm tuổi với những bức tranh tường 3D sống động kể chuyện biển khơi và nghề cá.', 0, 1.5, '15:00', 17.8106, 106.4539, 'potteryArt'),
    p('con-cat-bao-ninh', 'Cồn cát Bảo Ninh', 'beach', 'Bán đảo cát yên tĩnh đối diện cầu Nhật Lệ với bờ biển hoang sơ, resort nghỉ dưỡng và làng biển.', 0, 1.5, '17:00', 17.4561, 106.6458, 'sandDunes'),
    p('qb-hang-son-doong-base', 'Điểm tập kết thám hiểm Hang Sơn Đoòng', 'nature', 'Trung tâm điều phối tour khám phá hang động tự nhiên lớn nhất thế giới tại thị trấn Phong Nha.', 0, 1.5, '08:30', 17.5878, 106.2872, 'caveCanyon', 'Hang_Son_Doong'),
    p('qb-he-thong-hang-tu-lan', 'Hệ thống hang Tú Làn (Tân Hóa)', 'nature', 'Cụm hơn 10 hang động nước – khô hoang sơ gắn liền làng du lịch tốt nhất thế giới Tân Hóa.', 1800000, 6, '07:30', 17.7728, 106.0586, 'caveCanyon'),
    p('qb-cong-vien-ozo', 'Công viên Ozo Treetop Park', 'nature', 'Công viên sinh thái trên cây dài nhất Việt Nam giữa rừng nguyên sinh Phong Nha kết hợp tắm suối Ozo.', 200000, 3, '09:30', 17.5289, 106.2517, 'waterfallForest'),
    p('qb-vung-chua-dao-yen', 'Vũng Chùa - Đảo Yến', 'culture', 'Vùng biển yên bình dưới chân dãy Hoành Sơn, nơi an nghỉ thiêng liêng của Đại tướng Võ Nguyên Giáp.', 0, 1.5, '08:30', 17.9267, 106.4944, 'coastalCliff'),
    p('qb-thanh-co-dong-hoi', 'Thành cổ Đồng Hới', 'culture', 'Tòa thành kiến trúc Vauban xây dựng thời nhà Nguyễn với hào nước bao quanh ngay trung tâm thành phố.', 0, 1, '16:00', 17.4694, 106.6214, 'citadelTemple'),
    p('qb-quang-binh-quan', 'Quảng Bình Quan', 'landmark', 'Cửa ải lịch sử xây dựng từ năm 1639 trên trục đường thiên lý Bắc – Nam, biểu tượng kiến trúc Đồng Hới.', 0, 1, '16:30', 17.4683, 106.6231, 'citadelTemple'),
    p('qb-nha-tho-tam-toa', 'Di tích Nhà thờ Tam Tòa', 'culture', 'Tháp chuông gạch cổ rêu phong xây năm 1886 bên bờ sông Nhật Lệ, chứng tích chiến tranh giàu cảm xúc.', 0, 1, '17:00', 17.4728, 106.6256, 'pagodaChurch'),
    p('qb-suoi-khoang-nong-bang', 'Suối khoáng nóng Bang Onsen', 'nature', 'Nguồn suối khoáng sôi tự nhiên duy nhất tại Việt Nam đạt 105°C, kết hợp nghỉ dưỡng onsen Nhật Bản.', 350000, 3, '14:00', 17.1456, 106.6186, 'waterfallForest'),
    p('qb-cho-dong-hoi', 'Chợ Đồng Hới', 'food', 'Khu chợ ven sông Nhật Lệ bày bán hải sản khô, khoai deo, mực một nắng và nhiều món ăn sáng địa phương.', 120000, 1.5, '07:30', 17.4664, 106.6283, 'marketStreetFood'),
    p('qb-dong-tien-son', 'Động Tiên Sơn', 'nature', 'Hang động khô nằm ngay phía trên Động Phong Nha nổi tiếng với vòm đá cộng hưởng như tiếng chuông ngân.', 80000, 2, '10:30', 17.5919, 106.2825, 'caveCanyon'),
    p('qb-vuon-thuc-vat-phong-nha', 'Vườn Thực vật Phong Nha & Thác Gió', 'nature', 'Tuyến trekking nhẹ xuyên rừng nguyên sinh 40ha ngắm Thác Gió cao 30m, hồ Vàng Anh và nhà trưng bày mẫu vật.', 40000, 2, '08:30', 17.5228, 106.2981, 'waterfallForest'),
    p('qb-nui-than-dinh', 'Núi Thần Đinh', 'culture', 'Ngọn núi tâm linh với 1.260 bậc đá dẫn lên chùa Non, giếng Tiên nước ngọt và tầm nhìn thung lũng Quảng Ninh.', 0, 2.5, '07:30', 17.3458, 106.5658, 'pineHighland'),
    p('qb-tuong-dai-me-suot', 'Tượng đài Mẹ Suốt bên sông Nhật Lệ', 'landmark', 'Bến đò lịch sử vinh danh Anh hùng Nguyễn Thị Suốt kiên cường chở bộ đội qua sông trong bom đạn.', 0, 1, '17:15', 17.4675, 106.6269, 'lakeBridge'),
    p('qb-banh-loc-chao-canh-dh', 'Cháo canh cá lóc & Bánh bột lọc Đồng Hới', 'food', 'Bộ đôi đặc sản không thể bỏ qua với bánh bột lọc tôm sông gói lá chuối và bát cháo canh ăn kèm ram rán.', 60000, 1, '07:00', 17.4744, 106.6219, 'noodleSpecialty'),
  ],
  localTransport: [
    { label: 'Taxi/Grab nội đô', price: 250000, note: 'Tiện đi Nhật Lệ, Quang Phú, Bảo Ninh và trung tâm Đồng Hới.' },
    { label: 'Thuê xe máy', price: 150000, note: 'Tiết kiệm, hợp khám phá Bãi Đá Nhảy và làng bích họa.' },
    { label: 'Xe tour Phong Nha / Tú Làn', price: 750000, note: 'Nên chọn cho ngày khám phá cụm hang động cách 45–70km.' },
  ],
};

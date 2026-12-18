import type { CityGuide } from '../../types';
import { SOUTH_PHOTOS as P } from './south-photos';

export const SOUTH_SOUTHEAST_GUIDES: Record<string, CityGuide> = {
  'Tây Ninh': {
    center: 'Trung tâm Tây Ninh',
    provinceName: 'Tây Ninh',
    tagline: 'Nóc nhà Nam Bộ Núi Bà Đen, Tòa Thánh Cao Đài & hồ Dầu Tiếng mênh mông',
    bestSeason: 'Tháng 12 – Tháng 4',
    avgTemp: '26–34°C',
    accentColor: '#D97706',
    startPoint: { name: 'Trung tâm TP. Tây Ninh', lat: 11.3106, lng: 106.0983 },
    places: [
      { id: 'tay-ninh-nui-ba-den', name: 'Núi Bà Đen & Cáp treo Vân Sơn', category: 'landmark', description: 'Đỉnh núi cao 986m săn biển mây tuyệt đẹp với tượng Phật Bà Tây Bổ Đà Sơn và quần thể Chùa Bà.', cost: 400000, durationHours: 4, bestTime: '07:00', lat: 11.3736, lng: 106.1743, wikiSlug: 'Black_Virgin_Mountain', imageUrl: P.mountainPeak },
      { id: 'tay-ninh-toa-thanh-cao-dai', name: 'Tòa Thánh Cao Đài Tây Ninh', category: 'culture', description: 'Công trình kiến trúc tôn giáo đặc sắc rực rỡ sắc màu, ấn tượng nhất vào lễ cúng Ngọ lúc 12h trưa.', cost: 0, durationHours: 1.5, bestTime: '11:30', lat: 11.3099, lng: 106.1369, wikiSlug: 'Cao_Dai_Temple', imageUrl: P.pagodaClassic },
      { id: 'tay-ninh-ho-dau-tieng', name: 'Hồ Dầu Tiếng', category: 'nature', description: 'Hồ thủy lợi nhân tạo lớn bậc nhất Đông Nam Á, điểm cắm trại ven hồ và ngắm hoàng hôn sau núi Bà.', cost: 100000, durationHours: 3, bestTime: '16:00', lat: 11.3264, lng: 106.3688, wikiSlug: 'Dau_Tieng_Reservoir', imageUrl: P.promenade },
      { id: 'tay-ninh-ma-thien-lanh', name: 'Thung lũng Ma Thiên Lãnh', category: 'nature', description: 'Thung lũng xanh thẳm ẩn giữa ba ngọn núi Bà Đen – Heo – Phụng với Hồ Đá trong vắt hoang sơ.', cost: 0, durationHours: 2.5, bestTime: '08:30', lat: 11.3854, lng: 106.1856, imageUrl: P.forestTrail },
      { id: 'tay-ninh-chua-go-ken', name: 'Chùa Gò Kén (Thiền Lâm Tự)', category: 'culture', description: 'Ngôi cổ tự hơn 100 năm tuổi nổi bật với tượng Bồ Tát Quán Thế Âm cao 25m đứng trên rồng giữa hồ sen.', cost: 0, durationHours: 1, bestTime: '09:00', lat: 11.2812, lng: 106.1128, imageUrl: P.riverPagoda },
      { id: 'tay-ninh-lo-go-xa-mat', name: 'Vườn quốc gia Lò Gò - Xa Mát', category: 'nature', description: 'Khu bảo tồn rừng chuyển tiếp Đông Nam Bộ với trảng cỏ ngập nước và hệ chim sếu quý hiếm.', cost: 60000, durationHours: 3.5, bestTime: '08:00', lat: 11.5882, lng: 105.9154, wikiSlug: 'Lo_Go-Xa_Mat_National_Park', imageUrl: P.forestTrail },
      { id: 'tay-ninh-banh-trang-bo-to', name: 'Bánh tráng phơi sương & Bò tơ Tây Ninh', category: 'food', description: 'Thưởng thức bò tơ nướng lụi, bánh tráng Trảng Bàng cuốn rau rừng và mua muối tôm đặc sản.', cost: 180000, durationHours: 1.5, bestTime: '12:30', lat: 11.3125, lng: 106.0984, imageUrl: P.streetFood },
    ],
    localTransport: [
      { label: 'Thuê xe máy', price: 150000, note: 'Thuận tiện đi Núi Bà Đen, Tòa Thánh và Chùa Gò Kén.' },
      { label: 'Taxi / Xe riêng theo ngày', price: 800000, note: 'Phù hợp nhóm gia đình chạy tuyến Hồ Dầu Tiếng hoặc Lò Gò.' },
    ],
  },

  'Đồng Nai': {
    center: 'Biên Hòa - Đồng Nai',
    provinceName: 'Đồng Nai',
    tagline: 'Rừng nguyên sinh VQG Cát Tiên, hồ Trị An cắm trại & hương bưởi Tân Triều',
    bestSeason: 'Tháng 11 – Tháng 5',
    avgTemp: '26–33°C',
    accentColor: '#059669',
    startPoint: { name: 'Trung tâm TP. Biên Hòa', lat: 10.9574, lng: 106.8427 },
    places: [
      { id: 'dong-nai-vqg-cat-tien', name: 'Vườn quốc gia Cát Tiên', category: 'nature', description: 'Khu dự trữ sinh quyển UNESCO với cây Tùng cổ thụ 400 năm, Bàu Sấu hoang sơ và tour xem thú đêm.', cost: 160000, durationHours: 5, bestTime: '07:30', lat: 11.4234, lng: 107.4282, wikiSlug: 'Cat_Tien_National_Park', imageUrl: P.forestTrail },
      { id: 'dong-nai-buu-long', name: 'Khu du lịch Bửu Long', category: 'landmark', description: 'Hồ Long Ẩn xanh biếc ôm quanh những vách núi đá vôi được ví như vịnh Hạ Long thu nhỏ của miền Nam.', cost: 150000, durationHours: 3, bestTime: '08:30', lat: 10.9675, lng: 106.7988, imageUrl: P.promenade },
      { id: 'dong-nai-ho-tri-an', name: 'Hồ Trị An', category: 'nature', description: 'Mặt hồ rộng lớn rợp gió mát, điểm chèo SUP, cắm trại Đảo Ó và săn hoàng hôn cuối tuần cực chill.', cost: 200000, durationHours: 3.5, bestTime: '15:30', lat: 11.1165, lng: 107.0398, wikiSlug: 'Tri_An_Lake', imageUrl: P.mekongRiver },
      { id: 'dong-nai-thac-giang-dien', name: 'Thác Giang Điền', category: 'nature', description: 'Quần thể ba ngọn thác đổ qua ghềnh đá giữa khuôn viên đồi cỏ và công viên sinh thái xanh mát.', cost: 120000, durationHours: 2.5, bestTime: '09:00', lat: 10.9219, lng: 106.9845, imageUrl: P.forestTrail },
      { id: 'dong-nai-lang-buoi-tan-trieu', name: 'Làng bưởi Tân Triều', category: 'food', description: 'Cù lao xanh mướt ven sông Đồng Nai thưởng thức gỏi bưởi tôm thịt, nem bưởi và rượu bưởi thơm lừng.', cost: 140000, durationHours: 2, bestTime: '11:00', lat: 10.9969, lng: 106.7981, imageUrl: P.streetFood },
      { id: 'dong-nai-da-ba-chong', name: 'Đá Ba Chồng Định Quán', category: 'landmark', description: 'Danh thắng địa chất kỳ thú với ba tảng đá khổng lồ xếp chồng tự nhiên chênh vênh ven Quốc lộ 20.', cost: 20000, durationHours: 1, bestTime: '09:30', lat: 11.2013, lng: 107.3502, imageUrl: P.mountainPeak },
      { id: 'dong-nai-lau-tom-5-ri', name: 'Lẩu tôm 5 Ri Biên Hòa', category: 'food', description: 'Quán lẩu tôm càng xanh nước dùng chua cay đậm vị trứ danh nhất xứ Biên Hòa suốt nhiều thập kỷ.', cost: 220000, durationHours: 1.5, bestTime: '18:30', lat: 10.9558, lng: 106.8245, imageUrl: P.seafood },
    ],
    localTransport: [
      { label: 'Thuê xe máy', price: 150000, note: 'Hợp đi Bửu Long, Tân Triều và hồ Trị An trong ngày.' },
      { label: 'Xe riêng đi VQG Cát Tiên', price: 1100000, note: 'Cát Tiên cách Biên Hòa ~120 km, nên đi xe riêng hoặc xe khách tuyến.' },
    ],
  },

  'Bình Phước': {
    center: 'Đồng Xoài - Bình Phước',
    provinceName: 'Bình Phước',
    tagline: 'Đại ngàn Bù Gia Mập, trảng cỏ Bù Lạch xanh mướt & dấu ấn Sóc Bom Bo',
    bestSeason: 'Tháng 11 – Tháng 4',
    avgTemp: '24–32°C',
    accentColor: '#15803D',
    startPoint: { name: 'Trung tâm TP. Đồng Xoài', lat: 11.5356, lng: 106.8923 },
    places: [
      { id: 'binh-phuoc-vqg-bu-gia-map', name: 'Vườn quốc gia Bù Gia Mập', category: 'nature', description: 'Rừng nguyên sinh vùng chuyển tiếp Tây Nguyên – Đông Nam Bộ lý tưởng để trekking suối Đắk Ka và thác Đắk Mai.', cost: 250000, durationHours: 5, bestTime: '07:30', lat: 12.1672, lng: 107.1452, wikiSlug: 'Bu_Gia_Map_National_Park', imageUrl: P.forestTrail },
      { id: 'binh-phuoc-trang-co-bu-lach', name: 'Trảng cỏ Bù Lạch', category: 'nature', description: 'Thảo nguyên cỏ xanh rộng gần 500 ha ôm lấy hồ nước trong veo giữa núi rừng Bù Đăng.', cost: 50000, durationHours: 3, bestTime: '15:30', lat: 11.7975, lng: 107.2912, imageUrl: P.goldenFields },
      { id: 'binh-phuoc-nui-ba-ra-thac-mo', name: 'Núi Bà Rá & Hồ Thác Mơ', category: 'landmark', description: 'Ngọn núi cao 723m gắn với di tích lịch sử Phước Long và tầm nhìn bao quát mặt hồ thủy điện Thác Mơ.', cost: 60000, durationHours: 2.5, bestTime: '08:00', lat: 11.8256, lng: 107.0012, imageUrl: P.mountainPeak },
      { id: 'binh-phuoc-ho-suoi-giai', name: 'Hồ Suối Giai', category: 'nature', description: 'Hồ nước ngọt phẳng lặng bao quanh bởi rừng tràm và đồi cao su, điểm cắm trại yên bình cuối tuần.', cost: 50000, durationHours: 2, bestTime: '16:30', lat: 11.4748, lng: 106.9532, imageUrl: P.promenade },
      { id: 'binh-phuoc-soc-bom-bo', name: 'Khu bảo tồn văn hóa Sóc Bom Bo', category: 'culture', description: 'Tìm hiểu đời sống văn hóa đồng bào S’tiêng, bộ đàn đá cổ và điệu giã gạo nuôi quân huyền thoại.', cost: 40000, durationHours: 1.5, bestTime: '09:30', lat: 11.8384, lng: 107.1365, imageUrl: P.heritage },
      { id: 'binh-phuoc-hat-dieu-dot-may', name: 'Đặc sản Hạt điều rang củi & Đọt mây nướng', category: 'food', description: 'Thưởng thức đọt mây nướng chấm muối ớt, heo thả rông nướng ống tre và hạt điều rang củi thủ phủ Bình Phước.', cost: 160000, durationHours: 1.5, bestTime: '18:00', lat: 11.5356, lng: 106.8923, imageUrl: P.streetFood },
    ],
    localTransport: [
      { label: 'Thuê xe máy', price: 150000, note: 'Tiện chạy cung Đồng Xoài – Hồ Suối Giai – Phước Long.' },
      { label: 'Ô tô riêng / Xe tour rừng', price: 1000000, note: 'Nên dùng xe gầm cao khi đi Bù Lạch hoặc Bù Gia Mập.' },
    ],
  },

  'Hà Tiên': {
    center: 'Thập cảnh Hà Tiên & Nam Du',
    provinceName: 'Kiên Giang',
    tagline: 'Thập cảnh thơ mộng đất biên thùy, biển Mũi Nai & quần đảo Nam Du xanh trong',
    bestSeason: 'Tháng 11 – Tháng 4',
    avgTemp: '26–31°C',
    accentColor: '#0891B2',
    startPoint: { name: 'Trung tâm TP. Hà Tiên', lat: 10.3831, lng: 104.4875 },
    places: [
      { id: 'ha-tien-bien-mui-nai', name: 'Bãi biển Mũi Nai', category: 'beach', description: 'Bãi biển cát nâu giàu khoáng mịn êm sóng của vịnh Thái Lan, nổi tiếng với cảnh hoàng hôn đỏ rực.', cost: 40000, durationHours: 2.5, bestTime: '16:00', lat: 10.3712, lng: 104.4426, imageUrl: P.beachTropical },
      { id: 'ha-tien-thach-dong', name: 'Thạch Động Thôn Vân', category: 'landmark', description: 'Khối đá vôi khổng lồ cao 90m với hang động tự nhiên, chùa Tiên Sơn và truyền thuyết Thạch Sanh.', cost: 20000, durationHours: 1.5, bestTime: '08:30', lat: 10.4095, lng: 104.4774, imageUrl: P.mountainPeak },
      { id: 'ha-tien-nui-da-dung', name: 'Núi Đá Dựng', category: 'nature', description: 'Quần thể 14 hang động thông nhau kỳ ảo gắn với di tích biên giới và cảnh đồng lúa xanh mướt.', cost: 25000, durationHours: 2, bestTime: '09:30', lat: 10.4228, lng: 104.4694, imageUrl: P.forestTrail },
      { id: 'ha-tien-quan-dao-nam-du', name: 'Quần đảo Nam Du', category: 'beach', description: '21 hòn đảo hoang sơ nước xanh ngọc bích với Bãi Cây Mến, Hòn Mấu và hải đăng trên đỉnh Hòn Lớn.', cost: 550000, durationHours: 5, bestTime: '08:00', lat: 9.6852, lng: 104.3516, wikiSlug: 'Nam_Du_Islands', imageUrl: P.islandLagoon },
      { id: 'ha-tien-dao-hai-tac', name: 'Quần đảo Hải Tặc (Hòn Đốc)', category: 'beach', description: 'Cụm đảo gần bờ Hà Tiên yên bình, thích hợp lặn bắt nhum biển, câu cá và ngắm cột mốc chủ quyền.', cost: 350000, durationHours: 4, bestTime: '08:30', lat: 10.3052, lng: 104.3264, imageUrl: P.coastPeninsula },
      { id: 'ha-tien-cho-dem-bun-ken', name: 'Chợ đêm Hà Tiên & Bún kèn', category: 'food', description: 'Thưởng thức bún kèn cá nhồng béo vị nước cốt dừa, hủ tiếu hấp, xôi xiêm và hải sản ven đầm Đông Hồ.', cost: 130000, durationHours: 1.5, bestTime: '18:30', lat: 10.3826, lng: 104.4878, imageUrl: P.noodleSoup },
    ],
    localTransport: [
      { label: 'Thuê xe máy Hà Tiên', price: 140000, note: 'Gọn nhẹ chạy Mũi Nai, Thạch Động, Núi Đá Dựng và Lăng Mạc Cửu.' },
      { label: 'Tàu cao tốc ra đảo', price: 420000, note: 'Khởi hành từ bến tàu Hà Tiên đi Đảo Hải Tặc hoặc bến Rạch Giá đi Nam Du.' },
    ],
  },
};

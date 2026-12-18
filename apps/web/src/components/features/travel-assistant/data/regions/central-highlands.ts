import type { CityGuide } from '../../types';
import { CENTRAL_IMAGES as IMG } from './central-media';

/**
 * Các tỉnh Tây Nguyên:
 * Kon Tum (8), Gia Lai (7), Đắk Lắk (8), Đắk Nông (6) — 29 địa điểm.
 */
export const CENTRAL_HIGHLANDS_GUIDES: Record<string, CityGuide> = {
  'Kon Tum': {
    center: 'TP Kon Tum - Măng Đen',
    provinceName: 'Kon Tum',
    tagline: 'Rừng thông Măng Đen mù sương, Nhà thờ Gỗ trăm tuổi & văn hóa nhà rông Ba Na',
    bestSeason: 'Tháng 10 – Tháng 3',
    avgTemp: '16–25°C',
    accentColor: '#059669',
    startPoint: { name: 'Trung tâm TP Kon Tum', lat: 14.3545, lng: 108.0076 },
    places: [
      { id: 'mang-den-kon-tum', name: 'Khu du lịch sinh thái Măng Đen', category: 'nature', description: 'Cao nguyên 1.200m phủ kín rừng thông nguyên sinh se lạnh quanh năm, săn mây và ngắm hoa anh đào mùa xuân.', cost: 50000, durationHours: 3.5, bestTime: '06:30', lat: 14.5978, lng: 108.2875, imageUrl: IMG.pineHighland },
      { id: 'thac-pa-sy-kt', name: 'Thác Pa Sỹ', category: 'nature', description: 'Dòng thác hùng vĩ cao 45m ẩn mình giữa rừng thông Măng Đen cùng vườn tượng gỗ dân gian độc đáo.', cost: 20000, durationHours: 1.5, bestTime: '09:00', lat: 14.6114, lng: 108.2631, imageUrl: IMG.waterfallForest },
      { id: 'ho-dak-ke-kt', name: 'Hồ Đăk Ke', category: 'nature', description: 'Mặt hồ phẳng lặng soi bóng rừng thông và hoa phượng tím, hoa anh đào quanh đường dạo bộ yên bình.', cost: 0, durationHours: 1.5, bestTime: '16:00', lat: 14.6022, lng: 108.2939, imageUrl: IMG.lakeBridge },
      { id: 'nha-tho-go-kon-tum', name: 'Nhà thờ Gỗ Kon Tum', category: 'culture', description: 'Kiệt tác kiến trúc Roman kết hợp nhà sàn Ba Na dựng hoàn toàn bằng gỗ cà chít từ năm 1913.', cost: 0, durationHours: 1, bestTime: '08:30', lat: 14.3506, lng: 108.0103, imageUrl: IMG.pagodaChurch },
      { id: 'cau-treo-kon-klor', name: 'Cầu treo Kon Klor', category: 'landmark', description: 'Cây cầu treo dây văng cam rực bắc qua sông Đăk Bla dẫn vào làng văn hóa Kon Klor và nhà rông truyền thống.', cost: 0, durationHours: 1, bestTime: '16:30', lat: 14.3547, lng: 108.0278, imageUrl: IMG.teaCountryside },
      { id: 'toa-giam-muc-kon-tum', name: 'Tòa Giám mục Kon Tum', category: 'culture', description: 'Quần thể kiến trúc gỗ cổ kính hơn 80 năm giữa hàng cây sứ cổ thụ cùng bảo tàng dân tộc học Tây Nguyên.', cost: 0, durationHours: 1.5, bestTime: '09:30', lat: 14.3542, lng: 108.0028, imageUrl: IMG.culturalCraft },
      { id: 'nga-ba-dong-duong-kt', name: 'Ngã ba Đông Dương', category: 'landmark', description: 'Cột mốc biên giới Bờ Y thiêng liêng nơi một tiếng gà gáy ba nước Việt Nam – Lào – Campuchia cùng nghe.', cost: 0, durationHours: 2, bestTime: '10:00', lat: 14.6872, lng: 107.5561, imageUrl: IMG.caveCanyon },
      { id: 'ga-nuong-com-lam-mang-den', name: 'Gà nướng cơm lam Măng Đen', category: 'food', description: 'Thưởng thức gà nướng lá tiêu rừng thơm lừng, cơm lam ống nứa, lẩu xuyên tiêu và gỏi lá đặc sản Kon Tum.', cost: 180000, durationHours: 1.5, bestTime: '18:00', lat: 14.5994, lng: 108.2864, imageUrl: IMG.noodleSpecialty },
    ],
    localTransport: [
      { label: 'Thuê xe máy', price: 150000, note: 'Thoải mái chạy đèo Măng Đen ngắm rừng thông và săn mây.' },
      { label: 'Taxi nội thành Kon Tum', price: 220000, note: 'Tiện thăm Nhà thờ Gỗ, Cầu treo Kon Klor và Tòa Giám mục.' },
      { label: 'Xe riêng đi Măng Đen / Bờ Y', price: 950000, note: 'An toàn, thoải mái trên các cung đường đèo cao nguyên.' },
    ],
  },

  'Gia Lai': {
    center: 'TP Pleiku - Gia Lai',
    provinceName: 'Gia Lai',
    tagline: 'Đôi mắt Pleiku Biển Hồ T’Nưng, núi lửa Chư Đăng Ya rực dã quỳ & phở khô hai tô',
    bestSeason: 'Tháng 11 – Tháng 4',
    avgTemp: '19–28°C',
    accentColor: '#0D9488',
    startPoint: { name: 'Trung tâm TP Pleiku', lat: 13.9833, lng: 108.0 },
    places: [
      { id: 'bien-ho-t-nung-gl', name: 'Biển Hồ T’Nưng', category: 'nature', description: 'Hồ nước ngọt tự nhiên hình thành từ miệng núi lửa cổ hàng triệu năm, xanh biếc quanh năm giữa rừng thông.', cost: 20000, durationHours: 1.5, bestTime: '07:30', lat: 14.0519, lng: 108.0022, imageUrl: IMG.teaCountryside },
      { id: 'nui-lua-chu-dang-ya', name: 'Núi lửa Chư Đăng Ya', category: 'nature', description: 'Miệng núi lửa đã tắt tuyệt đẹp với ruộng dong riềng xanh mướt và mùa hoa dã quỳ vàng rực tháng 11.', cost: 0, durationHours: 2, bestTime: '08:00', lat: 14.1328, lng: 108.0378, imageUrl: IMG.pineHighland },
      { id: 'chua-minh-thanh-gl', name: 'Chùa Minh Thành', category: 'culture', description: 'Ngôi chùa nổi tiếng bậc nhất Pleiku với kiến trúc mái cong thanh thoát mang âm hưởng Á Đông và bảo tháp 9 tầng.', cost: 0, durationHours: 1.5, bestTime: '15:30', lat: 13.9631, lng: 108.0081, imageUrl: IMG.citadelTemple },
      { id: 'hang-thong-bien-ho-che', name: 'Hàng thông trăm tuổi & Biển Hồ Chè', category: 'landmark', description: 'Con đường đất đỏ rợp hai hàng thông cổ thụ bên đồi chè xanh ngát hơn một thế kỷ ở Chư Păh.', cost: 0, durationHours: 1.5, bestTime: '09:00', lat: 14.0725, lng: 107.9817, imageUrl: IMG.teaCountryside },
      { id: 'thac-phu-cuong-gl', name: 'Thác Phú Cường', category: 'nature', description: 'Ngọn thác cao 45m đổ xuống trên nền nham thạch núi lửa giữa không gian núi rừng Chư Sê hoang sơ.', cost: 20000, durationHours: 2, bestTime: '10:00', lat: 13.6669, lng: 108.0886, imageUrl: IMG.waterfallForest },
      { id: 'quang-truong-dai-doan-ket', name: 'Quảng trường Đại Đoàn Kết', category: 'landmark', description: 'Trái tim TP Pleiku nổi bật với tượng đài Bác Hồ, bộ cồng chiêng đồng khổng lồ và bảo tàng tỉnh Gia Lai.', cost: 0, durationHours: 1, bestTime: '17:30', lat: 13.9794, lng: 108.0044, imageUrl: IMG.lakeBridge },
      { id: 'pho-kho-hai-to-pleiku', name: 'Phở khô hai tô Pleiku', category: 'food', description: 'Đặc sản trứ danh với một tô sợi phở trộn tương đen đậm đà và một tô nước dùng xương bò ngọt thanh.', cost: 65000, durationHours: 1, bestTime: '07:00', lat: 13.9806, lng: 108.0008, imageUrl: IMG.noodleSpecialty },
    ],
    localTransport: [
      { label: 'Thuê xe máy', price: 150000, note: 'Rất hợp cung đường Biển Hồ – Hàng thông – Chư Đăng Ya.' },
      { label: 'Taxi/Grab nội đô', price: 220000, note: 'Nhanh gọn giữa trung tâm Pleiku, Chùa Minh Thành và Biển Hồ.' },
      { label: 'Xe riêng đi Thác Phú Cường', price: 800000, note: 'Tiện lợi cho chặng đi Chư Sê cách trung tâm 45km.' },
    ],
  },

  'Đắk Lắk': {
    center: 'Buôn Ma Thuột - Đắk Lắk',
    provinceName: 'Đắk Lắk',
    tagline: 'Thủ phủ cà phê Tây Nguyên, đại thác Dray Nur, Hồ Lắk & văn hóa cồng chiêng Buôn Đôn',
    bestSeason: 'Tháng 11 – Tháng 4',
    avgTemp: '21–30°C',
    accentColor: '#92400E',
    startPoint: { name: 'Trung tâm TP Buôn Ma Thuột', lat: 12.6667, lng: 108.0378 },
    places: [
      { id: 'bao-tang-the-gioi-ca-phe', name: 'Bảo tàng Thế giới Cà phê', category: 'culture', description: 'Kiến trúc nhà dài cách điệu uốn lượn ấn tượng trưng bày hơn 10.000 hiện vật văn hóa cà phê toàn cầu.', cost: 150000, durationHours: 2, bestTime: '08:30', lat: 12.6908, lng: 108.0558, imageUrl: IMG.culturalCraft },
      { id: 'thac-dray-nur-dl', name: 'Thác Dray Nur', category: 'nature', description: 'Ngọn thác hùng vĩ bậc nhất Tây Nguyên cao 30m, rộng 250m tung bọt trắng xóa giữa đại ngàn sông Sêrêpốk.', cost: 40000, durationHours: 2.5, bestTime: '09:00', lat: 12.5394, lng: 107.8897, imageUrl: IMG.waterfallForest },
      { id: 'ho-lak-dak-lak', name: 'Hồ Lắk', category: 'nature', description: 'Hồ nước ngọt tự nhiên lớn thứ hai Việt Nam, trải nghiệm thuyền độc mộc, buôn Jun và biệt điện Bảo Đại.', cost: 150000, durationHours: 3, bestTime: '15:30', lat: 12.4236, lng: 108.1656, imageUrl: IMG.riverKarst },
      { id: 'kdl-buon-don-dl', name: 'Khu du lịch Buôn Đôn', category: 'culture', description: 'Vùng đất huyền thoại gắn với cầu treo sông Sêrêpốk, nhà sàn cổ hơn 130 năm và văn hóa người M’Nông – Ê Đê.', cost: 100000, durationHours: 3, bestTime: '09:30', lat: 12.8975, lng: 107.7986, imageUrl: IMG.teaCountryside },
      { id: 'da-voi-me-dak-lak', name: 'Đá Voi Mẹ', category: 'landmark', description: 'Khối đá nguyên khối lớn nhất Việt Nam sừng sững giữa núi rừng Yang Tao với tầm nhìn 360 độ cực thoáng.', cost: 0, durationHours: 1.5, bestTime: '16:00', lat: 12.5019, lng: 108.2414, imageUrl: IMG.caveCanyon },
      { id: 'lang-ca-phe-trung-nguyen', name: 'Làng cà phê Trung Nguyên', category: 'food', description: 'Không gian sân vườn xanh mát với nhà rông cổ, bảo tàng cà phê và thưởng thức cà phê phin đậm vị Ban Mê.', cost: 90000, durationHours: 1.5, bestTime: '08:00', lat: 12.6942, lng: 108.0289, imageUrl: IMG.marketStreetFood },
      { id: 'vqg-yok-don-dl', name: 'VQG Yok Đôn', category: 'nature', description: 'Vườn quốc gia rừng khộp lớn bậc nhất Việt Nam nổi tiếng với tour quan sát voi thân thiện trong tự nhiên.', cost: 250000, durationHours: 4, bestTime: '08:00', lat: 12.885, lng: 107.6858, imageUrl: IMG.waterfallForest },
      { id: 'bun-do-com-lam-bmt', name: 'Bún đỏ & Cơm lam gà nướng Buôn Ma Thuột', category: 'food', description: 'Khám phá tô bún đỏ riêu cua nóng hổi phố Phan Đình Giót cùng cơm lam gà nướng chấm muối sả đậm đà.', cost: 130000, durationHours: 1.5, bestTime: '18:00', lat: 12.6819, lng: 108.0406, imageUrl: IMG.noodleSpecialty },
    ],
    localTransport: [
      { label: 'Taxi/Grab nội đô', price: 220000, note: 'Nhanh gọn quanh TP Buôn Ma Thuột, Bảo tàng Cà phê và Làng cà phê.' },
      { label: 'Thuê xe máy', price: 150000, note: 'Thoải mái chạy đi Thác Dray Nur (25km) và Buôn Đôn (40km).' },
      { label: 'Xe riêng đi Hồ Lắk / Yok Đôn', price: 900000, note: 'Hợp hành trình tuyến dài kết hợp Đá Voi Mẹ – Hồ Lắk.' },
    ],
  },

  'Đắk Nông': {
    center: 'Gia Nghĩa - Tà Đùng',
    provinceName: 'Đắk Nông',
    tagline: 'Hồ Tà Đùng Vịnh Hạ Long Tây Nguyên, hệ thống hang núi lửa Chư Bluk & đại thác Đray Sáp',
    bestSeason: 'Tháng 11 – Tháng 4',
    avgTemp: '20–28°C',
    accentColor: '#059669',
    startPoint: { name: 'Trung tâm TP Gia Nghĩa', lat: 12.0033, lng: 107.6908 },
    places: [
      { id: 'ho-ta-dung-dn', name: 'Hồ Tà Đùng - Vịnh Hạ Long Tây Nguyên', category: 'nature', description: 'Hơn 40 hòn đảo xanh nhấp nhô giữa mặt hồ rộng lớn, điểm săn mây và check-in trên cao đẹp ngoạn mục.', cost: 100000, durationHours: 3.5, bestTime: '06:30', lat: 11.8686, lng: 107.9814, imageUrl: IMG.riverKarst },
      { id: 'thac-dray-sap-dn', name: 'Thác Đray Sáp', category: 'nature', description: 'Thác Khói hùng vĩ cao gần 20m, rộng hơn 100m tạo màn sương mờ ảo giữa khu rừng đặc dụng xanh mướt.', cost: 40000, durationHours: 2, bestTime: '09:00', lat: 12.5358, lng: 107.8828, imageUrl: IMG.waterfallForest },
      { id: 'hang-nui-lua-chu-bluk', name: 'Công viên địa chất & Hang núi lửa Chư Bluk', category: 'nature', description: 'Hệ thống hang động núi lửa dài nhất Đông Nam Á thuộc Công viên địa chất toàn cầu UNESCO Đắk Nông.', cost: 150000, durationHours: 3.5, bestTime: '08:00', lat: 12.5094, lng: 107.8683, imageUrl: IMG.caveCanyon },
      { id: 'thac-lieng-nung-dn', name: 'Thác Liêng Nung', category: 'nature', description: 'Dòng thác một tầng cao 30m đổ qua vòm đá bazan hình tổ ong độc đáo ngay gần trung tâm Gia Nghĩa.', cost: 20000, durationHours: 1.5, bestTime: '10:00', lat: 11.9819, lng: 107.7428, imageUrl: IMG.waterfallForest },
      { id: 'thien-vien-truc-lam-dao-nguyen', name: 'Thiền viện Trúc Lâm Đạo Nguyên', category: 'culture', description: 'Không gian thiền môn thanh tịnh ẩn mình giữa rừng thông Nâm Nung mát lành quanh năm.', cost: 0, durationHours: 1.5, bestTime: '15:00', lat: 12.3136, lng: 107.7956, imageUrl: IMG.culturalCraft },
      { id: 'thac-luu-ly-dn', name: 'Thác Lưu Ly', category: 'nature', description: 'Con thác hoang sơ nhiều tầng len lỏi giữa rừng nguyên sinh Nâm Nung với bầu không khí trong lành.', cost: 20000, durationHours: 2, bestTime: '13:30', lat: 12.2264, lng: 107.6742, imageUrl: IMG.pineHighland },
    ],
    localTransport: [
      { label: 'Thuê xe máy', price: 150000, note: 'Chạy cung QL28 từ Gia Nghĩa đi Hồ Tà Đùng (~45km) ngắm cảnh cực đã.' },
      { label: 'Taxi Gia Nghĩa', price: 250000, note: 'Thuận tiện thăm Thác Liêng Nung và quanh trung tâm thành phố.' },
      { label: 'Xe riêng khám phá Công viên địa chất', price: 1000000, note: 'Rất cần khi đi tuyến Krông Nô – Đray Sáp – Chư Bluk.' },
    ],
  },
};

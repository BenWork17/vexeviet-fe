import type { CityGuide, LocalTransportOption, PlaceCategory, PlaceDetails } from '../types';

export interface QuickDestinationChip {
  id: string;
  label: string;
  destination: string;
  suggestedOrigin: string;
  accent: string;
  seasonTag: string;
}

export const QUICK_DESTINATIONS: QuickDestinationChip[] = [
  { id: 'danang', label: 'Đà Nẵng', destination: 'Đà Nẵng', suggestedOrigin: 'Huế', accent: '#0284C7', seasonTag: 'Biển & Cầu Rồng' },
  { id: 'hue', label: 'Huế', destination: 'Thừa Thiên Huế', suggestedOrigin: 'Đà Nẵng', accent: '#7C3AED', seasonTag: 'Di sản Cố đô' },
  { id: 'hoian', label: 'Hội An', destination: 'Quảng Nam', suggestedOrigin: 'Đà Nẵng', accent: '#D97706', seasonTag: 'Phố cổ đèn lồng' },
  { id: 'dalat', label: 'Đà Lạt', destination: 'Lâm Đồng', suggestedOrigin: 'Hồ Chí Minh', accent: '#059669', seasonTag: 'Săn mây & Thông reo' },
  { id: 'nhatrang', label: 'Nha Trang', destination: 'Khánh Hòa', suggestedOrigin: 'Hồ Chí Minh', accent: '#0EA5E9', seasonTag: 'Vịnh biển xanh' },
  { id: 'quangbinh', label: 'Quảng Bình', destination: 'Quảng Bình', suggestedOrigin: 'Huế', accent: '#0D9488', seasonTag: 'Kỳ quan hang động' },
  { id: 'sapa', label: 'Sa Pa', destination: 'Lào Cai', suggestedOrigin: 'Hà Nội', accent: '#10B981', seasonTag: 'Ruộng bậc thang' },
  { id: 'halong', label: 'Hạ Long', destination: 'Quảng Ninh', suggestedOrigin: 'Hà Nội', accent: '#0284C7', seasonTag: 'Vịnh di sản' },
  { id: 'hanoi', label: 'Hà Nội', destination: 'Hà Nội', suggestedOrigin: 'Quảng Ninh', accent: '#E11D48', seasonTag: 'Phố cổ & Ẩm thực' },
  { id: 'hcm', label: 'TP.HCM', destination: 'Hồ Chí Minh', suggestedOrigin: 'Lâm Đồng', accent: '#F97316', seasonTag: 'Nhịp sống sôi động' },
];

export const CITY_GUIDES: Record<string, CityGuide> = {
  'Đà Nẵng': {
    center: 'Trung tâm Đà Nẵng',
    provinceName: 'Đà Nẵng',
    tagline: 'Biển xanh Mỹ Khê, bán đảo Sơn Trà & nhịp cầu sông Hàn',
    bestSeason: 'Tháng 3 – Tháng 8',
    avgTemp: '27–31°C',
    accentColor: '#0284C7',
    startPoint: { name: 'Khách sạn trung tâm Đà Nẵng', lat: 16.0678, lng: 108.2208 },
    places: [
      { id: 'dragon-bridge', name: 'Cầu Rồng', category: 'landmark', description: 'Biểu tượng thành phố, đẹp nhất vào buổi tối khi phun lửa cuối tuần.', cost: 0, durationHours: 1, bestTime: '19:30', lat: 16.0613, lng: 108.227, wikiSlug: 'Dragon_Bridge,_Da_Nang,_Vietnam', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4a/C%E1%BA%A7u_R%E1%BB%93ng.jpg/960px-C%E1%BA%A7u_R%E1%BB%93ng.jpg' },
      { id: 'my-khe', name: 'Biển Mỹ Khê', category: 'beach', description: 'Tắm biển, ngắm bình minh và ăn hải sản tươi ven bờ cát trắng.', cost: 50000, durationHours: 2, bestTime: '05:30', lat: 16.0641, lng: 108.2475, wikiSlug: 'My_Khe_beach_2', imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=960' },
      { id: 'son-tra', name: 'Bán đảo Sơn Trà', category: 'nature', description: 'Cung đường ven biển tuyệt đẹp, rừng nguyên sinh và điểm ngắm vịnh.', cost: 80000, durationHours: 3, bestTime: '08:00', lat: 16.1188, lng: 108.2875, wikiSlug: 'Son_Tra_Da_Nang', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Ban_dao_Son_Tra.jpg/960px-Ban_dao_Son_Tra.jpg' },
      { id: 'ngu-hanh-son', name: 'Ngũ Hành Sơn', category: 'culture', description: 'Quần thể hang động, chùa cổ và làng đá mỹ nghệ Non Nước.', cost: 80000, durationHours: 2, bestTime: '15:00', lat: 15.9955, lng: 108.2591, wikiSlug: 'Ngu_Hanh_Son_Da_Nang', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Ngu_hanh_son_toan_canh.jpg/960px-Ngu_hanh_son_toan_canh.jpg' },
      { id: 'seafood', name: 'Hải sản Mỹ Khê', category: 'food', description: 'Bữa tối hải sản tươi sống ven biển Mỹ Khê, đậm vị miền Trung.', cost: 250000, durationHours: 1.5, bestTime: '18:00', lat: 16.0677, lng: 108.2459, wikiSlug: 'Seafood_restaurant_in_Da_Nang', imageUrl: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&q=80&w=960' },
      { id: 'con-market', name: 'Chợ Cồn', category: 'food', description: 'Thiên đường ăn vặt bánh xèo, ốc hút, kem bơ và đặc sản làm quà.', cost: 120000, durationHours: 1.5, bestTime: '16:00', lat: 16.0718, lng: 108.2177, wikiSlug: 'Cho_Con_Da_Nang', imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=960' },
      { id: 'ba-na-hills', name: 'Bà Nà Hills', category: 'landmark', description: 'Khu du lịch trên đỉnh núi Chúa với Cầu Vàng và cáp treo xuyên mây.', cost: 750000, durationHours: 4, bestTime: '08:00', lat: 16.0189, lng: 107.9969, wikiSlug: 'Golden_Bridge_(Ba_Na_Hills)', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Golden_Bridge_at_Ba_Na_Hills_20250718.jpg/960px-Golden_Bridge_at_Ba_Na_Hills_20250718.jpg' },
      { id: 'linh-ung-pagoda', name: 'Chùa Linh Ứng', category: 'culture', description: 'Ngôi chùa nổi tiếng trên sườn Sơn Trà với tượng Quan Âm hướng biển.', cost: 0, durationHours: 1.5, bestTime: '10:00', lat: 16.1006, lng: 108.2771, wikiSlug: 'Chua_Linh_Ung_Son_Tra', imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Linh_Ung_Pagoda_18.jpg/960px-Linh_Ung_Pagoda_18.jpg' },
    ],
    localTransport: [
      { label: 'Grab/taxi nội đô', price: 350000, note: 'Phù hợp nhóm 2-4 người, linh hoạt theo điểm đã chọn.' },
      { label: 'Thuê xe máy', price: 180000, note: 'Tiết kiệm, hợp lịch Cầu Rồng - Mỹ Khê - Chợ Cồn.' },
      { label: 'Xe riêng theo ngày', price: 900000, note: 'Tốt cho gia đình hoặc lịch Sơn Trà - Ngũ Hành Sơn.' },
    ],
  },
  'Quảng Bình': {
    center: 'Đồng Hới - Quảng Bình',
    provinceName: 'Quảng Bình',
    tagline: 'Vương quốc hang động Phong Nha & bãi biển Nhật Lệ nguyên sơ',
    bestSeason: 'Tháng 3 – Tháng 8',
    avgTemp: '26–32°C',
    accentColor: '#0D9488',
    startPoint: { name: 'Khách sạn trung tâm Đồng Hới', lat: 17.4689, lng: 106.6223 },
    places: [
      { id: 'nhat-le', name: 'Biển Nhật Lệ', category: 'beach', description: 'Bãi cát mịn thoáng đãng, tắm biển và đón hoàng hôn cuối ngày.', cost: 70000, durationHours: 2, bestTime: '16:30', lat: 17.485, lng: 106.6325, wikiSlug: 'Nhat_Le_beach_Quang_Binh', imageUrl: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&q=80&w=960' },
      { id: 'phong-nha', name: 'Phong Nha - Kẻ Bàng', category: 'nature', description: 'Di sản thiên nhiên thế giới với sông Son và hệ thống hang động kỳ vĩ.', cost: 450000, durationHours: 5, bestTime: '08:00', lat: 17.5906, lng: 106.2836, wikiSlug: 'Phong_Nha-Ke_Bang_National_Park', imageUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=960' },
      { id: 'thien-duong', name: 'Động Thiên Đường', category: 'nature', description: 'Hang động khô dài nhất châu Á với thạch nhũ lộng lẫy.', cost: 300000, durationHours: 3, bestTime: '09:00', lat: 17.5203, lng: 106.2269, wikiSlug: 'Paradise_Cave,_Vietnam', imageUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&q=80&w=960' },
      { id: 'quang-phu', name: 'Đồi cát Quang Phú', category: 'landmark', description: 'Trượt cát, săn ảnh ánh nắng chiều trên những triền cát trắng.', cost: 60000, durationHours: 1.5, bestTime: '16:00', lat: 17.5347, lng: 106.6043, wikiSlug: 'Quang_Phu_sand_dunes', imageUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&q=80&w=960' },
      { id: 'dong-hoi-food', name: 'Hải sản Đồng Hới', category: 'food', description: 'Hải sản tươi, cháo canh và bánh bột lọc Quảng Bình.', cost: 220000, durationHours: 1.5, bestTime: '18:30', lat: 17.4832, lng: 106.6228, wikiSlug: 'Dong_Hoi_seafood', imageUrl: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&q=80&w=960' },
    ],
    localTransport: [
      { label: 'Taxi/Grab nội đô', price: 250000, note: 'Tốt cho Nhật Lệ, Quang Phú, trung tâm Đồng Hới.' },
      { label: 'Thuê xe máy', price: 160000, note: 'Tiết kiệm nếu chỉ đi quanh Đồng Hới.' },
      { label: 'Xe tour Phong Nha', price: 650000, note: 'Nên chọn nếu đi hang động vì quãng đường xa.' },
    ],
  },
  'Huế': {
    center: 'Trung tâm Huế',
    provinceName: 'Thừa Thiên Huế',
    tagline: 'Cố đô trầm mặc bên dòng sông Hương và ẩm thực cung đình',
    bestSeason: 'Tháng 1 – Tháng 4',
    avgTemp: '22–28°C',
    accentColor: '#7C3AED',
    startPoint: { name: 'Khách sạn trung tâm Huế', lat: 16.4635, lng: 107.5904 },
    places: [
      { id: 'dai-noi', name: 'Đại Nội Huế', category: 'culture', description: 'Quần thể hoàng thành triều Nguyễn, kiến trúc cung đình uy nghiêm.', cost: 200000, durationHours: 3, bestTime: '08:00', lat: 16.4692, lng: 107.5777, wikiSlug: 'Imperial_City,_Hue', imageUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&q=80&w=960' },
      { id: 'thien-mu', name: 'Chùa Thiên Mụ', category: 'culture', description: 'Ngôi chùa cổ kính với tháp Phước Duyên soi bóng xuống sông Hương.', cost: 30000, durationHours: 1.5, bestTime: '15:30', lat: 16.4536, lng: 107.5457, wikiSlug: 'Thien_Mu_Pagoda', imageUrl: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&q=80&w=960' },
      { id: 'song-huong', name: 'Sông Hương & Cầu Trường Tiền', category: 'landmark', description: 'Dạo thuyền rồng nghe ca Huế và ngắm cầu Trường Tiền lên đèn.', cost: 150000, durationHours: 1.5, bestTime: '19:00', lat: 16.4661, lng: 107.5927, wikiSlug: 'Perfume_River', imageUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=960' },
      { id: 'bun-bo', name: 'Phố ẩm thực Bún bò Huế', category: 'food', description: 'Bún bò Huế chuẩn vị sả ruốc, bánh bèo nậm lọc và chè hẻm.', cost: 60000, durationHours: 1, bestTime: '07:00', lat: 16.4637, lng: 107.5909, wikiSlug: 'Bun_bo_Hue', imageUrl: 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&q=80&w=960' },
      { id: 'tu-duc-tomb', name: 'Lăng Tự Đức', category: 'culture', description: 'Kiến trúc lăng tẩm nên thơ hòa mình giữa hồ sen và rừng thông.', cost: 150000, durationHours: 2, bestTime: '14:00', lat: 16.42, lng: 107.579, wikiSlug: 'Tomb_of_Tu_Duc', imageUrl: 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&q=80&w=960' },
    ],
    localTransport: [
      { label: 'Taxi nội đô', price: 280000, note: 'Hợp nhóm nhỏ và lịch Đại Nội - Thiên Mụ.' },
      { label: 'Thuê xe máy', price: 150000, note: 'Linh hoạt, phù hợp đi lăng tẩm và quán ăn.' },
      { label: 'Xích lô/kết hợp đi bộ', price: 250000, note: 'Hợp khu Đại Nội và phố trung tâm.' },
    ],
  },
  'Hội An': {
    center: 'Phố cổ Hội An',
    provinceName: 'Quảng Nam',
    tagline: 'Phố tường vàng rực rỡ đèn lồng bên dòng sông Hoài',
    bestSeason: 'Tháng 2 – Tháng 7',
    avgTemp: '25–30°C',
    accentColor: '#D97706',
    startPoint: { name: 'Khách sạn trung tâm Hội An', lat: 15.8812, lng: 108.3382 },
    places: [
      { id: 'ancient-town', name: 'Phố cổ Hội An', category: 'culture', description: 'Di sản văn hóa thế giới, dạo phố đèn lồng và thả hoa đăng sông Hoài.', cost: 120000, durationHours: 3, bestTime: '16:00', lat: 15.8794, lng: 108.336, wikiSlug: 'Hoi_An_Ancient_Town', imageUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&q=80&w=960' },
      { id: 'japanese-bridge', name: 'Chùa Cầu', category: 'landmark', description: 'Biểu tượng kiến trúc giao thoa Nhật – Hoa – Việt giữa lòng phố cổ.', cost: 0, durationHours: 1, bestTime: '17:00', lat: 15.8769, lng: 108.3339, wikiSlug: 'Japanese_Bridge,_Hoi_An', imageUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=960' },
      { id: 'an-bang-beach', name: 'Biển An Bàng', category: 'beach', description: 'Bãi biển yên bình cách phố cổ 4km, lý tưởng để chill và tắm biển.', cost: 50000, durationHours: 2, bestTime: '06:30', lat: 15.9128, lng: 108.3401, imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=960' },
      { id: 'cao-lau-food', name: 'Ẩm thực Cao lầu & Mót', category: 'food', description: 'Thưởng thức cao lầu, cơm gà phố Hội và nước thảo mộc Mót.', cost: 100000, durationHours: 1.5, bestTime: '12:00', lat: 15.8781, lng: 108.3315, imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=960' },
      { id: 'thanh-ha-pottery', name: 'Làng gốm Thanh Hà', category: 'culture', description: 'Làng nghề gốm 500 năm tuổi bên sông Thu Bồn, tự tay nặn gốm.', cost: 35000, durationHours: 2, bestTime: '09:00', lat: 15.888, lng: 108.319, wikiSlug: 'Thanh_Ha_Pottery_Village', imageUrl: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&q=80&w=960' },
    ],
    localTransport: [
      { label: 'Đi bộ/Xe đạp', price: 0, note: 'Tốt nhất để khám phá phố cổ.' },
      { label: 'Taxi/Grab', price: 100000, note: 'Phù hợp di chuyển ra biển An Bàng & làng gốm.' },
    ],
  },
  'Hà Nội': {
    center: 'Trung tâm Hà Nội',
    provinceName: 'Hà Nội',
    tagline: '36 phố phường ngàn năm văn hiến, cà phê trứng & hương cốm thu',
    bestSeason: 'Tháng 9 – Tháng 11',
    avgTemp: '20–27°C',
    accentColor: '#E11D48',
    startPoint: { name: 'Khách sạn khu Hoàn Kiếm', lat: 21.0278, lng: 105.845 },
    places: [
      { id: 'hoan-kiem-lake', name: 'Hồ Hoàn Kiếm & Đền Ngọc Sơn', category: 'nature', description: 'Trái tim Thủ đô, dạo bộ quanh hồ và chụp ảnh cầu Thê Húc đỏ rực.', cost: 50000, durationHours: 1.5, bestTime: '06:00', lat: 21.0288, lng: 105.8522, wikiSlug: 'Hoan_Kiem_Lake', imageUrl: 'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?auto=format&fit=crop&q=80&w=960' },
      { id: 'temple-of-literature', name: 'Văn Miếu - Quốc Tử Giám', category: 'culture', description: 'Trường đại học đầu tiên của Việt Nam với kiến trúc cổ thanh tịnh.', cost: 70000, durationHours: 1.5, bestTime: '09:00', lat: 21.0288, lng: 105.8342, wikiSlug: 'Temple_of_Literature,_Hanoi', imageUrl: 'https://images.unsplash.com/photo-1555921015-5532091f6026?auto=format&fit=crop&q=80&w=960' },
      { id: 'old-quarter', name: 'Phố cổ Hà Nội & Tạ Hiện', category: 'food', description: 'Khám phá phở bò, bún chả, cà phê trứng và phố đi bộ sôi động.', cost: 150000, durationHours: 2.5, bestTime: '18:00', lat: 21.0338, lng: 105.852, wikiSlug: 'Hanoi_Old_Quarter', imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=960' },
      { id: 'ho-chi-minh-mausoleum', name: 'Quảng trường Ba Đình & Lăng Bác', category: 'landmark', description: 'Công trình lịch sử thiêng liêng và khuôn viên phủ Chủ tịch rợp bóng cây.', cost: 0, durationHours: 1.5, bestTime: '07:30', lat: 21.0368, lng: 105.834, wikiSlug: 'Ho_Chi_Minh_Mausoleum', imageUrl: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&q=80&w=960' },
      { id: 'west-lake', name: 'Hồ Tây & Chùa Trấn Quốc', category: 'nature', description: 'Đạp xe đón gió hồ Tây và ngắm hoàng hôn rực rỡ bên chùa cổ.', cost: 40000, durationHours: 2, bestTime: '17:00', lat: 21.0478, lng: 105.8367, imageUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=960' },
    ],
    localTransport: [
      { label: 'Đi bộ/Xe đạp', price: 0, note: 'Tốt nhất để khám phá phố cổ và Hồ Gươm.' },
      { label: 'Taxi/Grab', price: 150000, note: 'Phù hợp di chuyển giữa các điểm xa.' },
      { label: 'Xe buýt', price: 7000, note: 'Tiết kiệm, phù hợp tuyến phổ biến.' },
    ],
  },
  'Hồ Chí Minh': {
    center: 'Trung tâm TP.HCM',
    provinceName: 'Hồ Chí Minh',
    tagline: 'Kiến trúc Đông Dương, phố ẩm thực đêm & nhịp sống năng động',
    bestSeason: 'Tháng 12 – Tháng 4',
    avgTemp: '27–33°C',
    accentColor: '#F97316',
    startPoint: { name: 'Khách sạn Quận 1 - TP.HCM', lat: 10.7745, lng: 106.7019 },
    places: [
      { id: 'notre-dame-cathedral', name: 'Nhà thờ Đức Bà & Bưu điện TP', category: 'landmark', description: 'Cụm kiến trúc Pháp cổ gạch đỏ biểu tượng ngay trung tâm Quận 1.', cost: 0, durationHours: 1, bestTime: '08:00', lat: 10.7797, lng: 106.699, wikiSlug: 'Notre-Dame_Cathedral_Basilica_of_Saigon', imageUrl: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&q=80&w=960' },
      { id: 'ben-thanh-market', name: 'Chợ Bến Thành', category: 'food', description: 'Biểu tượng thương mại Sài Gòn với đủ món ngon ba miền và cà phê sữa đá.', cost: 150000, durationHours: 2, bestTime: '10:00', lat: 10.7729, lng: 106.698, wikiSlug: 'Ben_Thanh_Market', imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=960' },
      { id: 'reunification-palace', name: 'Dinh Độc Lập', category: 'culture', description: 'Di tích lịch sử quốc gia đặc biệt giữa công viên xanh mát.', cost: 65000, durationHours: 1.5, bestTime: '09:00', lat: 10.7787, lng: 106.6953, wikiSlug: 'Independence_Palace', imageUrl: 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&q=80&w=960' },
      { id: 'nguyen-hue-street', name: 'Phố đi bộ Nguyễn Huệ & Bến Bạch Đằng', category: 'landmark', description: 'Không gian dạo phố sôi động, ngắm tòa nhà Landmark & du thuyền sông Sài Gòn.', cost: 100000, durationHours: 2, bestTime: '19:00', lat: 10.7734, lng: 106.7042, imageUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&q=80&w=960' },
    ],
    localTransport: [
      { label: 'Taxi/Grab', price: 180000, note: 'Linh hoạt di chuyển trong thành phố.' },
      { label: 'Xe buýt', price: 6000, note: 'Tiết kiệm, phù hợp tuyến phổ biến.' },
    ],
  },
  'Nha Trang': {
    center: 'Trung tâm Nha Trang',
    provinceName: 'Khánh Hòa',
    tagline: 'Vịnh biển xanh ngọc, đảo Hòn Tre và di tích tháp Chăm cổ',
    bestSeason: 'Tháng 3 – Tháng 9',
    avgTemp: '26–31°C',
    accentColor: '#0EA5E9',
    startPoint: { name: 'Khách sạn đường Trần Phú', lat: 12.2408, lng: 109.1945 },
    places: [
      { id: 'nha-trang-beach', name: 'Bãi biển Trần Phú Nha Trang', category: 'beach', description: 'Dải cát vàng ôm trọn vịnh biển trong xanh, nhiều hoạt động thể thao biển.', cost: 0, durationHours: 2.5, bestTime: '06:00', lat: 12.2388, lng: 109.1967, wikiSlug: 'Nha_Trang_Beach', imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=960' },
      { id: 'po-nagar-cham-towers', name: 'Tháp Bà Ponagar', category: 'culture', description: 'Quần thể kiến trúc Chăm Pa cổ kính nhìn ra cửa sông Cái.', cost: 30000, durationHours: 1.5, bestTime: '14:00', lat: 12.2654, lng: 109.1954, wikiSlug: 'Po_Nagar_Cham_Towers', imageUrl: 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&q=80&w=960' },
      { id: 'vinpearl-land', name: 'VinWonders Hòn Tre', category: 'landmark', description: 'Tổ hợp vui chơi giải trí đảo Hòn Tre với cáp treo vượt biển.', cost: 880000, durationHours: 5, bestTime: '09:00', lat: 12.221, lng: 109.239, wikiSlug: 'Vinpearl_Land_Nha_Trang', imageUrl: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&q=80&w=960' },
      { id: 'nha-trang-seafood', name: 'Phố hải sản Tháp Bà & Nem nướng', category: 'food', description: 'Thưởng thức nem nướng Ninh Hòa, bún cá sứa và hải sản tươi.', cost: 220000, durationHours: 1.5, bestTime: '18:30', lat: 12.2632, lng: 109.1978, imageUrl: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&q=80&w=960' },
      { id: 'hon-chong', name: 'Hòn Chồng', category: 'nature', description: 'Quần thể đá tự nhiên sát biển với góc ngắm toàn vịnh Nha Trang.', cost: 30000, durationHours: 1.5, bestTime: '16:30', lat: 12.2735, lng: 109.2055, imageUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&q=80&w=960' },
    ],
    localTransport: [
      { label: 'Taxi/Grab', price: 200000, note: 'Phù hợp di chuyển giữa các điểm.' },
      { label: 'Xe máy', price: 150000, note: 'Linh hoạt khám phá thành phố và ven biển.' },
    ],
  },
  'Đà Lạt': {
    center: 'Trung tâm Đà Lạt',
    provinceName: 'Lâm Đồng',
    tagline: 'Thành phố ngàn hoa, đồi thông sương sớm và cà phê săn mây',
    bestSeason: 'Tháng 11 – Tháng 4',
    avgTemp: '15–23°C',
    accentColor: '#059669',
    startPoint: { name: 'Khách sạn khu Hòa Bình - Đà Lạt', lat: 11.9432, lng: 108.4382 },
    places: [
      { id: 'xuan-huong-lake', name: 'Hồ Xuân Hương & Quảng trường Lâm Viên', category: 'nature', description: 'Dạo bộ bên mặt hồ sương sớm và check-in nụ hoa Atiso biểu tượng.', cost: 0, durationHours: 1.5, bestTime: '07:00', lat: 11.9404, lng: 108.4459, wikiSlug: 'Xuan_Huong_Lake', imageUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&q=80&w=960' },
      { id: 'valley-of-love', name: 'Thung lũng Tình Yêu', category: 'landmark', description: 'Đồi thông xanh mướt, hồ Đa Thiện và vườn hoa rực rỡ sắc màu.', cost: 250000, durationHours: 2.5, bestTime: '09:30', lat: 11.9765, lng: 108.45, wikiSlug: 'Valley_of_Love,_Da_Lat', imageUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&q=80&w=960' },
      { id: 'dalat-night-market', name: 'Chợ đêm Đà Lạt & Lẩu gà lá é', category: 'food', description: 'Bánh tráng nướng, sữa đậu nành nóng và lẩu gà lá é giữa trời se lạnh.', cost: 180000, durationHours: 2, bestTime: '18:30', lat: 11.9424, lng: 108.4375, imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=960' },
      { id: 'tuyen-lam-lake', name: 'Hồ Tuyền Lâm & Thiền viện Trúc Lâm', category: 'nature', description: 'Chèo SUP giữa rừng thông tĩnh lặng và viếng thiền viện trên núi Phượng Hoàng.', cost: 120000, durationHours: 2.5, bestTime: '14:30', lat: 11.9038, lng: 108.4342, imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=960' },
      { id: 'cu-lan-village', name: 'Làng Cù Lần', category: 'culture', description: 'Ngôi làng sinh thái giữa thung lũng rừng thông và suối trong.', cost: 100000, durationHours: 3, bestTime: '09:00', lat: 12.049, lng: 108.399, wikiSlug: 'Cu_Lan_Village', imageUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=960' },
    ],
    localTransport: [
      { label: 'Taxi/Grab', price: 180000, note: 'Phù hợp di chuyển giữa các điểm.' },
      { label: 'Xe máy', price: 120000, note: 'Linh hoạt khám phá đồi thông và quán cà phê.' },
    ],
  },
  'Sa Pa': {
    center: 'Thị xã Sa Pa - Lào Cai',
    provinceName: 'Lào Cai',
    tagline: 'Đỉnh Fansipan mây phủ, bản Cát Cát và ruộng bậc thang Mường Hoa',
    bestSeason: 'Tháng 9 – Tháng 11 & Tháng 3 – 5',
    avgTemp: '12–21°C',
    accentColor: '#10B981',
    startPoint: { name: 'Quảng trường Nhà thờ Đá Sa Pa', lat: 22.3356, lng: 103.8419 },
    places: [
      { id: 'sapa-stone-church', name: 'Nhà thờ Đá Sa Pa', category: 'landmark', description: 'Biểu tượng kiến trúc đá cổ ngay trung tâm thị xã sương mù.', cost: 0, durationHours: 1, bestTime: '08:00', lat: 22.3356, lng: 103.8419, imageUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=960' },
      { id: 'cat-cat-village', name: 'Bản Cát Cát', category: 'culture', description: 'Làng văn hóa người H’Mông với thác Tiên Sa và guồng nước gỗ.', cost: 150000, durationHours: 2.5, bestTime: '09:30', lat: 22.327, lng: 103.8315, imageUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&q=80&w=960' },
      { id: 'fansipan-cable', name: 'Cáp treo Fansipan Legend', category: 'nature', description: 'Chinh phục nóc nhà Đông Dương 3.143m giữa biển mây hùng vĩ.', cost: 800000, durationHours: 4, bestTime: '07:30', lat: 22.3033, lng: 103.775, imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=960' },
      { id: 'sapa-hotpot', name: 'Lẩu cá hồi & Đồ nướng Sa Pa', category: 'food', description: 'Thưởng thức cá hồi vân tươi, thắng cố và đồ nướng phố Cầu Mây.', cost: 250000, durationHours: 1.5, bestTime: '18:30', lat: 22.3342, lng: 103.8442, imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=960' },
    ],
    localTransport: [
      { label: 'Xe máy', price: 150000, note: 'Phù hợp chạy thung lũng Mường Hoa & đèo Ô Quy Hồ.' },
      { label: 'Taxi/Xe điện', price: 220000, note: 'Tiện lợi khi trời có sương mù.' },
    ],
  },
  'Hạ Long': {
    center: 'Bãi Cháy - Hạ Long',
    provinceName: 'Quảng Ninh',
    tagline: 'Kỳ quan vịnh đá vôi xanh ngọc, du thuyền & ẩm thực chả mực',
    bestSeason: 'Tháng 4 – Tháng 10',
    avgTemp: '24–30°C',
    accentColor: '#0284C7',
    startPoint: { name: 'Cảng tàu khách Quốc tế Hạ Long', lat: 20.951, lng: 107.0496 },
    places: [
      { id: 'halong-bay', name: 'Vịnh Hạ Long & Hang Sửng Sốt', category: 'nature', description: 'Du thuyền giữa hàng nghìn đảo đá vôi kỳ vĩ và chèo kayak trên vịnh.', cost: 650000, durationHours: 4.5, bestTime: '08:00', lat: 20.8448, lng: 107.0956, imageUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=960' },
      { id: 'bai-chay-beach', name: 'Biển Bãi Cháy', category: 'beach', description: 'Bãi biển rộng đẹp, đường dạo bộ ven vịnh và cầu Bãi Cháy rực sáng đêm.', cost: 0, durationHours: 2, bestTime: '16:30', lat: 20.9598, lng: 107.0445, imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=960' },
      { id: 'quang-ninh-museum', name: 'Bảo tàng Quảng Ninh', category: 'culture', description: 'Công trình kính đen ấn tượng bên vịnh, tái hiện lịch sử đất mỏ & biển cả.', cost: 40000, durationHours: 1.5, bestTime: '14:00', lat: 20.9498, lng: 107.0953, imageUrl: 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&q=80&w=960' },
      { id: 'halong-seafood', name: 'Chợ Hạ Long & Chả mực giã tay', category: 'food', description: 'Thưởng thức bánh cuốn chả mực nóng hổi, sam biển và sá sùng.', cost: 200000, durationHours: 1.5, bestTime: '18:30', lat: 20.9522, lng: 107.0748, imageUrl: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&q=80&w=960' },
    ],
    localTransport: [
      { label: 'Taxi/Grab', price: 200000, note: 'Tiện di chuyển giữa Bãi Cháy và Hòn Gai.' },
      { label: 'Xe máy', price: 150000, note: 'Thoải mái chạy đường bao biển Trần Quốc Nghiễn.' },
    ],
  },
};

export const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  landmark: 'Danh thắng',
  beach: 'Biển & Vịnh',
  food: 'Ẩm thực',
  culture: 'Văn hóa',
  nature: 'Thiên nhiên',
};

export const CITY_TRANSPORT_OPTIONS: LocalTransportOption[] = [
  { id: 'walk', label: 'Đi bộ', price: 0, note: 'Phù hợp các điểm gần nhau, tiết kiệm chi phí.' },
  { id: 'motorbike', label: 'Xe máy', price: 0, note: 'Linh hoạt nhất cho lịch trình nội đô.' },
  { id: 'car4', label: 'Ô tô 4 chỗ', price: 0, note: 'Thoải mái cho nhóm nhỏ hoặc gia đình.' },
  { id: 'car7', label: 'Ô tô 7 chỗ', price: 0, note: 'Thoải mái cho nhóm lớn hơn hoặc gia đình.' },
  { id: 'bus', label: 'Xe buýt', price: 0, note: 'Tiết kiệm, phù hợp tuyến phổ biến trong thành phố.' },
];

export const PLACE_DETAILS: Record<string, PlaceDetails> = {
  'my-khe': {
    desc: 'Một trong những bãi biển đẹp nhất châu Á với bờ cát trắng dài 30km. Nước biển trong, sóng vừa phải và có nhiều hàng quán ven biển.',
    tip: 'Đến trước 7h sáng để có không gian thoáng, tránh giờ cao điểm 9h-11h.',
    hours: 'Mở cửa cả ngày',
    activities: ['Lướt sóng buổi sáng sớm', 'Thuê dù nằm nghỉ', 'Xem hoàng hôn 17h-18h'],
    keywords: ['My Khe beach Vietnam', 'Da Nang beach', 'Vietnam beach sunset', 'beach waves Vietnam'],
    photoId: '1559592413-7cec4d0cae2b',
  },
  'dragon-bridge': {
    desc: 'Biểu tượng của Đà Nẵng, phun lửa và nước vào 21h thứ 6, thứ 7 và Chủ nhật hàng tuần. Khu vực hai bên bờ sông rất hợp để đi bộ buổi tối.',
    tip: 'Đến lúc 20h30 để có vị trí đẹp xem phun lửa, đứng phía đầu rồng đường Trần Hưng Đạo.',
    hours: 'Cả ngày, phun lửa: 21:00 T6-CN',
    activities: ['Chụp ảnh đêm', 'Xem phun lửa cuối tuần', 'Đi bộ ven sông Hàn'],
    keywords: ['Dragon Bridge Danang', 'Da Nang night bridge', 'Han river Vietnam', 'Vietnam city bridge'],
    photoId: '1598970434795-0c54fe7c0648',
  },
  'ngu-hanh-son': {
    desc: 'Quần thể 5 ngọn núi đá cẩm thạch huyền bí với hệ thống hang động và chùa chiền. Đây là điểm kết hợp tốt giữa văn hóa, tâm linh và ngắm cảnh.',
    tip: 'Leo núi Thủy Sơn để có view đẹp nhất, mang giày đế bằng chắc chắn.',
    hours: '7:00 - 17:30',
    activities: ['Leo núi Thủy Sơn', 'Tham quan hang động', 'Ghé làng đá mỹ nghệ'],
    keywords: ['Marble Mountains Danang', 'Vietnam cave temple', 'Da Nang pagoda', 'Vietnam marble mountain'],
    photoId: '1596422846543-75c6fc197f07',
  },
  'son-tra': {
    desc: 'Bán đảo Sơn Trà có cung đường ven biển đẹp, nhiều điểm ngắm cảnh và hệ sinh thái rừng tự nhiên. Nếu may mắn có thể gặp voọc chà vá chân nâu.',
    tip: 'Kết hợp tham quan Chùa Linh Ứng cùng ngày, thuê xe số hoặc ô tô sẽ an toàn hơn trên dốc.',
    hours: '6:00 - 18:00',
    activities: ['Chạy xe cung ven biển', 'Ngắm cảnh từ đỉnh Bàn Cờ', 'Tìm voọc chà vá'],
    keywords: ['Son Tra peninsula', 'Da Nang peninsula beach', 'Vietnam coastal road', 'Vietnam nature viewpoint'],
    photoId: '1559827260-dc66d52bef19',
  },
  'seafood': {
    desc: 'Các nhà hàng hải sản gần Mỹ Khê phục vụ món tươi sống, phù hợp cho bữa tối sau khi tắm biển. Nên hỏi giá trước khi gọi món theo kg.',
    tip: 'Chọn quán đông khách địa phương và kiểm tra giá hải sản trước khi chế biến.',
    hours: '10:00 - 23:00',
    activities: ['Ăn hải sản tươi', 'Gọi món theo kg', 'Dạo biển sau bữa tối'],
    keywords: ['Vietnam seafood restaurant', 'Da Nang seafood', 'fresh seafood Vietnam', 'beach restaurant Vietnam'],
    photoId: '1555396273-367ea4eb4db5',
  },
  'con-market': {
    desc: 'Chợ Cồn là điểm ăn vặt và mua đặc sản nổi tiếng ở trung tâm Đà Nẵng. Không gian đông vui, nhiều món địa phương giá dễ tiếp cận.',
    tip: 'Đi tầm 15h-17h để thử nhiều món ăn vặt và tránh quá đông buổi trưa.',
    hours: '7:00 - 19:30',
    activities: ['Ăn vặt địa phương', 'Mua đặc sản', 'Khám phá chợ truyền thống'],
    keywords: ['Vietnam market food', 'Da Nang market', 'Vietnam street food', 'local market Vietnam'],
    photoId: '1555396273-367ea4eb4db5',
  },
  'dai-noi': {
    desc: 'Đại Nội Huế là trung tâm di sản cung đình, phù hợp để tìm hiểu lịch sử triều Nguyễn. Khuôn viên rộng nên cần chuẩn bị thời gian tham quan thoải mái.',
    tip: 'Đi buổi sáng sớm, thuê thuyết minh hoặc audio guide để hiểu rõ các công trình.',
    hours: '7:00 - 17:30',
    activities: ['Tham quan cung điện', 'Nghe thuyết minh', 'Chụp ảnh cổ phục'],
    keywords: ['Hue Imperial City', 'Vietnam palace', 'Hue citadel', 'Vietnam heritage'],
    photoId: '1528127269322-539801943592',
  },
  'thien-mu': {
    desc: 'Chùa Thiên Mụ nằm bên sông Hương, nổi bật với tháp Phước Duyên và không gian yên tĩnh. Đây là điểm dừng đẹp vào buổi chiều.',
    tip: 'Kết hợp đi thuyền sông Hương để có trải nghiệm nhẹ nhàng hơn.',
    hours: '6:00 - 18:00',
    activities: ['Vãn cảnh chùa', 'Đi thuyền sông Hương', 'Ngắm hoàng hôn'],
    keywords: ['Thien Mu pagoda', 'Hue pagoda', 'Vietnam temple river', 'Perfume river Hue'],
    photoId: '1550159930-40066082a4fc',
  },
  'song-huong': {
    desc: 'Sông Hương là trục cảnh quan thơ mộng của Huế, hợp để dạo bộ hoặc đi thuyền nghe ca Huế. Buổi tối khu vực cầu Trường Tiền rất dễ chịu.',
    tip: 'Đi sau 18h để ngắm đèn cầu Trường Tiền và không khí mát hơn.',
    hours: 'Mở cửa cả ngày',
    activities: ['Dạo bộ ven sông', 'Đi thuyền rồng', 'Nghe ca Huế'],
    keywords: ['Perfume river Hue', 'Hue river night', 'Vietnam river boat', 'Truong Tien bridge'],
    photoId: '1528127269322-539801943592',
  },
  'bun-bo': {
    desc: 'Bún bò Huế là món đặc trưng nên thử ngay trong trung tâm thành phố. Hương vị đậm, cay nhẹ và thường ngon nhất vào buổi sáng.',
    tip: 'Chọn quán địa phương đông khách, gọi tô vừa nếu muốn thử thêm nhiều món khác.',
    hours: '6:00 - 21:00',
    activities: ['Ăn sáng địa phương', 'Thử món cay', 'Ghé quán lâu năm'],
    keywords: ['Bun bo Hue', 'Vietnam noodle soup', 'Hue food', 'Vietnam street food'],
    photoId: '1555396273-367ea4eb4db5',
  },
  'nhat-le': {
    desc: 'Biển Nhật Lệ có bãi cát thoáng và không khí nhẹ nhàng, hợp để dạo biển cuối ngày. Hải sản gần biển là lựa chọn tốt cho bữa tối.',
    tip: 'Đi chiều muộn để ngắm hoàng hôn và ăn hải sản sau khi tắm biển.',
    hours: 'Mở cửa cả ngày',
    activities: ['Tắm biển', 'Ăn hải sản', 'Ngắm hoàng hôn'],
    keywords: ['Nhat Le beach', 'Dong Hoi beach', 'Vietnam beach sunset', 'Quang Binh beach'],
    photoId: '1559592413-7cec4d0cae2b',
  },
  'phong-nha': {
    desc: 'Phong Nha - Kẻ Bàng là di sản thiên nhiên nổi tiếng với hệ thống hang động và sông ngầm. Đây là điểm nên dành nhiều thời gian nhất trong lịch trình Quảng Bình.',
    tip: 'Đặt tour trước nếu muốn đi hang sâu, mang dép hoặc giày chống trượt.',
    hours: '7:30 - 16:30',
    activities: ['Đi thuyền sông Son', 'Khám phá hang động', 'Trekking nhẹ'],
    keywords: ['Phong Nha cave', 'Vietnam cave', 'Quang Binh nature', 'Phong Nha boat'],
    photoId: '1500530855697-b586d89ba3ee',
  },
  'thien-duong': {
    desc: 'Động Thiên Đường nổi bật với hệ thống thạch nhũ lớn và lối đi tham quan thuận tiện. Không gian trong động mát mẻ quanh năm.',
    tip: 'Đi buổi sáng để tránh đoàn đông và có nhiều thời gian chụp ảnh.',
    hours: '7:30 - 16:30',
    activities: ['Ngắm thạch nhũ', 'Đi bộ trong hang', 'Chụp ảnh hang động'],
    keywords: ['Paradise cave Vietnam', 'Quang Binh cave', 'Vietnam stalactites', 'Phong Nha cave'],
    photoId: '1500530855697-b586d89ba3ee',
  },
  'quang-phu': {
    desc: 'Đồi cát Quang Phú có khung cảnh rộng và ánh sáng đẹp vào chiều muộn. Đây là điểm chụp ảnh nhanh, dễ kết hợp với lịch Đồng Hới.',
    tip: 'Mang kính râm và đi lúc 16h-17h để cát bớt nóng.',
    hours: 'Mở cửa cả ngày',
    activities: ['Trượt cát', 'Chụp ảnh', 'Ngắm hoàng hôn'],
    keywords: ['Quang Phu sand dunes', 'Vietnam sand dunes', 'Quang Binh dunes', 'sand dune sunset'],
    photoId: '1500530855697-b586d89ba3ee',
  },
  'dong-hoi-food': {
    desc: 'Hải sản Đồng Hới và cháo canh là lựa chọn hợp lý sau một ngày đi biển hoặc hang động. Các quán địa phương thường có khẩu vị đậm và giá mềm.',
    tip: 'Hỏi món trong ngày và chọn quán gần khu Nhật Lệ nếu muốn đi dạo sau bữa tối.',
    hours: '10:00 - 22:30',
    activities: ['Ăn hải sản', 'Thử cháo canh', 'Dạo biển Nhật Lệ'],
    keywords: ['Dong Hoi seafood', 'Vietnam seafood', 'Quang Binh food', 'Vietnam local restaurant'],
    photoId: '1555396273-367ea4eb4db5',
  },
};

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

const CITY_ALIASES: Array<{ guideKey: string; aliases: string[] }> = [
  { guideKey: 'Đà Nẵng', aliases: ['da nang', 'danang'] },
  { guideKey: 'Huế', aliases: ['hue', 'thua thien hue'] },
  { guideKey: 'Hội An', aliases: ['hoi an', 'quang nam'] },
  { guideKey: 'Đà Lạt', aliases: ['da lat', 'dalat', 'lam dong'] },
  { guideKey: 'Nha Trang', aliases: ['nha trang', 'khanh hoa'] },
  { guideKey: 'Quảng Bình', aliases: ['quang binh', 'dong hoi', 'phong nha'] },
  { guideKey: 'Sa Pa', aliases: ['sa pa', 'sapa', 'lao cai'] },
  { guideKey: 'Hạ Long', aliases: ['ha long', 'halong', 'quang ninh'] },
  { guideKey: 'Hà Nội', aliases: ['ha noi', 'hanoi'] },
  { guideKey: 'Hồ Chí Minh', aliases: ['ho chi minh', 'sai gon', 'tp hcm', 'tphcm', 'hcm'] },
];

export function resolveCityGuide(destination: string): CityGuide {
  const normalized = normalizeVi(destination || '');

  if (normalized) {
    const aliasMatch = CITY_ALIASES.find(({ aliases }) =>
      aliases.some((alias) => normalized.includes(alias) || alias.includes(normalized)),
    );
    if (aliasMatch && CITY_GUIDES[aliasMatch.guideKey]) {
      return CITY_GUIDES[aliasMatch.guideKey]!;
    }

    const directKey = Object.keys(CITY_GUIDES).find((city) => {
      const cityNorm = normalizeVi(city);
      return normalized.includes(cityNorm) || cityNorm.includes(normalized);
    });
    if (directKey) return CITY_GUIDES[directKey]!;
  }

  return {
    center: destination || 'Thành phố đã chọn',
    provinceName: destination || undefined,
    tagline: 'Khám phá địa điểm nổi bật và tự do sắp xếp lịch trình trên bản đồ',
    bestSeason: 'Quanh năm',
    avgTemp: '24–30°C',
    accentColor: '#F97316',
    startPoint: { name: 'Điểm xuất phát trung tâm', lat: 16.0544, lng: 108.2022 },
    places: [
      { id: 'center', name: 'Trung tâm thành phố', category: 'landmark', description: 'Điểm bắt đầu thuận tiện cho lịch trình.', cost: 0, durationHours: 1, bestTime: '09:00', lat: 16.0544, lng: 108.2022 },
      { id: 'local-food', name: 'Nhà hàng địa phương', category: 'food', description: 'Bữa ăn đặc sản theo vùng.', cost: 180000, durationHours: 1.5, bestTime: '18:00', lat: 16.062, lng: 108.22 },
      { id: 'viewpoint', name: 'Điểm ngắm cảnh', category: 'nature', description: 'Điểm tham quan dễ kết hợp trong ngày.', cost: 100000, durationHours: 2, bestTime: '15:00', lat: 16.075, lng: 108.21 },
    ],
    localTransport: [
      { label: 'Taxi/Grab', price: 300000, note: 'Linh hoạt nhất khi chưa có lịch cố định.' },
      { label: 'Thuê xe máy', price: 170000, note: 'Tiết kiệm cho nhóm nhỏ.' },
      { label: 'Xe riêng theo ngày', price: 850000, note: 'Phù hợp gia đình hoặc nhiều hành lý.' },
    ],
  };
}

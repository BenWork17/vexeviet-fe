import type { CityGuide } from '../../types';
import { sp } from './south-photos';

export const SOUTH_CONDAO_GUIDE: CityGuide = {
  center: 'Quần đảo Côn Đảo',
  provinceName: 'Bà Rịa - Vũng Tàu',
  tagline: 'Biển xanh Bãi Đầm Trầu, di tích lịch sử linh thiêng & bảo tồn rùa biển Hòn Bảy Cạnh',
  bestSeason: 'Tháng 3 – Tháng 9',
  avgTemp: '26–30°C',
  accentColor: '#0369A1',
  startPoint: { name: 'Trung tâm thị trấn Côn Đảo', lat: 8.6873, lng: 106.6075 },
  places: [
    sp('con-dao-bai-dam-trau', 'Bãi Đầm Trầu', 'beach', 'Bãi biển cát vàng mịn sát sân bay Cỏ Ống, nổi tiếng với trải nghiệm ngắm máy bay sà sát mặt biển.', 0, 2.5, '08:30', 8.7327, 106.6152, 'beachTropical'),
    sp('con-dao-nghia-trang-hang-duong', 'Nghĩa trang Hàng Dương', 'culture', 'Khu di tích lịch sử linh thiêng nơi yên nghỉ của chị Võ Thị Sáu và hàng vạn chiến sĩ yêu nước.', 0, 1.5, '18:00', 8.6869, 106.6156, 'heritage', 'Hang_Duong_Cemetery'),
    sp('con-dao-nha-tu', 'Di tích Nhà tù Côn Đảo', 'culture', 'Quần thể Trại Phú Hải và Chuồng Cọp Pháp lưu dấu giai đoạn lịch sử bi hùng của dân tộc.', 50000, 2, '08:00', 8.6852, 106.6095, 'heritage', 'Con_Dao_Prison'),
    sp('con-dao-bai-nhat', 'Bãi Nhát', 'beach', 'Bãi biển hoang sơ chỉ lộ ra khi triều rút với những bãi đá cuội tròn và góc ngắm hoàng hôn đẹp mê hoặc.', 0, 1.5, '17:00', 8.6502, 106.5973, 'coastPeninsula'),
    sp('con-dao-mui-ca-map', 'Mũi Cá Mập', 'nature', 'Khúc cua ven biển tuyệt mỹ uốn quanh vách đá dựng đứng, nhìn thẳng ra Đỉnh Tình Yêu và đại dương xanh.', 0, 1, '16:30', 8.6471, 106.6001, 'coastPeninsula'),
    sp('con-dao-hon-bay-canh', 'Hòn Bảy Cạnh xem rùa đẻ trứng', 'nature', 'Khu bảo tồn sinh thái VQG Côn Đảo nổi tiếng với lặn ngắm san hô và tour xem rùa biển đẻ trứng đêm.', 650000, 4, '08:30', 8.6656, 106.6851, 'islandLagoon'),
    sp('con-dao-chua-nui-mot', 'Chùa Núi Một (Vân Sơn Tự)', 'culture', 'Ngôi chùa tựa lưng vào núi nhìn trọn vịnh Côn Sơn và hồ sen An Hải thanh bình.', 0, 1, '09:30', 8.6808, 106.5994, 'pagodaClassic'),
    sp('con-dao-cho-hai-san', 'Chợ Côn Đảo & Hải sản ốc vú nàng', 'food', 'Thưởng thức ốc vú nàng nướng mỡ hành, cua mặt trăng, cá mú đỏ và mứt hạt bàng đặc sản đảo.', 260000, 1.5, '18:30', 8.6873, 106.6075, 'seafood'),
    sp('cd-mieu-ba-phi-yen', 'Miếu Bà Phi Yến (An Sơn Miếu)', 'culture', 'Ngôi miếu cổ linh thiêng gắn với truyền thuyết Bà Phi Yến và câu hát ru gió đưa cây cải về trời.', 0, 1, '09:00', 8.6878, 106.5975, 'pagodaClassic'),
    sp('cd-dinh-chua-dao', 'Di tích Dinh Chúa Đảo', 'culture', 'Ngôi dinh thự cổ nhất trên đảo trưng bày hiện vật lịch sử phản ánh 113 năm hệ thống nhà tù xưa.', 40000, 1, '09:30', 8.6844, 106.6098, 'heritage'),
    sp('cd-cau-tau-914', 'Cầu tàu lịch sử 914', 'landmark', 'Cầu tàu đá đầu tiên tại Côn Đảo ghi dấu ký ức lịch sử sâu sắc, nơi đón bình minh rực rỡ trên vịnh.', 0, 1, '06:00', 8.6836, 106.6122, 'promenade'),
    sp('cd-bao-tang-con-dao', 'Bảo tàng Côn Đảo', 'culture', 'Không gian trưng bày hơn 2.000 tài liệu, hình ảnh về thiên nhiên rừng biển và lịch sử anh hùng Côn Đảo.', 20000, 1.5, '14:00', 8.6872, 106.6128, 'heritage'),
    sp('cd-bai-an-hai', 'Bãi An Hải', 'beach', 'Bãi biển sát trung tâm thị trấn với nước xanh phẳng lặng, cát mịn trắng và rặng bàng cổ thụ mát bóng.', 0, 1.5, '06:30', 8.6788, 106.6052, 'beachTropical'),
    sp('cd-bai-ong-dung', 'Bãi Ông Đụng & VQG Côn Đảo', 'nature', 'Cung đường trekking ngắn xuyên rừng nguyên sinh dẫn tới vịnh đá cuội nước trong vắt để lặn san hô.', 60000, 3, '08:30', 8.6988, 106.5642, 'forestTrail'),
    sp('cd-bai-suoi-nong', 'Bãi Suối Nóng hoang sơ', 'beach', 'Bãi biển kín đáo nối từ Bãi Đầm Trầu qua lối rừng nhỏ với dải cát trắng tinh và rừng ngập mặn nguyên sinh.', 0, 2, '10:00', 8.7386, 106.6194, 'islandLagoon'),
    sp('cd-hon-cau', 'Hòn Cau lặn ngắm san hô', 'beach', 'Hòn đảo xanh cách đảo lớn 8 km nổi bật với vườn dừa, rùa biển lên đẻ và rạn san hô đa sắc nguyên vẹn.', 550000, 4, '08:30', 8.6952, 106.7375, 'islandLagoon'),
    sp('cd-hon-tai', 'Hòn Tài & Rạn san hô nguyên sinh', 'nature', 'Điểm lặn biển nổi tiếng ngay vịnh Côn Sơn nơi dễ dàng bắt gặp sóc đen Côn Đảo và đàn cá biển rực rỡ.', 450000, 3, '09:00', 8.6512, 106.6318, 'coastPeninsula'),
    sp('cd-so-ray', 'Sở Rẫy & Đỉnh Núi Thánh Giá', 'nature', 'Tuyến trekking rừng lên độ cao 577m ngắm toàn cảnh thị trấn, vịnh biển và bắt gặp khỉ đuôi dài tự nhiên.', 60000, 3, '07:30', 8.6958, 106.5835, 'mountainPeak'),
    sp('cd-cang-ben-dam', 'Cảng Bến Đầm & Bãi Đá Trắng', 'landmark', 'Cảng tàu cao tốc nhộn nhịp tàu cá neo đậu giữa núi non ôm trọn, ngắm trọn hòn Bà sát bên cực hữu tình.', 0, 1.5, '16:00', 8.6562, 106.5634, 'coastPeninsula'),
    sp('cd-bun-rieu-hai-san-ba-hai', 'Bún riêu Bà Hai Khiêm & Mứt hạt bàng', 'food', 'Quán ăn sáng quen thuộc với tô bún riêu cua đồng đậm vị, cháo hàu nóng và đặc sản mứt hạt bàng rang muối.', 85000, 1, '07:30', 8.6865, 106.6062, 'noodleSoup'),
  ],
  localTransport: [
    { label: 'Thuê xe máy trên đảo', price: 150000, note: 'Đường đảo vắng đẹp, rất hợp chạy cung Bãi Nhát – Đầm Trầu.' },
    { label: 'Xe điện / Taxi đảo', price: 250000, note: 'Tiện lợi di chuyển nhóm nhỏ quanh thị trấn và cảng Bến Đầm.' },
    { label: 'Ca nô tour VQG Côn Đảo', price: 700000, note: 'Bắt buộc đặt qua kiểm lâm/tour cho tuyến Hòn Bảy Cạnh.' },
  ],
};

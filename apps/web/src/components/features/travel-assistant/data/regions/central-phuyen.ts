import type { CityGuide, PlaceCategory, TravelPlace } from '../../types';
import { CENTRAL_IMAGES as IMG } from './central-media';

type ImgKey = keyof typeof IMG;
type PlaceTuple = [
  id: string,
  name: string,
  category: PlaceCategory,
  description: string,
  cost: number,
  durationHours: number,
  bestTime: string,
  lat: number,
  lng: number,
  img: ImgKey,
  wikiSlug?: string,
];

const makePlace = ([
  id,
  name,
  category,
  description,
  cost,
  durationHours,
  bestTime,
  lat,
  lng,
  img,
  wikiSlug,
]: PlaceTuple): TravelPlace => ({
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

const PHUYEN_PLACES: PlaceTuple[] = [
  // 10 địa điểm biểu tượng gốc (giữ nguyên ID tương thích PLACE_DETAILS & tests)
  ['ghenh-da-dia-py', 'Ghềnh Đá Đĩa', 'nature', 'Kỳ quan địa chất độc nhất vô nhị với hàng nghìn khối đá bazan hình lăng trụ xếp khít bên sóng biển.', 40000, 1.5, '08:00', 13.3528, 109.2939, 'caveCanyon', 'Ganh_Da_Dia'],
  ['bai-xep-phu-yen', 'Bãi Xép - Hoa vàng trên cỏ xanh', 'beach', 'Gành Ông thảo nguyên xương rồng xanh mướt nhìn xuống bãi biển cát vàng tuyệt đẹp từng lên màn ảnh.', 20000, 2, '16:00', 13.1972, 109.2967, 'beachIsland'],
  ['mui-dien-dai-lanh', 'Mũi Điện - Hải đăng Đại Lãnh', 'landmark', 'Điểm đón ánh bình minh đầu tiên trên đất liền Việt Nam với ngọn hải đăng cổ và Bãi Môn nguyên sơ.', 20000, 2.5, '05:00', 12.8981, 109.4578, 'coastalCliff'],
  ['thap-nghinh-phong', 'Tháp Nghinh Phong', 'landmark', 'Quảng trường biển biểu tượng Tuy Hòa lấy cảm hứng từ Ghềnh Đá Đĩa và truyền thuyết Lạc Long Quân – Âu Cơ.', 0, 1, '17:30', 13.0989, 109.3267, 'potteryArt'],
  ['dam-o-loan-so-huyet', 'Đầm Ô Loan & Sò huyết', 'food', 'Đầm nước lợ yên bình nối liền biển Đông, nổi tiếng đặc sản sò huyết nướng mỡ hành và hàu sữa tươi.', 220000, 1.5, '12:00', 13.2669, 109.2572, 'seafoodFeast'],
  ['hon-yen-phu-yen', 'Hòn Yến', 'nature', 'Quần thể đảo đá gần bờ nơi rạn san hô lộ thiên rực rỡ mỗi dịp thủy triều rút vào đầu và giữa tháng âm.', 0, 1.5, '15:30', 13.2378, 109.2975, 'coastalCliff'],
  ['vinh-vung-ro', 'Vịnh Vũng Rô', 'beach', 'Vịnh biển kín gió nước xanh ngắt dưới chân Đèo Cả, gắn di tích đường Hồ Chí Minh trên biển và bè hải sản.', 200000, 2, '10:30', 12.8744, 109.4186, 'bayResort'],
  ['nha-tho-mang-lang', 'Nhà thờ Mằng Lăng', 'culture', 'Công trình kiến trúc Gothic cổ xây năm 1892, nơi lưu giữ cuốn sách chữ Quốc ngữ đầu tiên của Việt Nam.', 0, 1, '09:30', 13.3183, 109.2119, 'pagodaChurch'],
  ['thap-nhan-py', 'Tháp Nhạn', 'culture', 'Ngọn tháp Chăm Pa thế kỷ XI sừng sững trên núi Nhạn nhìn bao quát toàn cảnh Tuy Hòa và sông Đà Rằng.', 0, 1, '16:30', 13.0844, 109.3036, 'chamTomb'],
  ['cau-go-ong-cop', 'Cầu gỗ Ông Cọp', 'landmark', 'Cây cầu gỗ mộc mạc dài gần 800m bắc qua đầm Phú Ngân, góc chụp hoàng hôn đậm chất đồng quê ven biển.', 10000, 1, '16:45', 13.3292, 109.2261, 'lakeBridge'],

  // 15 địa điểm mở rộng chuẩn thực tế tại Phú Yên
  ['py-bai-bien-tuy-hoa', 'Bãi biển Tuy Hòa', 'beach', 'Bờ biển cát trắng trải dài hơn 10km ngay trung tâm thành phố với hàng phi lao rì rào và làn nước xanh sạch yên bình.', 0, 2, '06:00', 13.0958, 109.3294, 'beachTurquoise'],
  ['py-vinh-xuan-dai', 'Vịnh Xuân Đài & Gành Đỏ', 'beach', 'Danh thắng quốc gia tại Sông Cầu nổi tiếng với mặt vịnh lặng sóng, hàng dừa xanh sát mép nước và làng nước mắm Gành Đỏ.', 0, 2.5, '08:30', 13.4381, 109.2364, 'bayResort'],
  ['py-dao-cu-lao-mai-nha', 'Đảo Cù Lao Mái Nhà', 'beach', 'Hòn đảo hoang sơ tựa Robinson cách bờ An Hải 4km với bãi cát trắng mịn, hang đá sâu và nước biển trong vắt để cắm trại.', 250000, 4, '08:00', 13.2903, 109.3361, 'beachIsland'],
  ['py-hai-dang-ganh-den', 'Hải đăng Gành Đèn', 'landmark', 'Ngọn hải đăng sơn hai màu đỏ trắng nổi bật trên những tảng đá hồng xếp chồng cách Ghềnh Đá Đĩa chỉ 1km đi bộ.', 0, 1, '16:30', 13.3569, 109.2997, 'coastalCliff'],
  ['py-quang-truong-1-thang-4', 'Quảng trường 1/4 & Bờ kè Bạch Đằng', 'landmark', 'Không gian sinh hoạt cộng đồng rộng lớn hướng biển của người dân Tuy Hòa, kết nối dọc công viên biển và phố ăn đêm.', 0, 1, '18:00', 13.0936, 109.3247, 'lanternHeritage'],
  ['py-hon-nua', 'Đảo Hòn Nưa dưới chân Đèo Cả', 'nature', 'Hòn đảo nguyên sơ ranh giới Phú Yên – Khánh Hòa với vách đá cao sừng sững, bãi cát cong hình cánh cung và san hô rực rỡ.', 300000, 4, '08:00', 12.8264, 109.3936, 'beachIsland'],
  ['py-cao-nguyen-van-hoa', 'Cao nguyên Vân Hòa', 'nature', 'Vùng cao nguyên khí hậu mát mẻ độ cao 400m nổi tiếng với vườn đỏ rừng trĩu quả, nông trại xanh và nhà thờ Bác Hồ.', 0, 3, '08:30', 13.1786, 109.0264, 'pineHighland'],
  ['py-vuc-phun', 'Khu du lịch sinh thái Vực Phun', 'nature', 'Thác nước đổ xuống vực đá sâu thẳm giữa núi rừng Đá Đen huyện Tây Hòa, điểm trekking và dã ngoại mát lạnh mùa hè.', 30000, 2.5, '09:00', 12.9128, 109.0767, 'waterfallForest'],
  ['py-chua-thanh-luong', 'Chùa Thanh Lương (An Chấn)', 'culture', 'Ngôi chùa độc đáo xây từ san hô và gáo dừa nổi tiếng với tượng Phật Quan Âm bằng gỗ quý ẩn hiện trên hồ nước xanh.', 0, 1, '09:30', 13.2186, 109.2869, 'pagodaChurch'],
  ['py-chua-bao-lam', 'Chùa Bảo Lâm dưới chân núi Chóp Chài', 'culture', 'Ngôi chùa khang trang lưng tựa núi Chóp Chài với tượng Phật Thích Ca trắng cao 18m và khuôn viên vườn thiền thoáng rộng.', 0, 1, '09:00', 13.1286, 109.2981, 'pagodaChurch'],
  ['py-bao-tang-phu-yen', 'Bảo tàng Phú Yên', 'culture', 'Nơi lưu giữ bảo vật quốc gia phù điêu Kala Núi Bà cùng bộ sưu tập trống đồng, gốm cổ và văn hóa Sa Huỳnh – Chăm Pa.', 20000, 1.5, '09:00', 13.0942, 109.3156, 'culturalCraft'],
  ['py-mat-ca-ngu-dai-duong', 'Mắt cá ngừ đại dương Bà Tám', 'food', 'Đặc sản độc nhất vô nhị xứ Nẫu: mắt cá ngừ tiềm thuốc bắc, kỷ tử và sả ớt trong thố đất sôi sùng sục thơm béo giàu dinh dưỡng.', 150000, 1.5, '18:30', 13.0919, 109.3211, 'seafoodFeast'],
  ['py-com-ga-tuyet-nhung', 'Cơm gà Tuyết Nhung Tuy Hòa', 'food', 'Đĩa cơm nấu nước luộc gà vàng ươm tơi hạt ăn kèm thịt gà ta xé phay, hành tím ngâm chua ngọt và nước mắm tỏi ớt đặc sánh.', 60000, 1, '11:30', 13.0883, 109.3144, 'marketStreetFood'],
  ['py-banh-canh-he-tuy-hoa', 'Bánh canh hẹ Tuy Hòa', 'food', 'Món ăn sáng bình dân trứ danh với lớp lá hẹ xanh phủ kín mặt tô, chả cá thu chiên thơm lừng và nước dùng cá ngọt thanh.', 40000, 1, '07:30', 13.0928, 109.3133, 'noodleSpecialty'],
  ['py-banh-hoi-long-heo-hoa-da', 'Bánh hỏi lòng heo Hòa Đa', 'food', 'Đặc sản nổi tiếng dọc Quốc lộ 1A với bánh hỏi sợi mịn thoa dầu hẹ ăn cùng lòng heo luộc nóng, rau sống và chén cháo huyết.', 75000, 1, '07:30', 13.2089, 109.2572, 'noodleSpecialty'],
];

export const CENTRAL_PHUYEN_GUIDE: CityGuide = {
  center: 'Tuy Hòa - Phú Yên',
  provinceName: 'Phú Yên',
  tagline: 'Xứ hoa vàng cỏ xanh, Ghềnh Đá Đĩa kỳ quan địa chất & cực Đông Mũi Điện',
  bestSeason: 'Tháng 2 – Tháng 8',
  avgTemp: '26–31°C',
  accentColor: '#0EA5E9',
  startPoint: { name: 'Khách sạn trung tâm Tuy Hòa', lat: 13.0955, lng: 109.3209 },
  places: PHUYEN_PLACES.map(makePlace),
  localTransport: [
    { label: 'Thuê xe máy', price: 150000, note: 'Tuyệt vời để chạy hai cung Bắc (Ghềnh Đá Đĩa) và Nam (Mũi Điện).' },
    { label: 'Taxi/Grab', price: 240000, note: 'Phù hợp quanh Tuy Hòa, Tháp Nhạn và Tháp Nghinh Phong.' },
    { label: 'Xe riêng theo ngày', price: 850000, note: 'Tiện lợi cho gia đình đi trọn cung Bắc – Nam Phú Yên.' },
  ],
};

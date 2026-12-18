import type { CityGuide } from '../../types';
import { CENTRAL_IMAGES as IMG } from './central-media';

/**
 * Các tỉnh duyên hải Bắc & Nam Trung Bộ:
 * Thanh Hóa (8), Nghệ An (8), Hà Tĩnh (7), Quảng Trị (8), Quảng Ngãi (8), Ninh Thuận (8) — 47 địa điểm.
 */
export const CENTRAL_COAST_GUIDES: Record<string, CityGuide> = {
  'Thanh Hóa': {
    center: 'TP Thanh Hóa - Sầm Sơn',
    provinceName: 'Thanh Hóa',
    tagline: 'Biển Sầm Sơn sôi động, ruộng bậc thang Pù Luông & di sản đá Thành nhà Hồ',
    bestSeason: 'Tháng 4 – Tháng 10',
    avgTemp: '24–31°C',
    accentColor: '#0284C7',
    startPoint: { name: 'Trung tâm TP Thanh Hóa', lat: 19.8067, lng: 105.7852 },
    places: [
      { id: 'bien-sam-son-th', name: 'Biển Sầm Sơn', category: 'beach', description: 'Bãi biển nổi tiếng bậc nhất Bắc Trung Bộ với bãi cát rộng, Hòn Trống Mái và đền Độc Cước cổ kính.', cost: 50000, durationHours: 3, bestTime: '06:00', lat: 19.7425, lng: 105.9045, wikiSlug: 'Sam_Son', imageUrl: IMG.beachTurquoise },
      { id: 'pu-luong-th', name: 'Khu bảo tồn Pù Luông', category: 'nature', description: 'Thung lũng ruộng bậc thang xanh mướt, guồng nước bản Hiêu và không khí núi rừng Tây Bắc thu nhỏ.', cost: 150000, durationHours: 5, bestTime: '07:30', lat: 20.4486, lng: 105.1972, imageUrl: IMG.teaCountryside },
      { id: 'thanh-nha-ho-th', name: 'Thành nhà Hồ', category: 'culture', description: 'Di sản văn hóa thế giới xây dựng hoàn toàn bằng những khối đá xanh nguyên khối đồ sộ từ năm 1397.', cost: 40000, durationHours: 2, bestTime: '09:00', lat: 20.0778, lng: 105.6048, wikiSlug: 'Citadel_of_the_Ho_Dynasty', imageUrl: IMG.citadelTemple },
      { id: 'suoi-ca-than-cam-luong', name: 'Suối cá thần Cẩm Lương', category: 'nature', description: 'Dòng suối Ngọc trong vắt dưới chân núi Trường Sinh nơi hàng nghìn con cá lớn sinh sống kỳ lạ.', cost: 30000, durationHours: 1.5, bestTime: '10:00', lat: 20.2367, lng: 105.4264, imageUrl: IMG.riverKarst },
      { id: 'bien-hai-tien-th', name: 'Biển Hải Tiến', category: 'beach', description: 'Bãi biển dài 12km thanh bình với cầu cảng check-in, rặng phi lao xanh mát và làng chài yên ả.', cost: 30000, durationHours: 2.5, bestTime: '16:00', lat: 19.8692, lng: 105.9218, imageUrl: IMG.beachIsland },
      { id: 'vqg-ben-en-th', name: 'VQG Bến En', category: 'nature', description: 'Hồ Sông Mực rộng lớn với 21 hòn đảo xanh rì được ví như Hạ Long trên cạn của xứ Thanh.', cost: 120000, durationHours: 3.5, bestTime: '08:30', lat: 19.6225, lng: 105.4858, imageUrl: IMG.waterfallForest },
      { id: 'cau-ham-rong-th', name: 'Cầu Hàm Rồng', category: 'landmark', description: 'Cây cầu lịch sử bắc qua sông Mã cùng đồi Quyết Thắng, động Tiên Sơn và làng cổ Đông Sơn.', cost: 0, durationHours: 1.5, bestTime: '16:30', lat: 19.8398, lng: 105.7924, imageUrl: IMG.lakeBridge },
      { id: 'nem-chua-hai-san-sam-son', name: 'Nem chua & Hải sản Sầm Sơn', category: 'food', description: 'Thưởng thức nem chua xứ Thanh giòn thơm, chả tôm nướng than hoa và mực trứng Sầm Sơn tươi rói.', cost: 180000, durationHours: 1.5, bestTime: '18:30', lat: 19.752, lng: 105.9062, imageUrl: IMG.noodleSpecialty },
    ],
    localTransport: [
      { label: 'Taxi/Grab nội đô', price: 240000, note: 'Nhanh gọn giữa TP Thanh Hóa, Cầu Hàm Rồng và biển Sầm Sơn.' },
      { label: 'Thuê xe máy', price: 150000, note: 'Tiện đi biển Hải Tiến, Thành nhà Hồ hoặc Suối cá thần.' },
      { label: 'Xe riêng đi Pù Luông', price: 1100000, note: 'Đường đèo miền núi cách trung tâm ~130km, nên đi xe riêng.' },
    ],
  },

  'Nghệ An': {
    center: 'TP Vinh - Cửa Lò',
    provinceName: 'Nghệ An',
    tagline: 'Làng Sen quê Bác, biển Cửa Lò, đảo chè Thanh Chương & đại ngàn Pù Mát',
    bestSeason: 'Tháng 4 – Tháng 9',
    avgTemp: '24–32°C',
    accentColor: '#059669',
    startPoint: { name: 'Trung tâm TP Vinh', lat: 18.6796, lng: 105.6813 },
    places: [
      { id: 'bien-cua-lo-na', name: 'Biển Cửa Lò', category: 'beach', description: 'Bãi biển cát phẳng dài 10km nước trong xanh cùng đảo Lan Châu và trải nghiệm câu mực đêm thú vị.', cost: 50000, durationHours: 3, bestTime: '06:00', lat: 18.8074, lng: 105.7165, wikiSlug: 'Cua_Lo', imageUrl: IMG.beachTurquoise },
      { id: 'lang-sen-kim-lien', name: 'Làng Sen Kim Liên', category: 'culture', description: 'Khu di tích quốc gia đặc biệt quê hương Chủ tịch Hồ Chí Minh mộc mạc giữa rặng tre và đầm sen thơm.', cost: 0, durationHours: 2, bestTime: '08:00', lat: 18.6725, lng: 105.5567, imageUrl: IMG.citadelTemple },
      { id: 'dao-che-thanh-chuong', name: 'Đảo chè Thanh Chương', category: 'nature', description: 'Hàng chục ốc đảo chè xanh mướt uốn tầng giữa lòng đập Cầu Cau, đi xuồng máy ngắm cảnh tuyệt đẹp.', cost: 100000, durationHours: 2.5, bestTime: '08:30', lat: 18.7425, lng: 105.2392, imageUrl: IMG.teaCountryside },
      { id: 'vqg-pu-mat-thac-kem', name: 'VQG Pù Mát & Thác Kèm', category: 'nature', description: 'Rừng nguyên sinh miền Tây Nghệ An với dòng thác Kèm cao 150m đổ trắng xóa và đi thuyền sông Giăng.', cost: 150000, durationHours: 4.5, bestTime: '08:00', lat: 18.9672, lng: 104.8058, imageUrl: IMG.waterfallForest },
      { id: 'bai-lu-nghe-an', name: 'Bãi Lữ', category: 'beach', description: 'Vịnh biển yên tĩnh nơi núi Lữ và rừng thông xanh soi bóng xuống làn nước trong vắt.', cost: 80000, durationHours: 2.5, bestTime: '15:30', lat: 18.8861, lng: 105.6914, imageUrl: IMG.bayResort },
      { id: 'doi-hoa-huong-duong-nghia-dan', name: 'Đồi hoa hướng dương Nghĩa Đàn', category: 'landmark', description: 'Cánh đồng hoa hướng dương rực rỡ bạt ngàn miền Phủ Quỳ, đẹp nhất vào dịp cuối năm và đầu xuân.', cost: 30000, durationHours: 2, bestTime: '07:30', lat: 19.3658, lng: 105.4317, imageUrl: IMG.teaCountryside },
      { id: 'thanh-co-vinh', name: 'Thành cổ Vinh', category: 'culture', description: 'Di tích lịch sử bằng đá ong hình lục giác thời nhà Nguyễn với Cửa Tiền uy nghiêm giữa lòng TP Vinh.', cost: 0, durationHours: 1, bestTime: '16:30', lat: 18.6694, lng: 105.6761, imageUrl: IMG.citadelTemple },
      { id: 'chao-luon-xu-nghe', name: 'Cháo lươn xứ Nghệ', category: 'food', description: 'Đặc sản cháo lươn, súp lươn cay nồng vị nghệ hành tăm ăn kèm bánh mướt nóng hổi ở trung tâm TP Vinh.', cost: 65000, durationHours: 1, bestTime: '07:00', lat: 18.6758, lng: 105.6872, imageUrl: IMG.noodleSpecialty },
    ],
    localTransport: [
      { label: 'Taxi/Grab nội đô', price: 240000, note: 'Thuận tiện đi TP Vinh, Làng Sen Kim Liên và biển Cửa Lò.' },
      { label: 'Thuê xe máy', price: 150000, note: 'Linh hoạt đi Bãi Lữ và đảo chè Thanh Chương.' },
      { label: 'Xe riêng đi Pù Mát / Nghĩa Đàn', price: 1050000, note: 'Phù hợp hành trình miền Tây Nghệ An đường dài.' },
    ],
  },

  'Hà Tĩnh': {
    center: 'TP Hà Tĩnh - Thiên Cầm',
    provinceName: 'Hà Tĩnh',
    tagline: 'Biển Thiên Cầm thanh bình, non Hồng chùa Hương Tích & địa chỉ đỏ Ngã ba Đồng Lộc',
    bestSeason: 'Tháng 4 – Tháng 8',
    avgTemp: '25–32°C',
    accentColor: '#0D9488',
    startPoint: { name: 'Trung tâm TP Hà Tĩnh', lat: 18.3428, lng: 105.9058 },
    places: [
      { id: 'bien-thien-cam-ht', name: 'Biển Thiên Cầm', category: 'beach', description: 'Bãi biển hình cánh cung dài 3km giữa núi Thiên Cầm và núi Đầu Voi, nước trong xanh ít ồn ào.', cost: 50000, durationHours: 3, bestTime: '16:00', lat: 18.2572, lng: 106.1156, imageUrl: IMG.beachTurquoise },
      { id: 'chua-huong-tich-ht', name: 'Chùa Hương Tích', category: 'culture', description: 'Hoan Châu đệ nhất danh lam tọa lạc trên đỉnh núi Hồng Lĩnh, đi thuyền đập Nhà Đường và cáp treo lên chùa.', cost: 200000, durationHours: 3.5, bestTime: '08:00', lat: 18.4975, lng: 105.7647, imageUrl: IMG.culturalCraft },
      { id: 'nga-ba-dong-loc-ht', name: 'Ngã ba Đồng Lộc', category: 'culture', description: 'Khu di tích lịch sử quốc gia đặc biệt tưởng niệm mười nữ thanh niên xung phong anh dũng trên tuyến lửa.', cost: 0, durationHours: 1.5, bestTime: '09:00', lat: 18.3736, lng: 105.7364, imageUrl: IMG.citadelTemple },
      { id: 'ho-ke-go-ht', name: 'Hồ Kẻ Gỗ', category: 'nature', description: 'Hồ thủy lợi rộng lớn bao quanh bởi rừng bảo tồn xanh ngắt và đền thờ cố Tổng Bí thư Lê Duẩn giữa lòng hồ.', cost: 60000, durationHours: 2.5, bestTime: '15:00', lat: 18.1467, lng: 105.9736, imageUrl: IMG.lakeBridge },
      { id: 'bien-xuan-thanh-ht', name: 'Biển Xuân Thành', category: 'beach', description: 'Bãi biển hoang sơ với dòng sông Mỹ Dương nước ngọt uốn lượn song song sát bờ cát trắng mịn.', cost: 30000, durationHours: 2, bestTime: '16:30', lat: 18.6367, lng: 105.8142, imageUrl: IMG.beachIsland },
      { id: 'khu-luu-niem-nguyen-du', name: 'Khu lưu niệm Nguyễn Du', category: 'culture', description: 'Quần thể di tích đại thi hào Nguyễn Du tại Tiên Điền lưu giữ nhiều tư liệu quý về Truyện Kiều.', cost: 20000, durationHours: 1.5, bestTime: '09:30', lat: 18.6656, lng: 105.7658, imageUrl: IMG.pagodaChurch },
      { id: 'cu-do-muc-nhay-vung-ang', name: 'Ẩm thực kẹo cu đơ & mực nhảy Vũng Áng', category: 'food', description: 'Thưởng thức mực nhảy sống vớt tại bè nổi Vũng Áng và mua kẹo cu đơ nóng giòn đặc sản xứ Nghệ Tĩnh.', cost: 250000, durationHours: 1.5, bestTime: '18:00', lat: 18.1186, lng: 106.3958, imageUrl: IMG.seafoodFeast },
    ],
    localTransport: [
      { label: 'Taxi/Grab', price: 240000, note: 'Phù hợp di chuyển TP Hà Tĩnh – biển Thiên Cầm (20km).' },
      { label: 'Thuê xe máy', price: 150000, note: 'Linh hoạt thăm Ngã ba Đồng Lộc, Hồ Kẻ Gỗ và Chùa Hương Tích.' },
      { label: 'Xe riêng theo ngày', price: 850000, note: 'Tiện cho lịch trình kết hợp Vũng Áng và Nghi Xuân.' },
    ],
  },

  'Quảng Trị': {
    center: 'TP Đông Hà - Quảng Trị',
    provinceName: 'Quảng Trị',
    tagline: 'Ký ức lịch sử Thành cổ – Vịnh Mốc, đảo tiền tiêu Cồn Cỏ & biển Cửa Tùng êm ả',
    bestSeason: 'Tháng 3 – Tháng 8',
    avgTemp: '25–32°C',
    accentColor: '#E11D48',
    startPoint: { name: 'Trung tâm TP Đông Hà', lat: 16.8163, lng: 107.1003 },
    places: [
      { id: 'thanh-co-quang-tri', name: 'Thành cổ Quảng Trị', category: 'culture', description: 'Chứng tích 81 ngày đêm lịch sử năm 1972 bên dòng sông Thạch Hãn, không gian tưởng niệm trang nghiêm.', cost: 0, durationHours: 1.5, bestTime: '08:00', lat: 16.7547, lng: 107.1892, wikiSlug: 'Quang_Tri_Citadel', imageUrl: IMG.citadelTemple },
      { id: 'dia-dao-vinh-moc', name: 'Địa đạo Vịnh Mốc', category: 'culture', description: 'Làng ngầm 3 tầng dài gần 2km dưới lòng đất đỏ bazan sát biển, kỳ tích sinh tồn của quân dân Vĩnh Linh.', cost: 50000, durationHours: 2, bestTime: '09:30', lat: 17.0744, lng: 107.1106, wikiSlug: 'Vinh_Moc_tunnels', imageUrl: IMG.caveCanyon },
      { id: 'cau-hien-luong-ben-hai', name: 'Cầu Hiền Lương - Sông Bến Hải', category: 'landmark', description: 'Cụm di tích vĩ tuyến 17 với cầu sơn hai màu, kỳ đài thống nhất và nhà trưng bày Khát vọng thống nhất.', cost: 50000, durationHours: 1.5, bestTime: '15:00', lat: 17.0039, lng: 107.0519, imageUrl: IMG.lakeBridge },
      { id: 'dao-con-co-qt', name: 'Đảo Cồn Cỏ', category: 'beach', description: 'Hòn đảo núi lửa hoang sơ ngoài khơi với rừng nguyên sinh, ngọn hải đăng và rạn san hô đa sắc.', cost: 550000, durationHours: 5, bestTime: '07:30', lat: 17.1597, lng: 107.3389, imageUrl: IMG.beachIsland },
      { id: 'bien-cua-tung-qt', name: 'Biển Cửa Tùng', category: 'beach', description: 'Nữ hoàng các bãi tắm một thời với triền cát mịn thoai thoải nằm giữa hai mũi đất bazan xanh mướt.', cost: 0, durationHours: 2, bestTime: '16:30', lat: 17.0228, lng: 107.1144, imageUrl: IMG.beachTurquoise },
      { id: 'bien-cua-viet-qt', name: 'Biển Cửa Việt', category: 'beach', description: 'Bãi biển rộng gần cảng tàu đi Cồn Cỏ, thoáng gió và có nhiều quán hải sản nướng giá rất dễ chịu.', cost: 0, durationHours: 2, bestTime: '17:00', lat: 16.9008, lng: 107.1856, imageUrl: IMG.beachTurquoise },
      { id: 'thac-ta-puong-qt', name: 'Thác Tà Puồng', category: 'nature', description: 'Cụm thác nước trắng xóa đổ xuống hồ xanh ngọc bích cùng hang động đá vôi kỳ thú ở vùng núi Hướng Hóa.', cost: 40000, durationHours: 3, bestTime: '09:00', lat: 16.8669, lng: 106.5978, imageUrl: IMG.waterfallForest },
      { id: 'cho-dong-ha-bun-hen-mai-xa', name: 'Chợ Đông Hà & Bún hến Mai Xá', category: 'food', description: 'Trải nghiệm chợ biên mậu sôi động và thưởng thức bún hến Mai Xá gừng cay, cháo vạt giường xứ Quảng Trị.', cost: 90000, durationHours: 1.5, bestTime: '11:30', lat: 16.8186, lng: 107.1036, imageUrl: IMG.noodleSpecialty },
    ],
    localTransport: [
      { label: 'Thuê xe máy', price: 150000, note: 'Thuận tiện đi trọn tuyến Thành cổ – Hiền Lương – Vịnh Mốc – Cửa Tùng.' },
      { label: 'Taxi/Grab', price: 250000, note: 'Nhanh gọn từ Đông Hà ra cảng Cửa Việt hoặc Thành cổ.' },
      { label: 'Xe riêng đi Hướng Hóa', price: 900000, note: 'Hợp hành trình miền tây Khe Sanh – Thác Tà Puồng.' },
    ],
  },

  'Quảng Ngãi': {
    center: 'TP Quảng Ngãi - Đảo Lý Sơn',
    provinceName: 'Quảng Ngãi',
    tagline: 'Đảo núi lửa Lý Sơn kỳ vĩ, biển Mỹ Khê thanh bình & hương vị don sông Trà',
    bestSeason: 'Tháng 4 – Tháng 8',
    avgTemp: '26–32°C',
    accentColor: '#0284C7',
    startPoint: { name: 'Trung tâm TP Quảng Ngãi', lat: 15.1214, lng: 108.8044 },
    places: [
      { id: 'dao-ly-son-qn', name: 'Đảo Lý Sơn', category: 'beach', description: 'Vương quốc tỏi hình thành từ năm miệng núi lửa cổ giữa biển xanh trong vắt, đi tàu cao tốc từ cảng Sa Kỳ.', cost: 450000, durationHours: 5, bestTime: '07:30', lat: 15.3808, lng: 109.1167, wikiSlug: 'Ly_Son_District', imageUrl: IMG.beachIsland },
      { id: 'cong-to-vo-ly-son', name: 'Cổng Tò Vò', category: 'landmark', description: 'Vòm đá nham thạch tự nhiên cao 2,5m sát mép sóng, điểm đón hoàng hôn biểu tượng của đảo Lý Sơn.', cost: 0, durationHours: 1, bestTime: '17:15', lat: 15.3836, lng: 109.0925, imageUrl: IMG.coastalCliff },
      { id: 'hang-cau-ly-son', name: 'Hang Câu', category: 'nature', description: 'Vách đá trầm tích núi lửa bị sóng gió khắc chạm kỳ ảo bên bãi biển trong veo và chèo kayak đáy kính.', cost: 30000, durationHours: 2, bestTime: '08:30', lat: 15.3867, lng: 109.1408, imageUrl: IMG.caveCanyon },
      { id: 'dinh-thoi-loi-ly-son', name: 'Đỉnh Thới Lới', category: 'nature', description: 'Đỉnh núi lửa cao nhất Lý Sơn với hồ nước ngọt trên miệng núi lửa, cột cờ chủ quyền và view ruộng tỏi.', cost: 0, durationHours: 1.5, bestTime: '06:00', lat: 15.3842, lng: 109.1375, imageUrl: IMG.pineHighland },
      { id: 'bien-my-khe-quang-ngai', name: 'Biển Mỹ Khê Quảng Ngãi', category: 'beach', description: 'Bãi biển hình trăng khuyết dài 7km rợp bóng dương liễu, sóng nhẹ êm đềm gần cảng Sa Kỳ.', cost: 30000, durationHours: 2, bestTime: '16:30', lat: 15.1744, lng: 108.9056, imageUrl: IMG.bayResort },
      { id: 'nui-thien-an-qng', name: 'Núi Thiên Ấn', category: 'culture', description: 'Đệ nhất thắng cảnh Quảng Ngãi bên sông Trà Khúc với chùa Thiên Ấn cổ kính và mộ cụ Huỳnh Thúc Kháng.', cost: 0, durationHours: 1.5, bestTime: '15:30', lat: 15.1436, lng: 108.8172, imageUrl: IMG.pagodaChurch },
      { id: 'khu-chung-tich-son-my', name: 'Khu chứng tích Sơn Mỹ', category: 'culture', description: 'Không gian tưởng niệm lịch sử sâu lắng về hòa bình nằm ngay trên tuyến đường đi biển Mỹ Khê – Sa Kỳ.', cost: 20000, durationHours: 1.5, bestTime: '09:00', lat: 15.1783, lng: 108.8858, imageUrl: IMG.citadelTemple },
      { id: 'don-quang-ngai-ram-bap', name: 'Don Quảng Ngãi & Ram bắp', category: 'food', description: 'Thưởng thức bát don sông Trà ngọt thanh ăn cùng bánh tráng nướng, ram bắp giòn rụm và cá bống kho tiêu.', cost: 90000, durationHours: 1.5, bestTime: '18:00', lat: 15.1219, lng: 108.7989, imageUrl: IMG.noodleSpecialty },
    ],
    localTransport: [
      { label: 'Thuê xe máy trên đảo / đất liền', price: 140000, note: 'Cực kỳ tiện chạy quanh đảo Lý Sơn và đường ra cảng Sa Kỳ.' },
      { label: 'Taxi TP Quảng Ngãi – Cảng Sa Kỳ', price: 280000, note: 'Chặng 20km thẳng ra bến tàu cao tốc đi đảo Lý Sơn.' },
      { label: 'Tàu cao tốc & Xe điện Lý Sơn', price: 420000, note: 'Vé khứ hồi Sa Kỳ – Lý Sơn kết hợp di chuyển quanh đảo.' },
    ],
  },

  'Ninh Thuận': {
    center: 'Phan Rang - Tháp Chàm',
    provinceName: 'Ninh Thuận',
    tagline: 'Cung đường biển Vĩnh Hy – Hang Rái, tháp Chăm ngàn năm, vườn nho & thảo nguyên nắng gió',
    bestSeason: 'Tháng 3 – Tháng 9',
    avgTemp: '27–33°C',
    accentColor: '#D97706',
    startPoint: { name: 'Trung tâm Phan Rang - Tháp Chàm', lat: 11.5643, lng: 108.9886 },
    places: [
      { id: 'vinh-vinh-hy-nt', name: 'Vịnh Vĩnh Hy', category: 'beach', description: 'Một trong bốn vịnh biển đẹp nhất Việt Nam bao bọc bởi núi Chúa, nổi tiếng tàu đáy kính ngắm san hô.', cost: 200000, durationHours: 3.5, bestTime: '08:00', lat: 11.7167, lng: 109.1953, imageUrl: IMG.bayResort },
      { id: 'hang-rai-nt', name: 'Hang Rái', category: 'nature', description: 'Thềm san hô cổ hóa thạch kỳ vĩ tạo nên thác nước trên biển ngoạn mục trong VQG Núi Chúa.', cost: 40000, durationHours: 1.5, bestTime: '06:00', lat: 11.6819, lng: 109.1986, imageUrl: IMG.coastalCliff },
      { id: 'thap-po-klong-garai', name: 'Tháp Po Klong Garai', category: 'culture', description: 'Quần thể tháp Chăm Pa bảo tồn nguyên vẹn nhất Việt Nam trên đồi Trầu từ cuối thế kỷ XIII.', cost: 20000, durationHours: 1.5, bestTime: '15:30', lat: 11.5994, lng: 108.9472, wikiSlug: 'Po_Klong_Garai_Temple', imageUrl: IMG.chamTomb },
      { id: 'doi-cat-nam-cuong', name: 'Đồi cát Nam Cương', category: 'nature', description: 'Đồi cát vàng mịn hoang sơ bên làng Chăm Tuấn Tú với những đường vân cát mềm mại lúc bình minh.', cost: 0, durationHours: 1.5, bestTime: '06:30', lat: 11.5194, lng: 108.9722, imageUrl: IMG.sandDunes },
      { id: 'vuon-nho-thai-an', name: 'Vườn nho Thái An', category: 'food', description: 'Làng nho trù phú trên đường đi Vĩnh Hy, tự tay hái nho chín, thưởng thức mật nho và rượu vang nho.', cost: 80000, durationHours: 1.5, bestTime: '10:00', lat: 11.6528, lng: 109.1617, imageUrl: IMG.teaCountryside },
      { id: 'dong-cuu-an-hoa', name: 'Đồng cừu An Hòa', category: 'nature', description: 'Thảo nguyên nắng gió với hàng nghìn chú cừu chăn thả tự do bên hồ nước và triền núi xanh.', cost: 30000, durationHours: 1.5, bestTime: '08:30', lat: 11.6461, lng: 108.9883, imageUrl: IMG.teaCountryside },
      { id: 'mui-dinh-nt', name: 'Mũi Dinh', category: 'landmark', description: 'Tiểu sa mạc cát trắng bên Bãi Tràng xanh ngắt và ngọn hải đăng cổ trên mỏm đá nhìn xuống cung đường biển.', cost: 150000, durationHours: 2.5, bestTime: '15:00', lat: 11.3717, lng: 109.0156, imageUrl: IMG.sandDunes },
      { id: 'bien-ninh-chu-banh-can', name: 'Biển Ninh Chữ & Bánh căn Phan Rang', category: 'food', description: 'Dạo bờ biển Ninh Chữ cong hình lưỡi liềm rồi thưởng thức bánh căn mực trứng, bánh xèo và thịt cừu nướng.', cost: 140000, durationHours: 2, bestTime: '17:30', lat: 11.5914, lng: 109.0419, imageUrl: IMG.marketStreetFood },
    ],
    localTransport: [
      { label: 'Thuê xe máy', price: 150000, note: 'Cung đường ven biển DT702 đi Hang Rái – Vĩnh Hy đẹp top đầu Việt Nam.' },
      { label: 'Taxi/Grab', price: 240000, note: 'Phù hợp quanh Phan Rang, Ninh Chữ và Tháp Po Klong Garai.' },
      { label: 'Xe riêng theo ngày', price: 850000, note: 'Hợp gia đình kết hợp cung Bắc (Vĩnh Hy) và Nam (Mũi Dinh).' },
    ],
  },
};

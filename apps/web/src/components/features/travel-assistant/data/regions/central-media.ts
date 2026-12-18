const U = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=960`;

/**
 * Curated, verified media URLs already proven reliable in VeXeViet web.
 */
export const CENTRAL_IMAGES = {
  // Verified Wikimedia Commons photography for signature Central Vietnam landmarks
  dragonBridge:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4a/C%E1%BA%A7u_R%E1%BB%93ng.jpg/960px-C%E1%BA%A7u_R%E1%BB%93ng.jpg',
  sonTra:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Ban_dao_Son_Tra.jpg/960px-Ban_dao_Son_Tra.jpg',
  nguHanhSon:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Ngu_hanh_son_toan_canh.jpg/960px-Ngu_hanh_son_toan_canh.jpg',
  goldenBridge:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Golden_Bridge_at_Ba_Na_Hills_20250718.jpg/960px-Golden_Bridge_at_Ba_Na_Hills_20250718.jpg',
  linhUng:
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Linh_Ung_Pagoda_18.jpg/960px-Linh_Ung_Pagoda_18.jpg',

  // Curated category-matched Unsplash photography
  beachTurquoise: U('1507525428034-b723cf961d3e'),
  beachIsland: U('1519046904884-53103b34b206'),
  bayResort: U('1540541338287-41700207dee6'),
  coastalCliff: U('1537956965359-7573183d1f57'),
  sandDunes: U('1509316975850-ff9c5deb0cd9'),
  caveCanyon: U('1500530855697-b586d89ba3ee'),
  riverKarst: U('1528127269322-539801943592'),
  pineHighland: U('1464822759023-fed622ff2c3b'),
  waterfallForest: U('1570366583862-f91883984fde'),
  teaCountryside: U('1557750255-c76072a7aad1'),
  lanternHeritage: U('1559592413-7cec4d0cae2b'),
  pagodaChurch: U('1583417319070-4a69db38a482'),
  chamTomb: U('1596422846543-75c6fc197f07'),
  citadelTemple: U('1555921015-5532091f6026'),
  culturalCraft: U('1563492065599-3520f775eeed'),
  potteryArt: U('1565193566173-7a0ee3dbe261'),
  lakeBridge: U('1509030450996-dd1a26dda07a'),
  seafoodFeast: U('1559737558-2f5a35f4523b'),
  marketStreetFood: U('1555396273-367ea4eb4db5'),
  noodleSpecialty: U('1555126634-323283e090fa'),
} as const;

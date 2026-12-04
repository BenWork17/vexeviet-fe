import type { BusTemplate, SeatDetail } from '@vexeviet/types';

export type SeatPreferenceId =
  | 'anti-motion'
  | 'couple-family'
  | 'scenic-window'
  | 'quiet-sleep'
  | 'best-value';

export interface SeatPreferenceOption {
  id: SeatPreferenceId;
  label: string;
  shortDescription: string;
}

export interface RecommendedSeatItem {
  seat: SeatDetail;
  score: number;
  reasons: string[];
}

export interface SeatRecommendationResult {
  preference: SeatPreferenceId;
  recommendedSeats: RecommendedSeatItem[];
  seatIds: string[];
  summaryText: string;
  isPairMatch: boolean;
}

export const SEAT_PREFERENCE_OPTIONS: SeatPreferenceOption[] = [
  {
    id: 'anti-motion',
    label: 'Ít say xe nhất',
    shortDescription: 'Tầng dưới, hàng giữa êm ái, xa trục bánh sau',
  },
  {
    id: 'couple-family',
    label: 'Đi cặp đôi / Gia đình',
    shortDescription: 'Cặp ghế/giường trống liền kề cùng hàng, cùng tầng',
  },
  {
    id: 'scenic-window',
    label: 'Cửa sổ ngắm cảnh',
    shortDescription: 'Sát cửa sổ, tầm nhìn thoáng ở khu vực đầu và giữa xe',
  },
  {
    id: 'quiet-sleep',
    label: 'Yên tĩnh dễ ngủ',
    shortDescription: 'Tránh cửa lên xuống đầu xe và tiếng động cơ cuối xe',
  },
  {
    id: 'best-value',
    label: 'Giá tiết kiệm nhất',
    shortDescription: 'Ưu tiên mức giá thấp nhất không phụ thu',
  },
];

function getSeatColumns(busTemplate: BusTemplate | null | undefined, seats: SeatDetail[]): string[] {
  if (Array.isArray(busTemplate?.columns) && busTemplate.columns.length > 0) {
    return busTemplate.columns;
  }
  const cols = Array.from(new Set(seats.map((s) => s.column).filter(Boolean))).sort();
  if (cols.length === 3) return ['A', '_', 'B', '_', 'C'];
  if (cols.length === 2) return ['A', '_', 'B'];
  return ['A', 'B', '_', 'C', 'D'];
}

function isWindowColumn(seat: SeatDetail, columns: string[]): boolean {
  if (seat.position === 'WINDOW') return true;
  const seatCols = columns.filter((c) => c !== '_');
  if (seatCols.length === 0) return false;
  return seat.column === seatCols[0] || seat.column === seatCols[seatCols.length - 1];
}

function getSeatKindWord(seat: SeatDetail, busTemplate?: BusTemplate | null): string {
  const busType = String(busTemplate?.busType || '').toUpperCase();
  const floors = busTemplate?.floors || 1;
  const seatType = String(seat.seatType || '').toUpperCase();
  if (busType === 'LIMOUSINE' && floors >= 2) return 'cabin';
  if (busType === 'SLEEPER' || busType === 'SLEEPER_BUS' || seatType === 'SLEEPER') {
    return 'giường';
  }
  return 'ghế';
}

function computeComfortRowBonus(row: number, maxRow: number): number {
  if (maxRow <= 3) return row === 2 ? 25 : 15;
  // Sweet spot is rows 2..4 on 5-8 row buses, or ~25%..55% length on longer buses
  const idealCenter = maxRow <= 8 ? 3 : Math.round(maxRow * 0.38);
  const distance = Math.abs(row - idealCenter);
  const backPenalty = row >= maxRow - 1 ? -28 : 0;
  const frontAxlePenalty = row === 1 ? -8 : 0;
  return Math.max(0, 34 - distance * 7) + backPenalty + frontAxlePenalty;
}

/**
 * Determine adjacency quality between two seats on the same floor and same row.
 * Returns:
 *   2 = directly side-by-side with NO aisle between them (e.g. A+B in A,B,_,C,D)
 *   1 = adjacent across an aisle on the same row (e.g. A+B in A,_,B,_,C or A,_,B)
 *   0 = not adjacent
 */
function getSameRowAdjacency(a: SeatDetail, b: SeatDetail, columns: string[]): 0 | 1 | 2 {
  if ((a.floor || 1) !== (b.floor || 1) || a.row !== b.row) return 0;

  const idxA = columns.indexOf(a.column);
  const idxB = columns.indexOf(b.column);
  if (idxA !== -1 && idxB !== -1) {
    const gap = Math.abs(idxA - idxB);
    if (gap === 1) return 2;
    if (gap === 2 && columns[Math.min(idxA, idxB) + 1] === '_') return 1;
    return 0;
  }

  // Fallback by alphabetical column order if columns metadata is incomplete
  const seatCols = columns.filter((c) => c !== '_');
  const sIdxA = seatCols.indexOf(a.column);
  const sIdxB = seatCols.indexOf(b.column);
  if (sIdxA !== -1 && sIdxB !== -1 && Math.abs(sIdxA - sIdxB) === 1) {
    return 1;
  }
  return 0;
}

function scoreSingleSeat(
  preference: Exclude<SeatPreferenceId, 'couple-family'>,
  seat: SeatDetail,
  context: {
    columns: string[];
    maxRow: number;
    floors: number;
    minPrice: number;
    maxPrice: number;
  }
): RecommendedSeatItem {
  const { columns, maxRow, floors, minPrice, maxPrice } = context;
  const isTwoDeck = floors >= 2;
  const floor = seat.floor || 1;
  const windowSeat = isWindowColumn(seat, columns);
  const reasons: string[] = [];
  let score = 0;

  if (preference === 'anti-motion') {
    if (isTwoDeck) {
      if (floor === 1) {
        score += 48;
        reasons.push('Tầng dưới trọng tâm thấp');
      } else {
        score += 6;
      }
    }
    const rowScore = computeComfortRowBonus(seat.row, maxRow);
    score += rowScore;
    if (seat.row >= 2 && seat.row <= Math.max(4, Math.ceil(maxRow * 0.55))) {
      reasons.push('Hàng giữa êm, ít xóc');
    } else if (seat.row === 1) {
      reasons.push('Đầu xe dễ quan sát đường');
    }
    if (windowSeat) {
      score += 10;
      reasons.push('Gần cửa sổ thoáng');
    }
    // Avoid rear rows explicitly
    if (maxRow >= 5 && seat.row >= maxRow - 1) {
      score -= 15;
    }
  } else if (preference === 'scenic-window') {
    if (windowSeat) {
      score += 60;
      reasons.push('Sát cửa sổ ngắm cảnh');
    } else {
      score -= 20;
    }
    // Front & upper-mid give clearest scenery view
    if (seat.row <= Math.max(3, Math.ceil(maxRow * 0.5))) {
      score += 20 - seat.row * 2;
      reasons.push(seat.row <= 2 ? 'Đầu xe thoáng tầm nhìn' : 'Khu vực giữa xe dễ quan sát');
    }
    if (isTwoDeck && floor === 2 && windowSeat) {
      score += 10;
      reasons.push('Tầng trên tầm nhìn cao rộng');
    }
  } else if (preference === 'quiet-sleep') {
    const isDoorRow = seat.row === 1;
    const isRearEngine = maxRow >= 5 && seat.row >= maxRow - 1;
    if (!isDoorRow && !isRearEngine) {
      score += 44;
      reasons.push('Xa cửa lên xuống & động cơ cuối xe');
    } else if (!isRearEngine) {
      score += 12;
    } else {
      score -= 18;
    }
    // Prefer middle-slightly-back sweet spot away from driver cab chatter
    const quietTarget = maxRow <= 5 ? 3 : Math.max(3, Math.round(maxRow * 0.52));
    score += Math.max(0, 20 - Math.abs(seat.row - quietTarget) * 5);

    if (windowSeat) {
      score += 16;
      reasons.push('Tựa vách cửa sổ ít bị làm phiền');
    }
    if (isTwoDeck && floor === 2) {
      score += 14;
      reasons.push('Tầng trên ít người qua lại');
    }
  } else if (preference === 'best-value') {
    const priceSpread = Math.max(1, maxPrice - minPrice);
    const priceNorm = 1 - (seat.finalPrice - minPrice) / priceSpread;
    score += Math.round(priceNorm * 70);
    if ((seat.priceModifier ?? 0) <= 0) {
      score += 18;
      reasons.push('Không phụ thu');
    }
    if (seat.finalPrice <= minPrice) {
      reasons.push(`Giá tốt nhất ${seat.finalPrice.toLocaleString('vi-VN')}đ`);
    } else {
      reasons.push(`Giá ${seat.finalPrice.toLocaleString('vi-VN')}đ`);
    }
    // Mild comfort tie-breaker among equal-priced seats
    score += Math.round(computeComfortRowBonus(seat.row, maxRow) * 0.25);
    if (windowSeat) {
      score += 5;
      reasons.push('Sát cửa sổ');
    }
  }

  return {
    seat,
    score,
    reasons: reasons.slice(0, 3),
  };
}

function recommendCoupleFamily(
  availableSeats: SeatDetail[],
  columns: string[],
  maxRow: number,
  floors: number,
  busTemplate?: BusTemplate | null
): SeatRecommendationResult {
  const isTwoDeck = floors >= 2;

  interface CandidatePair {
    a: SeatDetail;
    b: SeatDetail;
    adjacency: 1 | 2;
    score: number;
  }

  const pairs: CandidatePair[] = [];

  for (let i = 0; i < availableSeats.length; i += 1) {
    for (let j = i + 1; j < availableSeats.length; j += 1) {
      const a = availableSeats[i]!;
      const b = availableSeats[j]!;
      const adj = getSameRowAdjacency(a, b, columns);
      if (adj !== 0) {
        const floorBonus = isTwoDeck && (a.floor || 1) === 1 ? 22 : 0;
        const rowBonus = computeComfortRowBonus(a.row, maxRow);
        const adjScore = adj === 2 ? 70 : 50;
        const pairScore = adjScore + floorBonus + rowBonus;
        // Order left-to-right consistently
        const leftFirst = columns.indexOf(a.column) <= columns.indexOf(b.column);
        pairs.push({
          a: leftFirst ? a : b,
          b: leftFirst ? b : a,
          adjacency: adj,
          score: pairScore,
        });
      }
    }
  }

  pairs.sort((p1, p2) => {
    if (p2.score !== p1.score) return p2.score - p1.score;
    if ((p1.a.floor || 1) !== (p2.a.floor || 1)) return (p1.a.floor || 1) - (p2.a.floor || 1);
    return p1.a.row - p2.a.row;
  });

  const bestPair = pairs[0];
  if (bestPair) {
    const kindWord = getSeatKindWord(bestPair.a, busTemplate);
    const floorText = isTwoDeck
      ? (bestPair.a.floor || 1) === 1
        ? 'Tầng dưới'
        : 'Tầng trên'
      : `Hàng ${bestPair.a.row}`;
    const adjText =
      bestPair.adjacency === 2 ? 'Ngồi cạnh nhau liền kề' : 'Cùng hàng sát lối đi dễ trao đổi';
    const reasons = [adjText, floorText];
    const items: RecommendedSeatItem[] = [
      { seat: bestPair.a, score: bestPair.score, reasons },
      { seat: bestPair.b, score: bestPair.score, reasons },
    ];

    return {
      preference: 'couple-family',
      recommendedSeats: items,
      seatIds: items.map((item) => item.seat.id),
      summaryText: `Gợi ý cặp ${kindWord} ${bestPair.a.seatLabel} & ${bestPair.b.seatLabel}: ${adjText} · ${floorText}`,
      isPairMatch: true,
    };
  }

  // Fallback when no same-row adjacent pair exists: pick 2 closest seats on the same floor
  const sorted = [...availableSeats].sort((a, b) => {
    if ((a.floor || 1) !== (b.floor || 1)) return (a.floor || 1) - (b.floor || 1);
    if (a.row !== b.row) return a.row - b.row;
    return a.column.localeCompare(b.column);
  });

  const fallbackSeats = sorted.slice(0, Math.min(2, sorted.length));
  const items: RecommendedSeatItem[] = fallbackSeats.map((seat) => ({
    seat,
    score: 20,
    reasons: ['Gần nhau nhất trong các chỗ còn trống'],
  }));

  const labels = items.map((item) => item.seat.seatLabel).join(' & ');
  return {
    preference: 'couple-family',
    recommendedSeats: items,
    seatIds: items.map((item) => item.seat.id),
    summaryText:
      items.length >= 2
        ? `Hết cặp liền kề cùng hàng — gợi ý ${labels} ở vị trí gần nhau nhất`
        : items.length === 1
          ? `Chỉ còn 1 chỗ trống: ${labels}`
          : 'Hiện không còn chỗ trống phù hợp cho cặp đôi / gia đình',
    isPairMatch: false,
  };
}

/**
 * Pure recommendation engine returning Top 2–3 AVAILABLE seats for the chosen preference.
 */
export function recommendSeats(
  seats: SeatDetail[],
  busTemplate: BusTemplate | null | undefined,
  preference: SeatPreferenceId,
  limit = 3
): SeatRecommendationResult {
  const availableSeats = seats.filter((s) => s.status === 'AVAILABLE' && s.isSelectable);

  if (availableSeats.length === 0) {
    return {
      preference,
      recommendedSeats: [],
      seatIds: [],
      summaryText: 'Hiện không còn chỗ trống phù hợp tiêu chí này.',
      isPairMatch: false,
    };
  }

  const columns = getSeatColumns(busTemplate, seats);
  const maxRow = Math.max(
    busTemplate?.rowsPerFloor || 1,
    seats.reduce((max, s) => Math.max(max, s.row || 1), 1)
  );
  const floors = Math.max(
    busTemplate?.floors || 1,
    seats.reduce((max, s) => Math.max(max, s.floor || 1), 1)
  );

  if (preference === 'couple-family') {
    return recommendCoupleFamily(availableSeats, columns, maxRow, floors, busTemplate);
  }

  const prices = availableSeats.map((s) => s.finalPrice);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  const scored = availableSeats
    .map((seat) =>
      scoreSingleSeat(preference, seat, {
        columns,
        maxRow,
        floors,
        minPrice,
        maxPrice,
      })
    )
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if ((a.seat.floor || 1) !== (b.seat.floor || 1)) {
        return (a.seat.floor || 1) - (b.seat.floor || 1);
      }
      if (a.seat.row !== b.seat.row) return a.seat.row - b.seat.row;
      return a.seat.column.localeCompare(b.seat.column);
    });

  const top = scored.slice(0, Math.max(1, Math.min(limit, 3)));
  const lead = top[0]!;
  const kindWord = getSeatKindWord(lead.seat, busTemplate);
  const reasonLine =
    lead.reasons.length > 0 ? lead.reasons.join(' · ') : 'Vị trí cân bằng, thoải mái';

  return {
    preference,
    recommendedSeats: top,
    seatIds: top.map((item) => item.seat.id),
    summaryText: `Gợi ý ${kindWord} ${lead.seat.seatLabel}: ${reasonLine}`,
    isPairMatch: false,
  };
}

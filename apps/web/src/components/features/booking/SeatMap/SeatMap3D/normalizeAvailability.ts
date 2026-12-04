import type { SeatAvailability, SeatDetail } from '@vexeviet/types';

/**
 * Normalize raw SeatAvailability from backend into guaranteed busTemplate, seats, and summary.
 * Handles all VeXeViet templates: Sleeper 42/36, Cabin 20, Limousine 22/36, VIP 29, Standard 45.
 */
export function normalizeSeatAvailabilityData(
  raw: SeatAvailability,
  routeBusType: string | undefined,
  basePrice: number
): SeatAvailability {
  const rawSeats = Array.isArray(raw.seats) ? raw.seats : [];

  let detectedBusType = String(
    raw.busTemplate?.busType || routeBusType || 'STANDARD'
  ).toUpperCase();

  if (detectedBusType === 'SLEEPER_BUS') {
    detectedBusType = 'SLEEPER';
  }

  const hasSleeperLabels = rawSeats.some(
    (s) =>
      s.seatNumber?.includes('-L') ||
      s.seatNumber?.includes('-U') ||
      s.seatLabel?.includes('-L') ||
      s.seatLabel?.includes('-U') ||
      String(s.seatType || '').toUpperCase() === 'SLEEPER'
  );

  const normalizedSeats: SeatDetail[] = rawSeats.map((s, index) => {
    const label = s.seatNumber || s.seatLabel || '';
    let floor = s.floor;
    if (!floor) {
      if (label.includes('-U')) floor = 2;
      else if (label.includes('-L')) floor = 1;
      else floor = 1;
    }

    const rowMatch = label.match(/\d+/);
    const row = s.row || (rowMatch ? parseInt(rowMatch[0], 10) : Math.floor(index / 4) + 1);

    const colMatch = label.match(/[A-Z]/);
    const column =
      s.column || (colMatch ? colMatch[0] : ['A', 'B', 'C', 'D'][index % 4] || 'A');

    const finalPrice =
      typeof s.finalPrice === 'number' && !Number.isNaN(s.finalPrice) && s.finalPrice > 0
        ? s.finalPrice
        : basePrice || 250000;

    return {
      ...s,
      id: s.id || label || `s-${index}`,
      seatNumber: s.seatNumber || label || `${column}${row}`,
      seatLabel: s.seatLabel || label || `${column}${row}`,
      floor,
      row,
      column,
      finalPrice,
      basePrice: typeof s.basePrice === 'number' ? s.basePrice : basePrice || 250000,
      priceModifier:
        typeof s.priceModifier === 'number'
          ? s.priceModifier
          : finalPrice - (basePrice || 250000),
      isSelectable: s.status === 'AVAILABLE' && s.isSelectable !== false,
    };
  });

  const maxFloor = normalizedSeats.reduce((max, s) => Math.max(max, s.floor || 1), 1);
  const maxRow = normalizedSeats.reduce((max, s) => Math.max(max, s.row || 1), 1);
  const uniqueCols = Array.from(
    new Set(normalizedSeats.map((s) => s.column).filter(Boolean))
  ).sort();
  const seatCount = normalizedSeats.length;

  if (hasSleeperLabels && detectedBusType !== 'SLEEPER' && detectedBusType !== 'LIMOUSINE') {
    detectedBusType = 'SLEEPER';
  }

  let busTemplate = raw.busTemplate ? { ...raw.busTemplate } : undefined;

  if (busTemplate && typeof (busTemplate.columns as unknown) === 'string') {
    busTemplate.columns = String(busTemplate.columns)
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
  }

  if (!busTemplate) {
    if (
      detectedBusType === 'LIMOUSINE' &&
      (maxFloor >= 2 || (hasSleeperLabels && uniqueCols.length <= 2))
    ) {
      busTemplate = {
        id: 'auto-cabin-20',
        name: `Cabin Đôi Luxury ${seatCount} Chỗ`,
        busType: 'LIMOUSINE',
        totalSeats: seatCount,
        floors: Math.max(2, maxFloor),
        rowsPerFloor: Math.max(5, maxRow),
        columns: ['A', '_', 'B'],
        layoutImage: null,
      };
    } else if (detectedBusType === 'SLEEPER' || maxFloor >= 2) {
      const cols = uniqueCols.length <= 2 ? ['A', '_', 'B'] : ['A', '_', 'B', '_', 'C'];
      busTemplate = {
        id: 'auto-sleeper',
        name: seatCount >= 38 ? 'Xe Giường Nằm 42 Chỗ' : 'Xe Giường Nằm 34 Chỗ VIP',
        busType: 'SLEEPER',
        totalSeats: seatCount,
        floors: Math.max(2, maxFloor),
        rowsPerFloor: Math.max(maxRow, seatCount >= 38 ? 7 : 6),
        columns: cols,
        layoutImage: null,
      };
    } else if (detectedBusType === 'LIMOUSINE') {
      busTemplate = {
        id: 'auto-limousine',
        name: seatCount <= 25 ? 'Limousine 22 Chỗ VIP' : 'Limousine 34 Chỗ',
        busType: 'LIMOUSINE',
        totalSeats: seatCount,
        floors: 1,
        rowsPerFloor: Math.max(maxRow, seatCount <= 25 ? 11 : 17),
        columns: uniqueCols.length >= 4 ? ['A', 'B', '_', 'C', 'D'] : ['A', '_', 'B'],
        layoutImage: null,
      };
    } else if (detectedBusType === 'VIP') {
      busTemplate = {
        id: 'auto-vip',
        name: `Ghế Ngồi VIP ${seatCount} Chỗ`,
        busType: 'VIP',
        totalSeats: seatCount,
        floors: 1,
        rowsPerFloor: Math.max(maxRow, 8),
        columns: ['A', 'B', '_', 'C', 'D'],
        layoutImage: null,
      };
    } else {
      busTemplate = {
        id: 'auto-standard',
        name: `Xe Ghế Ngồi ${seatCount || 45} Chỗ`,
        busType: 'STANDARD',
        totalSeats: seatCount || 45,
        floors: 1,
        rowsPerFloor: Math.max(maxRow, 12),
        columns: ['A', 'B', '_', 'C', 'D'],
        layoutImage: null,
      };
    }
  } else {
    busTemplate.floors = Math.max(busTemplate.floors || 1, maxFloor);
    busTemplate.rowsPerFloor = Math.max(busTemplate.rowsPerFloor || 1, maxRow);
  }

  const summary = raw.summary ?? {
    totalSeats: normalizedSeats.length,
    availableSeats: normalizedSeats.filter((s) => s.status === 'AVAILABLE').length,
    bookedSeats: normalizedSeats.filter((s) => s.status === 'BOOKED').length,
    heldSeats: normalizedSeats.filter((s) => s.status === 'HELD').length,
    blockedSeats: normalizedSeats.filter((s) => s.status === 'BLOCKED').length,
  };

  return {
    ...raw,
    busTemplate,
    seats: normalizedSeats,
    summary,
  };
}

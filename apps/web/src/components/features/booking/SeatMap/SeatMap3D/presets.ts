import type { BusTemplate, SeatDetail, SeatStatus } from '@vexeviet/types';
import type { SeatData } from '../SeatMap';

/**
 * Convert legacy SeatData[] (used by simple SeatMap fallback) into SeatDetail[] + BusTemplate
 * so the 3D engine can render it cleanly with full interaction.
 */
export function convertLegacySeatsTo3D(
  busType: 'Standard' | 'Limousine',
  seats: SeatData[],
  basePrice = 250000
): { busTemplate: BusTemplate; seats: SeatDetail[] } {
  const isLimousine = busType === 'Limousine';
  const rowLabels = Array.from(
    new Set(seats.map((s) => s.id.charAt(0)).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const columns = isLimousine ? ['A', '_', 'B'] : ['A', 'B', '_', 'C', 'D'];
  const seatCols = columns.filter((c) => c !== '_');

  const mapped: SeatDetail[] = [];

  rowLabels.forEach((rowChar, rowIdx) => {
    const rowSeats = seats.filter((s) => s.id.charAt(0) === rowChar);
    rowSeats.forEach((seat, colIdx) => {
      const column = seatCols[colIdx] || seatCols[seatCols.length - 1] || 'A';
      const isVip = seat.type === 'vip' || isLimousine;
      const surcharge = seat.type === 'vip' ? 50000 : 0;
      const status: SeatStatus =
        seat.status === 'occupied' ? 'BOOKED' : 'AVAILABLE';

      mapped.push({
        id: seat.id,
        seatNumber: seat.id,
        seatLabel: seat.id,
        row: rowIdx + 1,
        column,
        floor: 1,
        seatType: isVip ? 'VIP' : 'STANDARD',
        position:
          colIdx === 0 || colIdx === seatCols.length - 1 ? 'WINDOW' : 'AISLE',
        basePrice,
        priceModifier: surcharge,
        finalPrice: basePrice + surcharge,
        status,
        isSelectable: status === 'AVAILABLE',
        metadata: null,
      });
    });
  });

  const busTemplate: BusTemplate = {
    id: isLimousine ? 'legacy-limousine' : 'legacy-standard',
    name: isLimousine ? 'Limousine VIP' : 'Xe ghế ngồi tiêu chuẩn',
    busType: isLimousine ? 'LIMOUSINE' : 'STANDARD',
    totalSeats: mapped.length,
    floors: 1,
    rowsPerFloor: Math.max(rowLabels.length, 1),
    columns,
    layoutImage: null,
  };

  return { busTemplate, seats: mapped };
}

export type PreviewTemplateKey = 'SLEEPER' | 'CABIN' | 'LIMOUSINE' | 'VIP' | 'STANDARD';

export interface PreviewShowcaseConfig {
  key: PreviewTemplateKey;
  shortLabel: string;
  busTemplate: BusTemplate;
  seats: SeatDetail[];
}

/**
 * Deterministic illustrative cabin blueprints for the BusTypePreview showcase
 * on the Route Detail page (strictly labeled as illustrative preview, NEVER used as API fallback).
 */
export function buildPreviewShowcase(
  key: PreviewTemplateKey
): PreviewShowcaseConfig {
  if (key === 'SLEEPER') {
    const columns = ['A', '_', 'B', '_', 'C'];
    const seatCols = ['A', 'B', 'C'];
    const rows = 5;
    const seats: SeatDetail[] = [];

    for (let floor = 1; floor <= 2; floor += 1) {
      const suffix = floor === 1 ? 'L' : 'U';
      const surcharge = floor === 1 ? 30000 : 0;
      for (let row = 1; row <= rows; row += 1) {
        seatCols.forEach((col, colIdx) => {
          const code = `${col}${row}-${suffix}`;
          const isBooked =
            (floor === 1 && row === 2 && col === 'A') ||
            (floor === 1 && row === 3 && col === 'B') ||
            (floor === 2 && row === 1 && col === 'C') ||
            (floor === 2 && row === 4 && col === 'A');
          const isHeld = floor === 1 && row === 4 && col === 'C';
          const status: SeatStatus = isBooked
            ? 'BOOKED'
            : isHeld
              ? 'HELD'
              : 'AVAILABLE';
          seats.push({
            id: `preview-sleeper-${code}`,
            seatNumber: code,
            seatLabel: code,
            row,
            column: col,
            floor,
            seatType: 'SLEEPER',
            position: colIdx === 1 ? 'MIDDLE' : 'WINDOW',
            basePrice: 350000,
            priceModifier: surcharge,
            finalPrice: 350000 + surcharge,
            status,
            isSelectable: status === 'AVAILABLE',
            metadata: null,
          });
        });
      }
    }

    return {
      key,
      shortLabel: 'Giường nằm 2 tầng',
      busTemplate: {
        id: 'preview-sleeper-2deck',
        name: 'Xe Giường Nằm 2 Tầng',
        busType: 'SLEEPER',
        totalSeats: 40,
        floors: 2,
        rowsPerFloor: rows,
        columns,
        layoutImage: null,
      },
      seats,
    };
  }

  if (key === 'CABIN') {
    const columns = ['A', '_', 'B'];
    const seatCols = ['A', 'B'];
    const rows = 4;
    const seats: SeatDetail[] = [];

    for (let floor = 1; floor <= 2; floor += 1) {
      const suffix = floor === 1 ? 'L' : 'U';
      const surcharge = floor === 1 ? 50000 : 0;
      for (let row = 1; row <= rows; row += 1) {
        seatCols.forEach((col) => {
          const code = `${col}${row}-${suffix}`;
          const isBooked =
            (floor === 1 && row === 1 && col === 'B') ||
            (floor === 2 && row === 2 && col === 'A');
          const isHeld = floor === 2 && row === 3 && col === 'B';
          const status: SeatStatus = isBooked
            ? 'BOOKED'
            : isHeld
              ? 'HELD'
              : 'AVAILABLE';
          seats.push({
            id: `preview-cabin-${code}`,
            seatNumber: code,
            seatLabel: code,
            row,
            column: col,
            floor,
            seatType: 'SLEEPER',
            position: 'WINDOW',
            basePrice: 480000,
            priceModifier: surcharge,
            finalPrice: 480000 + surcharge,
            status,
            isSelectable: status === 'AVAILABLE',
            metadata: null,
          });
        });
      }
    }

    return {
      key,
      shortLabel: 'Cabin đôi 2 tầng',
      busTemplate: {
        id: 'preview-cabin-20',
        name: 'Cabin Đôi Luxury 20 Chỗ',
        busType: 'LIMOUSINE',
        totalSeats: 20,
        floors: 2,
        rowsPerFloor: rows,
        columns,
        layoutImage: null,
      },
      seats,
    };
  }

  if (key === 'LIMOUSINE') {
    const columns = ['A', '_', 'B'];
    const seatCols = ['A', 'B'];
    const rows = 6;
    const seats: SeatDetail[] = [];

    for (let row = 1; row <= rows; row += 1) {
      seatCols.forEach((col) => {
        const code = `${col}${row}`;
        const isBooked = (row === 2 && col === 'A') || (row === 4 && col === 'B');
        const isHeld = row === 3 && col === 'A';
        const status: SeatStatus = isBooked
          ? 'BOOKED'
          : isHeld
            ? 'HELD'
            : 'AVAILABLE';
        seats.push({
          id: `preview-limo-${code}`,
          seatNumber: code,
          seatLabel: code,
          row,
          column: col,
          floor: 1,
          seatType: 'VIP',
          position: 'WINDOW',
          basePrice: 320000,
          priceModifier: 0,
          finalPrice: 320000,
          status,
          isSelectable: status === 'AVAILABLE',
          metadata: null,
        });
      });
    }

    return {
      key,
      shortLabel: 'Limousine VIP',
      busTemplate: {
        id: 'preview-limo-22',
        name: 'Limousine 22 Chỗ VIP',
        busType: 'LIMOUSINE',
        totalSeats: 22,
        floors: 1,
        rowsPerFloor: rows,
        columns,
        layoutImage: null,
      },
      seats,
    };
  }

  const isVip = key === 'VIP';
  const columns = ['A', 'B', '_', 'C', 'D'];
  const seatCols = ['A', 'B', 'C', 'D'];
  const rows = isVip ? 6 : 7;
  const seats: SeatDetail[] = [];

  for (let row = 1; row <= rows; row += 1) {
    seatCols.forEach((col, colIdx) => {
      const code = `${col}${row}`;
      const isBooked =
        (row === 2 && col === 'B') ||
        (row === 3 && col === 'C') ||
        (row === 5 && col === 'D');
      const isHeld = row === 1 && col === 'D';
      const status: SeatStatus = isBooked
        ? 'BOOKED'
        : isHeld
          ? 'HELD'
          : 'AVAILABLE';
      const vipSeat = isVip && row <= 2;

      seats.push({
        id: `preview-${key.toLowerCase()}-${code}`,
        seatNumber: code,
        seatLabel: code,
        row,
        column: col,
        floor: 1,
        seatType: vipSeat ? 'VIP' : 'STANDARD',
        position: colIdx === 0 || colIdx === 3 ? 'WINDOW' : 'AISLE',
        basePrice: isVip ? 180000 : 120000,
        priceModifier: vipSeat ? 30000 : 0,
        finalPrice: (isVip ? 180000 : 120000) + (vipSeat ? 30000 : 0),
        status,
        isSelectable: status === 'AVAILABLE',
        metadata: null,
      });
    });
  }

  return {
    key,
    shortLabel: isVip ? 'Ghế ngồi VIP' : 'Ghế ngồi 45 chỗ',
    busTemplate: {
      id: isVip ? 'preview-vip-29' : 'preview-standard-45',
      name: isVip ? 'Ghế Ngồi VIP 29 Chỗ' : 'Xe Ghế Ngồi 45 Chỗ',
      busType: isVip ? 'VIP' : 'STANDARD',
      totalSeats: isVip ? 29 : 45,
      floors: 1,
      rowsPerFloor: rows,
      columns,
      layoutImage: null,
    },
    seats,
  };
}

/**
 * Format a departureTime string safely to local YYYY-MM-DD (avoiding UTC day-shift for
 * early-morning Asia/Ho_Chi_Minh times and guarding against invalid or time-only strings).
 */
export function formatDepartureDateParam(departureTime?: string | null): string {
  const formatLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  if (!departureTime) {
    return formatLocal(new Date());
  }

  // If already YYYY-MM-DD, preserve exact date string
  const isoDateOnly = /^(\d{4}-\d{2}-\d{2})$/.exec(departureTime.trim());
  if (isoDateOnly && isoDateOnly[1]) {
    return isoDateOnly[1];
  }

  const parsed = new Date(departureTime);
  if (Number.isNaN(parsed.getTime())) {
    return formatLocal(new Date());
  }

  return formatLocal(parsed);
}

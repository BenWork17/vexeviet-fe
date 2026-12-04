import type { BusTemplate, SeatDetail } from '@vexeviet/types';

export type CameraPresetId = 'isometric' | 'top' | 'aisle' | 'side';

export type DeckViewMode = 'exploded' | 'stacked' | 'lower' | 'upper';

export type SeatVisualKind = 'standard' | 'vip' | 'limo' | 'sleeper' | 'cabin';

export interface CameraState {
  pitch: number; // rotateX in deg (4..74)
  yaw: number;   // rotateZ in deg (-180..180)
  zoom: number;  // scale (0.55..1.45)
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  pitch: number;
  yaw: number;
  zoom: number;
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  isometric: {
    id: 'isometric',
    label: 'Góc nhìn 3D',
    pitch: 50,
    yaw: -24,
    zoom: 0.92,
  },
  top: {
    id: 'top',
    label: 'Từ trên xuống',
    pitch: 6,
    yaw: 0,
    zoom: 0.94,
  },
  aisle: {
    id: 'aisle',
    label: 'Lối đi nội thất',
    pitch: 66,
    yaw: 0,
    zoom: 1.02,
  },
  side: {
    id: 'side',
    label: 'Nhìn ngang',
    pitch: 58,
    yaw: -60,
    zoom: 0.88,
  },
};

export const PITCH_MIN = 4;
export const PITCH_MAX = 74;
export const ZOOM_MIN = 0.55;
export const ZOOM_MAX = 1.45;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeYaw(yaw: number): number {
  let next = yaw % 360;
  if (next > 180) next -= 360;
  if (next < -180) next += 360;
  return next;
}

/**
 * Resolve which volumetric 3D seat/berth model should render for a bus template.
 */
export function resolveSeatVisualKind(
  busTemplate: BusTemplate,
  seat?: SeatDetail
): SeatVisualKind {
  const busType = String(busTemplate.busType || 'STANDARD').toUpperCase();
  const isTwoDeck = (busTemplate.floors || 1) >= 2;
  const seatType = String(seat?.seatType || '').toUpperCase();

  if (busType === 'LIMOUSINE' && isTwoDeck) {
    return 'cabin';
  }
  if (busType === 'SLEEPER' || busType === 'SLEEPER_BUS' || seatType === 'SLEEPER') {
    return 'sleeper';
  }
  if (busType === 'LIMOUSINE') {
    return 'limo';
  }
  if (busType === 'VIP' || seatType === 'VIP') {
    return 'vip';
  }
  return 'standard';
}

/**
 * Determine human-readable Vietnamese position metadata for tooltips & screen readers.
 */
export function describeSeatLocation(
  seat: SeatDetail,
  columns: string[],
  maxRow: number,
  floors: number
): {
  deckLabel: string;
  positionLabel: string;
  zoneLabel: string;
  seatKindLabel: string;
} {
  const deckLabel =
    floors >= 2
      ? seat.floor === 2
        ? 'Tầng trên (Tầng 2)'
        : 'Tầng dưới (Tầng 1)'
      : 'Khoang hành khách';

  const seatCols = columns.filter((c) => c !== '_');
  const colIdx = seatCols.indexOf(seat.column);
  let positionLabel = 'Tiêu chuẩn';

  if (
    seat.position === 'WINDOW' ||
    colIdx === 0 ||
    (colIdx > 0 && colIdx === seatCols.length - 1)
  ) {
    if (colIdx === 0) positionLabel = 'Cửa sổ trái';
    else if (colIdx === seatCols.length - 1) positionLabel = 'Cửa sổ phải';
    else positionLabel = 'Sát cửa sổ';
  } else if (seat.position === 'MIDDLE' || (seatCols.length === 3 && colIdx === 1)) {
    positionLabel = 'Dãy giữa';
  } else {
    positionLabel = 'Sát lối đi';
  }

  let zoneLabel = 'Giữa xe (êm ái)';
  if (seat.row <= 2) {
    zoneLabel = 'Đầu xe (ít xóc)';
  } else if (maxRow >= 5 && seat.row >= maxRow - 1) {
    zoneLabel = 'Cuối xe';
  }

  const rawSeatType = String(seat.seatType || '').toUpperCase();
  let seatKindLabel = 'Ghế ngồi';
  if (rawSeatType === 'SLEEPER') {
    seatKindLabel = seatCols.length <= 2 && floors >= 2 ? 'Cabin đôi' : 'Giường nằm';
  } else if (rawSeatType === 'VIP') {
    seatKindLabel = 'Ghế VIP';
  }

  return { deckLabel, positionLabel, zoneLabel, seatKindLabel };
}

export function getSeatStatusMeta(
  seat: SeatDetail,
  isSelected: boolean
): {
  key: 'available' | 'selected' | 'booked' | 'held' | 'blocked';
  label: string;
  actionHint: string;
} {
  if (isSelected) {
    return {
      key: 'selected',
      label: 'Đang chọn',
      actionHint: 'Nhấn để bỏ chọn',
    };
  }
  if (seat.status === 'HELD') {
    return {
      key: 'held',
      label: 'Đang giữ bởi khách khác',
      actionHint: 'Tạm thời không chọn được',
    };
  }
  if (seat.status === 'BLOCKED') {
    return {
      key: 'blocked',
      label: 'Tạm khóa bảo trì',
      actionHint: 'Không mở bán',
    };
  }
  if (seat.status !== 'AVAILABLE' || !seat.isSelectable) {
    return {
      key: 'booked',
      label: 'Đã đặt',
      actionHint: 'Chỗ này đã có khách',
    };
  }
  return {
    key: 'available',
    label: 'Còn trống',
    actionHint: 'Nhấn để chọn chỗ',
  };
}

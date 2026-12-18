import type { TravelAnalysisMeta, TravelAskResult } from '@vexeviet/types';
import { VIETNAM_PROVINCES } from '@/lib/data/provinces';
import type { ChatbotTravelContextPayload } from './chatbot-events';

export interface ChatbotContext {
  origin: string;
  destination: string;
  departureDate: string | null;
}

export interface ChatMessageError {
  message: string;
  requestId?: string;
  code?: string;
  retryQuestion: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  destination?: string;
  origin?: string;
  answer?: TravelAskResult;
  meta?: TravelAnalysisMeta;
  error?: ChatMessageError;
}

export interface DestinationSuggestion {
  label: string;
  value: string;
  regionLabel: string;
  aliases: string[];
}

export const CHATBOT_STORAGE_KEY = 'vexeviet:ai-chatbot:messages:v1';
export const MAX_STORED_MESSAGES = 30;
export const MAX_QUESTION_LENGTH = 350;
export const MIN_QUESTION_LENGTH = 4;

export const DEFAULT_CHATBOT_CONTEXT: ChatbotContext = {
  origin: '',
  destination: 'Đà Nẵng',
  departureDate: null,
};

export const POPULAR_CHAT_DESTINATIONS: DestinationSuggestion[] = [
  { label: 'Đà Nẵng', value: 'Đà Nẵng', regionLabel: 'Miền Trung', aliases: ['da nang', 'danang'] },
  { label: 'Đà Lạt', value: 'Đà Lạt', regionLabel: 'Tây Nguyên', aliases: ['da lat', 'dalat', 'lam dong'] },
  { label: 'Phú Quốc', value: 'Phú Quốc', regionLabel: 'Miền Nam', aliases: ['phu quoc', 'kien giang'] },
  { label: 'Huế', value: 'Huế', regionLabel: 'Miền Trung', aliases: ['hue', 'thua thien hue'] },
  { label: 'Hội An', value: 'Hội An', regionLabel: 'Miền Trung', aliases: ['hoi an', 'quang nam'] },
  { label: 'Nha Trang', value: 'Nha Trang', regionLabel: 'Miền Trung', aliases: ['nha trang', 'khanh hoa'] },
  { label: 'Sa Pa', value: 'Sa Pa', regionLabel: 'Miền Bắc', aliases: ['sa pa', 'sapa', 'lao cai'] },
  { label: 'Hạ Long', value: 'Hạ Long', regionLabel: 'Miền Bắc', aliases: ['ha long', 'halong', 'quang ninh'] },
  { label: 'Hà Nội', value: 'Hà Nội', regionLabel: 'Miền Bắc', aliases: ['ha noi', 'hanoi'] },
  { label: 'TP.HCM', value: 'Hồ Chí Minh', regionLabel: 'Miền Nam', aliases: ['ho chi minh', 'sai gon', 'tphcm', 'hcm'] },
  { label: 'Ninh Bình', value: 'Ninh Bình', regionLabel: 'Miền Bắc', aliases: ['ninh binh', 'trang an'] },
  { label: 'Hà Giang', value: 'Hà Giang', regionLabel: 'Miền Bắc', aliases: ['ha giang', 'dong van'] },
  { label: 'Quy Nhơn', value: 'Quy Nhơn', regionLabel: 'Miền Trung', aliases: ['quy nhon', 'binh dinh'] },
  { label: 'Quảng Bình', value: 'Quảng Bình', regionLabel: 'Miền Trung', aliases: ['quang binh', 'phong nha', 'dong hoi'] },
  { label: 'Vũng Tàu', value: 'Vũng Tàu', regionLabel: 'Miền Nam', aliases: ['vung tau', 'ba ria'] },
  { label: 'Cần Thơ', value: 'Cần Thơ', regionLabel: 'Miền Nam', aliases: ['can tho', 'mien tay'] },
];

const REGION_LABELS: Record<'north' | 'central' | 'south', string> = {
  north: 'Miền Bắc',
  central: 'Miền Trung',
  south: 'Miền Nam',
};

export function normalizeVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function sanitizeDateString(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

export function mergeChatbotContext(
  current: ChatbotContext,
  patch?: Partial<ChatbotTravelContextPayload>,
): ChatbotContext {
  if (!patch) return current;

  const nextDestination =
    typeof patch.destination === 'string' && patch.destination.trim().length > 0
      ? patch.destination.trim()
      : current.destination;

  let nextOrigin = current.origin;
  if (patch.origin !== undefined) {
    nextOrigin = patch.origin.trim();
  }

  // Avoid nonsense "Đà Nẵng đi Đà Nẵng" prompt combinations when only destination changes
  if (
    nextOrigin &&
    normalizeVietnamese(nextOrigin) === normalizeVietnamese(nextDestination)
  ) {
    nextOrigin = '';
  }

  const nextDepartureDate =
    patch.departureDate === undefined
      ? current.departureDate
      : sanitizeDateString(patch.departureDate);

  return {
    origin: nextOrigin,
    destination: nextDestination,
    departureDate: nextDepartureDate,
  };
}

export function resolveContextFromSearchParams(
  params?: Pick<URLSearchParams, 'get'> | null,
): Partial<ChatbotTravelContextPayload> {
  if (!params) return {};
  const origin = params.get('origin') || params.get('from');
  const destination = params.get('destination') || params.get('to');
  const departureDate = params.get('departureDate') || params.get('date');

  const patch: Partial<ChatbotTravelContextPayload> = {};
  if (origin && origin.trim()) {
    patch.origin = origin.trim();
  }
  if (destination && destination.trim()) {
    patch.destination = destination.trim();
  }
  if (departureDate && departureDate.trim()) {
    const validDate = sanitizeDateString(departureDate);
    if (validDate) {
      patch.departureDate = validDate;
    }
  }
  return patch;
}

export function buildContextualQuickPrompts(
  context: Pick<ChatbotContext, 'destination' | 'origin'>,
): string[] {
  const city = context.destination.trim() || DEFAULT_CHATBOT_CONTEXT.destination;
  const origin = context.origin.trim();
  const hasDistinctOrigin =
    origin.length > 0 && normalizeVietnamese(origin) !== normalizeVietnamese(city);

  return [
    `Lịch trình 2 ngày 1 đêm ở ${city}`,
    `Đặc sản nên thử ở ${city}`,
    hasDistinctOrigin
      ? `Xe từ ${origin} đi ${city} hãng nào uy tín?`
      : `Gợi ý nhà xe đi ${city} uy tín & giá vé?`,
    `Mẹo di chuyển & giờ đẹp tránh đông ở ${city}`,
  ];
}

const REQUEST_ID_SUFFIX_REGEX = /\s*\(Mã tham chiếu:\s*([^)]+)\)\s*$/i;

export function extractChatbotError(error: unknown): {
  message: string;
  requestId?: string;
  code?: string;
} {
  const fallbackMessage = 'Không thể kết nối tới Trợ lý AI VeXeViet lúc này. Vui lòng thử lại.';

  if (!error) {
    return { message: fallbackMessage };
  }

  const record =
    typeof error === 'object'
      ? (error as { message?: unknown; requestId?: unknown; code?: unknown })
      : undefined;

  let rawMessage =
    typeof record?.message === 'string' && record.message.trim().length > 0
      ? record.message.trim()
      : typeof error === 'string' && error.trim().length > 0
        ? error.trim()
        : fallbackMessage;

  let requestId =
    typeof record?.requestId === 'string' && record.requestId.trim().length > 0
      ? record.requestId.trim()
      : undefined;

  const suffixMatch = rawMessage.match(REQUEST_ID_SUFFIX_REGEX);
  if (suffixMatch) {
    if (!requestId && suffixMatch[1]) {
      requestId = suffixMatch[1].trim();
    }
    rawMessage = rawMessage.replace(REQUEST_ID_SUFFIX_REGEX, '').trim() || fallbackMessage;
  }

  const code =
    typeof record?.code === 'string' && record.code.trim().length > 0
      ? record.code.trim()
      : undefined;

  return {
    message: rawMessage,
    ...(requestId ? { requestId } : {}),
    ...(code ? { code } : {}),
  };
}

export function searchDestinationSuggestions(query: string, limit = 12): DestinationSuggestion[] {
  const normalizedQuery = normalizeVietnamese(query);

  if (!normalizedQuery) {
    return POPULAR_CHAT_DESTINATIONS.slice(0, limit);
  }

  const seen = new Set<string>();
  const matches: DestinationSuggestion[] = [];

  const pushIfMatch = (item: DestinationSuggestion) => {
    const key = normalizeVietnamese(item.value);
    if (seen.has(key)) return;

    const labelNorm = normalizeVietnamese(item.label);
    const valueNorm = key;
    const matched =
      labelNorm.includes(normalizedQuery) ||
      valueNorm.includes(normalizedQuery) ||
      item.aliases.some((alias) => normalizeVietnamese(alias).includes(normalizedQuery));

    if (matched) {
      seen.add(key);
      matches.push(item);
    }
  };

  for (const item of POPULAR_CHAT_DESTINATIONS) {
    pushIfMatch(item);
  }

  for (const province of VIETNAM_PROVINCES) {
    pushIfMatch({
      label: province.displayName || province.name,
      value: province.name,
      regionLabel: REGION_LABELS[province.region],
      aliases: province.aliases ?? [],
    });
  }

  return matches.slice(0, limit);
}

export function createMessageId(prefix: 'user' | 'assistant'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function getDefaultSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function loadStoredMessages(
  storage: Pick<Storage, 'getItem'> | null = getDefaultSessionStorage(),
): ChatMessage[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(CHATBOT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((entry): entry is ChatMessage => {
        if (!entry || typeof entry !== 'object') return false;
        const candidate = entry as Partial<ChatMessage>;
        return (
          typeof candidate.id === 'string' &&
          (candidate.role === 'user' || candidate.role === 'assistant') &&
          typeof candidate.text === 'string' &&
          typeof candidate.createdAt === 'string'
        );
      })
      .slice(-MAX_STORED_MESSAGES);
  } catch {
    return [];
  }
}

export function saveStoredMessages(
  messages: ChatMessage[],
  storage: Pick<Storage, 'setItem'> | null = getDefaultSessionStorage(),
): void {
  if (!storage) return;
  try {
    const trimmed = messages.slice(-MAX_STORED_MESSAGES);
    storage.setItem(CHATBOT_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore sessionStorage quota or private-mode failures
  }
}

export function clearStoredMessages(
  storage: Pick<Storage, 'removeItem'> | null = getDefaultSessionStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(CHATBOT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

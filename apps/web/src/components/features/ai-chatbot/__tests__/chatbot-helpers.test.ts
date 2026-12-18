import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildContextualQuickPrompts,
  CHATBOT_STORAGE_KEY,
  clearStoredMessages,
  DEFAULT_CHATBOT_CONTEXT,
  extractChatbotError,
  loadStoredMessages,
  MAX_STORED_MESSAGES,
  mergeChatbotContext,
  resolveContextFromSearchParams,
  saveStoredMessages,
  searchDestinationSuggestions,
  type ChatMessage,
} from '../chatbot-helpers';
import {
  OPEN_CHATBOT_EVENT,
  openAiChatbot,
  syncChatbotTravelContext,
  TRAVEL_CONTEXT_EVENT,
} from '../chatbot-events';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('buildContextualQuickPrompts', () => {
  it('adapts prompts with origin and destination when distinct', () => {
    const prompts = buildContextualQuickPrompts({
      origin: 'Huế',
      destination: 'Đà Nẵng',
    });

    expect(prompts).toHaveLength(4);
    expect(prompts[0]).toContain('Đà Nẵng');
    expect(prompts[1]).toContain('Đặc sản');
    expect(prompts[2]).toBe('Xe từ Huế đi Đà Nẵng hãng nào uy tín?');
    expect(prompts[3]).toContain('tránh đông');
  });

  it('omits origin route phrasing when origin is empty or equals destination', () => {
    const promptsNoOrigin = buildContextualQuickPrompts({
      origin: '',
      destination: 'Phú Quốc',
    });
    expect(promptsNoOrigin[2]).toBe('Gợi ý nhà xe đi Phú Quốc uy tín & giá vé?');

    const promptsSameCity = buildContextualQuickPrompts({
      origin: 'da nang',
      destination: 'Đà Nẵng',
    });
    expect(promptsSameCity[2]).toBe('Gợi ý nhà xe đi Đà Nẵng uy tín & giá vé?');
  });
});

describe('mergeChatbotContext & resolveContextFromSearchParams', () => {
  it('merges destination sync patches while clearing matching origin', () => {
    const initial = { origin: 'Đà Nẵng', destination: 'Huế', departureDate: '2026-12-20' };
    const merged = mergeChatbotContext(initial, { destination: 'Đà Nẵng' });

    expect(merged.destination).toBe('Đà Nẵng');
    expect(merged.origin).toBe('');
    expect(merged.departureDate).toBe('2026-12-20');
  });

  it('ignores blank destination and invalid departureDate values', () => {
    const merged = mergeChatbotContext(DEFAULT_CHATBOT_CONTEXT, {
      origin: ' Hà Nội ',
      destination: '   ',
      departureDate: 'not-a-date',
    });

    expect(merged.origin).toBe('Hà Nội');
    expect(merged.destination).toBe(DEFAULT_CHATBOT_CONTEXT.destination);
    expect(merged.departureDate).toBeNull();
  });

  it('extracts origin, destination, and valid date from URLSearchParams', () => {
    const params = new URLSearchParams('from=H%C3%A0%20N%E1%BB%99i&to=Sa%20Pa&date=2026-12-25');
    expect(resolveContextFromSearchParams(params)).toEqual({
      origin: 'Hà Nội',
      destination: 'Sa Pa',
      departureDate: '2026-12-25',
    });

    const invalidDateParams = new URLSearchParams('origin=Hu%E1%BA%BF&destination=%C4%90%C3%A0%20N%E1%BA%B5ng&departureDate=invalid');
    expect(resolveContextFromSearchParams(invalidDateParams)).toEqual({
      origin: 'Huế',
      destination: 'Đà Nẵng',
    });
  });
});

describe('extractChatbotError', () => {
  it('extracts structured message, requestId, and code without duplicating requestId suffix', () => {
    const apiErr = Object.assign(
      new Error('Dịch vụ AI tạm quá tải (Mã tham chiếu: req-abc-123)'),
      { requestId: 'req-abc-123', code: 'SERVICE_UNAVAILABLE', status: 503 },
    );

    expect(extractChatbotError(apiErr)).toEqual({
      message: 'Dịch vụ AI tạm quá tải',
      requestId: 'req-abc-123',
      code: 'SERVICE_UNAVAILABLE',
    });
  });

  it('extracts requestId from error message suffix even when property is absent', () => {
    const err = new Error('Không tìm thấy dữ liệu tuyến (Mã tham chiếu: trace-9988)');
    expect(extractChatbotError(err)).toEqual({
      message: 'Không tìm thấy dữ liệu tuyến',
      requestId: 'trace-9988',
    });
  });

  it('returns Vietnamese fallback message for unknown/empty errors', () => {
    const parsed = extractChatbotError(null);
    expect(parsed.message).toContain('Trợ lý AI VeXeViet');
    expect(parsed.requestId).toBeUndefined();
  });
});

describe('searchDestinationSuggestions', () => {
  it('matches accented and unaccented Vietnamese travel destinations', () => {
    const phuQuoc = searchDestinationSuggestions('phu quoc');
    expect(phuQuoc.some((item) => item.value === 'Phú Quốc')).toBe(true);

    const haGiang = searchDestinationSuggestions('ha giang');
    expect(haGiang.some((item) => item.value === 'Hà Giang')).toBe(true);

    const saiGon = searchDestinationSuggestions('sai gon');
    expect(saiGon.some((item) => item.value === 'Hồ Chí Minh')).toBe(true);
  });

  it('returns curated popular destinations when query is empty', () => {
    const list = searchDestinationSuggestions('', 8);
    expect(list).toHaveLength(8);
    expect(list[0]?.value).toBe('Đà Nẵng');
  });
});

describe('sessionStorage message persistence', () => {
  it('saves, loads, caps at MAX_STORED_MESSAGES, and clears messages safely', () => {
    const storage = createMemoryStorage();
    const batch: ChatMessage[] = Array.from({ length: MAX_STORED_MESSAGES + 5 }, (_, idx) => ({
      id: `msg-${idx}`,
      role: idx % 2 === 0 ? 'user' : 'assistant',
      text: `Tin nhắn ${idx}`,
      createdAt: '2026-12-17T16:00:00.000Z',
    }));

    saveStoredMessages(batch, storage);
    const restored = loadStoredMessages(storage);
    expect(restored).toHaveLength(MAX_STORED_MESSAGES);
    expect(restored[0]?.id).toBe('msg-5');

    clearStoredMessages(storage);
    expect(loadStoredMessages(storage)).toEqual([]);
  });

  it('handles corrupted storage JSON without throwing', () => {
    const storage = createMemoryStorage();
    storage.setItem(CHATBOT_STORAGE_KEY, '{invalid-json');
    expect(loadStoredMessages(storage)).toEqual([]);
  });
});

describe('chatbot window event helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('dispatches sanitized CustomEvent payloads for openAiChatbot and syncChatbotTravelContext', () => {
    const dispatchEvent = vi.fn();
    class MockCustomEvent<T> {
      type: string;
      detail: T;
      constructor(type: string, init?: { detail: T }) {
        this.type = type;
        this.detail = init?.detail as T;
      }
    }

    vi.stubGlobal('window', { dispatchEvent });
    vi.stubGlobal('CustomEvent', MockCustomEvent);

    openAiChatbot({
      origin: ' Huế ',
      destination: ' Đà Nẵng ',
      departureDate: '2026-12-20',
      prompt: ' Đặc sản ngon? ',
    });

    expect(dispatchEvent).toHaveBeenCalledTimes(1);
    const openEvent = dispatchEvent.mock.calls[0]![0] as MockCustomEvent<Record<string, unknown>>;
    expect(openEvent.type).toBe(OPEN_CHATBOT_EVENT);
    expect(openEvent.detail).toEqual({
      origin: 'Huế',
      destination: 'Đà Nẵng',
      departureDate: '2026-12-20',
      prompt: 'Đặc sản ngon?',
    });

    syncChatbotTravelContext({
      origin: 'Hà Nội',
      destination: 'Hà Giang',
      departureDate: 'bad-date',
    });

    expect(dispatchEvent).toHaveBeenCalledTimes(2);
    const syncEvent = dispatchEvent.mock.calls[1]![0] as MockCustomEvent<Record<string, unknown>>;
    expect(syncEvent.type).toBe(TRAVEL_CONTEXT_EVENT);
    expect(syncEvent.detail).toEqual({
      origin: 'Hà Nội',
      destination: 'Hà Giang',
      departureDate: null,
    });
  });
});

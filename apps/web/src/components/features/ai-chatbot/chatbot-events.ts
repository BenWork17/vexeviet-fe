'use client';

export const OPEN_CHATBOT_EVENT = 'vexeviet:open-chatbot';
export const TRAVEL_CONTEXT_EVENT = 'vexeviet:travel-context';

export interface ChatbotTravelContextPayload {
  origin?: string;
  destination?: string;
  departureDate?: string | null;
}

export interface OpenChatbotPayload extends ChatbotTravelContextPayload {
  prompt?: string;
}

function sanitizeOptionalString(value?: string): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function sanitizeTravelContextPayload(
  payload?: ChatbotTravelContextPayload,
): ChatbotTravelContextPayload {
  if (!payload) return {};
  const result: ChatbotTravelContextPayload = {};
  if (payload.origin !== undefined) {
    result.origin = payload.origin.trim();
  }
  const dest = sanitizeOptionalString(payload.destination);
  if (dest !== undefined) {
    result.destination = dest;
  }
  if (payload.departureDate !== undefined) {
    if (payload.departureDate === null) {
      result.departureDate = null;
    } else {
      const trimmedDate = payload.departureDate.trim();
      result.departureDate = /^\d{4}-\d{2}-\d{2}$/.test(trimmedDate) ? trimmedDate : null;
    }
  }
  return result;
}

/**
 * Open the global floating VeXeViet AI Travel Chatbot from any page or button.
 * Optionally syncs travel context (origin, destination, departureDate) and/or immediately sends a prompt.
 */
export function openAiChatbot(payload?: OpenChatbotPayload): void {
  if (typeof window === 'undefined') return;
  const detail: OpenChatbotPayload = sanitizeTravelContextPayload(payload);
  const prompt = sanitizeOptionalString(payload?.prompt);
  if (prompt !== undefined) {
    detail.prompt = prompt;
  }
  window.dispatchEvent(new CustomEvent<OpenChatbotPayload>(OPEN_CHATBOT_EVENT, { detail }));
}

/**
 * Sync the active travel context (e.g., from /travel destination selector) into the floating AI Chatbot
 * without forcing the chat drawer open.
 */
export function syncChatbotTravelContext(payload: ChatbotTravelContextPayload): void {
  if (typeof window === 'undefined') return;
  const detail = sanitizeTravelContextPayload(payload);
  window.dispatchEvent(new CustomEvent<ChatbotTravelContextPayload>(TRAVEL_CONTEXT_EVENT, { detail }));
}

export function subscribeOpenChatbot(
  handler: (payload: OpenChatbotPayload) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<OpenChatbotPayload | undefined>;
    handler(customEvent.detail ?? {});
  };
  window.addEventListener(OPEN_CHATBOT_EVENT, listener);
  return () => window.removeEventListener(OPEN_CHATBOT_EVENT, listener);
}

export function subscribeTravelContext(
  handler: (payload: ChatbotTravelContextPayload) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<ChatbotTravelContextPayload | undefined>;
    handler(customEvent.detail ?? {});
  };
  window.addEventListener(TRAVEL_CONTEXT_EVENT, listener);
  return () => window.removeEventListener(TRAVEL_CONTEXT_EVENT, listener);
}

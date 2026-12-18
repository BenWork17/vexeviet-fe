'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { askTravelRag } from '@/lib/api/travel';
import { subscribeOpenChatbot, subscribeTravelContext } from './chatbot-events';
import {
  buildContextualQuickPrompts,
  clearStoredMessages,
  createMessageId,
  DEFAULT_CHATBOT_CONTEXT,
  extractChatbotError,
  loadStoredMessages,
  mergeChatbotContext,
  MIN_QUESTION_LENGTH,
  resolveContextFromSearchParams,
  saveStoredMessages,
  type ChatbotContext,
  type ChatMessage,
} from './chatbot-helpers';

export interface UseAiChatbotOptions {
  onFocusInput?: () => void;
  onFocusFab?: () => void;
}

export function useAiChatbot({ onFocusInput, onFocusFab }: UseAiChatbotOptions = {}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const [destPickerOpen, setDestPickerOpen] = useState(false);
  const [context, setContext] = useState<ChatbotContext>(DEFAULT_CHATBOT_CONTEXT);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const contextRef = useRef<ChatbotContext>(context);
  const loadingRef = useRef<boolean>(loading);
  const requestSeqRef = useRef<number>(0);
  const prevPathnameRef = useRef<string | null>(pathname);

  useEffect(() => {
    contextRef.current = context;
  }, [context]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  // Restore session messages after mount (avoids SSR hydration mismatch)
  useEffect(() => {
    setMessages(loadStoredMessages());
    setHydrated(true);
  }, []);

  // Persist multi-turn conversation in sessionStorage
  useEffect(() => {
    if (!hydrated) return;
    if (messages.length === 0) {
      clearStoredMessages();
      return;
    }
    saveStoredMessages(messages);
  }, [hydrated, messages]);

  // Sync context automatically from URL query params (/search, /travel, etc.)
  const paramOrigin = searchParams.get('origin') || searchParams.get('from');
  const paramDest = searchParams.get('destination') || searchParams.get('to');
  const paramDate = searchParams.get('departureDate') || searchParams.get('date');

  useEffect(() => {
    const urlPatch = resolveContextFromSearchParams(searchParams);
    if (Object.keys(urlPatch).length === 0) return;
    setContext((prev) => {
      const next = mergeChatbotContext(prev, urlPatch);
      contextRef.current = next;
      return next;
    });
  }, [paramOrigin, paramDest, paramDate, searchParams]);

  // Close mobile bottom-sheet automatically after navigating to a new route
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setIsOpen(false);
        setDestPickerOpen(false);
      }
    }
  }, [pathname]);

  const sendQuestion = useCallback(
    async (rawQuestion: string, overrideContext?: ChatbotContext) => {
      const trimmed = rawQuestion.trim();
      if (trimmed.length < MIN_QUESTION_LENGTH || loadingRef.current) return;

      const activeCtx = overrideContext ?? contextRef.current;
      const seq = ++requestSeqRef.current;

      const userMessage: ChatMessage = {
        id: createMessageId('user'),
        role: 'user',
        text: trimmed,
        createdAt: new Date().toISOString(),
        destination: activeCtx.destination,
        origin: activeCtx.origin || undefined,
      };

      setInput('');
      setDestPickerOpen(false);
      setMessages((prev) => [...prev, userMessage]);
      loadingRef.current = true;
      setLoading(true);

      try {
        const response = await askTravelRag({
          question: trimmed,
          destination: activeCtx.destination,
          origin: activeCtx.origin || null,
          departureDate: activeCtx.departureDate || null,
        });

        if (requestSeqRef.current !== seq) return;

        const assistantMessage: ChatMessage = {
          id: createMessageId('assistant'),
          role: 'assistant',
          text: response.result.answer,
          createdAt: new Date().toISOString(),
          destination: activeCtx.destination,
          origin: activeCtx.origin || undefined,
          answer: response.result,
          meta: response.meta,
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err: unknown) {
        if (requestSeqRef.current !== seq) return;

        const parsedError = extractChatbotError(err);
        const errorMessage: ChatMessage = {
          id: createMessageId('assistant'),
          role: 'assistant',
          text: parsedError.message,
          createdAt: new Date().toISOString(),
          destination: activeCtx.destination,
          origin: activeCtx.origin || undefined,
          error: {
            message: parsedError.message,
            requestId: parsedError.requestId,
            code: parsedError.code,
            retryQuestion: trimmed,
          },
        };

        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        if (requestSeqRef.current === seq) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    },
    [],
  );

  // Listen for global travel context sync & programmatic open events
  useEffect(() => {
    const unsubContext = subscribeTravelContext((payload) => {
      setContext((prev) => {
        const next = mergeChatbotContext(prev, payload);
        contextRef.current = next;
        return next;
      });
    });

    const unsubOpen = subscribeOpenChatbot((payload) => {
      const merged = mergeChatbotContext(contextRef.current, payload);
      contextRef.current = merged;
      setContext(merged);
      setIsOpen(true);

      if (payload.prompt && payload.prompt.trim().length >= MIN_QUESTION_LENGTH) {
        void sendQuestion(payload.prompt, merged);
      } else {
        window.setTimeout(() => onFocusInput?.(), 60);
      }
    });

    return () => {
      unsubContext();
      unsubOpen();
    };
  }, [onFocusInput, sendQuestion]);

  // Close with Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (destPickerOpen) {
        setDestPickerOpen(false);
        return;
      }
      setIsOpen(false);
      window.setTimeout(() => onFocusFab?.(), 20);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, destPickerOpen, onFocusFab]);

  const quickPrompts = useMemo(() => buildContextualQuickPrompts(context), [context]);

  const openDrawer = useCallback(() => {
    setIsOpen(true);
    window.setTimeout(() => onFocusInput?.(), 60);
  }, [onFocusInput]);

  const closeDrawer = useCallback(() => {
    setDestPickerOpen(false);
    setIsOpen(false);
    window.setTimeout(() => onFocusFab?.(), 20);
  }, [onFocusFab]);

  const clearConversation = useCallback(() => {
    requestSeqRef.current += 1;
    loadingRef.current = false;
    setLoading(false);
    setMessages([]);
    clearStoredMessages();
    onFocusInput?.();
  }, [onFocusInput]);

  const setDestination = useCallback((nextDest: string) => {
    setContext((prev) => {
      const next = mergeChatbotContext(prev, { destination: nextDest });
      contextRef.current = next;
      return next;
    });
  }, []);

  const setOrigin = useCallback((nextOrigin: string) => {
    setContext((prev) => {
      const next = mergeChatbotContext(prev, { origin: nextOrigin });
      contextRef.current = next;
      return next;
    });
  }, []);

  return {
    isOpen,
    destPickerOpen,
    setDestPickerOpen,
    context,
    messages,
    input,
    setInput,
    loading,
    quickPrompts,
    sendQuestion,
    openDrawer,
    closeDrawer,
    clearConversation,
    setDestination,
    setOrigin,
  };
}

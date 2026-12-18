'use client';

import '@/styles/ai-chatbot.css';
import { useCallback, useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { Bot, Loader2, Send, Sparkles, Trash2, X } from 'lucide-react';
import { MAX_QUESTION_LENGTH, MIN_QUESTION_LENGTH } from './chatbot-helpers';
import { ChatDestinationPicker } from './ChatDestinationPicker';
import {
  ChatMessageBubble,
  ChatTypingBubble,
  WelcomeMessageCard,
} from './ChatMessageBubble';
import { useAiChatbot } from './useAiChatbot';

export function VeXeVietAiChatbot() {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const focusFab = useCallback(() => {
    fabRef.current?.focus();
  }, []);

  const {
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
  } = useAiChatbot({ onFocusInput: focusInput, onFocusFab: focusFab });

  // Auto-scroll to newest message
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [isOpen, messages, loading]);

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendQuestion(input);
  };

  const handleTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendQuestion(input);
    }
  };

  const canSend = !loading && input.trim().length >= MIN_QUESTION_LENGTH;
  const assistantTurnCount = messages.filter((item) => item.role === 'assistant').length;

  return (
    <div className="vxc-root no-print">
      {!isOpen && (
        <button
          ref={fabRef}
          type="button"
          onClick={openDrawer}
          data-testid="ai-chatbot-fab"
          aria-label="Mở Trợ lý AI VeXeViet"
          aria-haspopup="dialog"
          aria-expanded={false}
          className="vxc-fab"
        >
          <span className="vxc-fab-icon-wrap" aria-hidden="true">
            <Sparkles className="h-4 w-4" />
            <span className="vxc-fab-online-dot" />
          </span>
          <span className="vxc-fab-label">Trợ lý AI</span>
          {assistantTurnCount > 0 && (
            <span className="vxc-fab-badge" aria-label={`${assistantTurnCount} câu trả lời`}>
              {assistantTurnCount}
            </span>
          )}
        </button>
      )}

      {isOpen && (
        <>
          <div className="vxc-backdrop" aria-hidden="true" onClick={closeDrawer} />

          <section
            role="dialog"
            aria-label="Trợ lý Du lịch AI VeXeViet"
            data-testid="ai-chatbot-drawer"
            className="vxc-drawer"
          >
            {/* Header */}
            <header className="vxc-header">
              <div className="vxc-header-top">
                <div className="vxc-header-identity">
                  <span className="vxc-header-avatar" aria-hidden="true">
                    <Bot className="h-5 w-5" />
                    <span className="vxc-fab-online-dot" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="vxc-header-title truncate">Trợ lý Du lịch AI VeXeViet</h2>
                    <p className="vxc-header-subtitle truncate">
                      Hybrid RAG · Dữ liệu du lịch &amp; tuyến xe thật
                    </p>
                  </div>
                </div>

                <div className="vxc-header-actions">
                  <button
                    type="button"
                    onClick={clearConversation}
                    disabled={messages.length === 0 && !loading}
                    title="Xoá lịch sử trò chuyện"
                    aria-label="Xoá lịch sử trò chuyện"
                    className="vxc-icon-btn"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    title="Đóng (Esc)"
                    aria-label="Đóng khung chat Trợ lý AI"
                    className="vxc-icon-btn"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="vxc-header-context-row">
                <ChatDestinationPicker
                  destination={context.destination}
                  origin={context.origin}
                  open={destPickerOpen}
                  onOpenChange={setDestPickerOpen}
                  onSelectDestination={setDestination}
                  onChangeOrigin={setOrigin}
                />

                {context.origin && (
                  <span
                    className="vxc-route-chip"
                    title={`Tuyến đang chọn: ${context.origin} → ${context.destination}`}
                  >
                    Từ {context.origin}
                    {context.departureDate ? ` · ${context.departureDate}` : ''}
                  </span>
                )}
              </div>
            </header>

            {/* Message Feed */}
            <div className="vxc-messages" data-testid="ai-chatbot-messages" aria-live="polite">
              <WelcomeMessageCard
                destination={context.destination}
                origin={context.origin || undefined}
              />

              {messages.length === 0 && (
                <div className="vxc-prompts-block" aria-label="Câu hỏi gợi ý nhanh">
                  <span className="vxc-prompts-heading">Hỏi nhanh về {context.destination}:</span>
                  <div className="vxc-prompts-grid">
                    {quickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={loading}
                        onClick={() => void sendQuestion(prompt)}
                        className="vxc-prompt-chip"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((message) => (
                <ChatMessageBubble
                  key={message.id}
                  message={message}
                  loading={loading}
                  onSelectFollowUp={(prompt) => void sendQuestion(prompt)}
                  onRetry={(question) => void sendQuestion(question)}
                />
              ))}

              {loading && <ChatTypingBubble destination={context.destination} />}

              <div ref={messagesEndRef} />
            </div>

            {/* Compact Quick Prompt Bar during ongoing chat */}
            {messages.length > 0 && (
              <div className="vxc-prompts-bar" aria-label="Gợi ý câu hỏi nhanh">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendQuestion(prompt)}
                    className="vxc-prompt-pill"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={handleFormSubmit}
              className={
                messages.length === 0 ? 'vxc-composer vxc-composer--bordered' : 'vxc-composer'
              }
            >
              <label htmlFor="vxc-chat-input" className="sr-only">
                Nhập câu hỏi cho Trợ lý AI VeXeViet
              </label>
              <textarea
                id="vxc-chat-input"
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleTextareaKeyDown}
                placeholder={`Hỏi lịch trình, đặc sản, nhà xe đi ${context.destination}…`}
                maxLength={MAX_QUESTION_LENGTH}
                data-testid="ai-chatbot-input"
                className="vxc-input"
              />
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Gửi câu hỏi tới Trợ lý AI"
                data-testid="ai-chatbot-send"
                className="vxc-send-btn"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}

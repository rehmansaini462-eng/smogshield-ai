"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Send, Loader2 } from "lucide-react";
import { MAX_MESSAGE_LENGTH } from "@/lib/validation/assistant";

interface ChatInputProps {
  isSending: boolean;
  isContextLoading?: boolean;
  onSend: (message: string) => void;
}

export function ChatInput({
  isSending,
  isContextLoading = false,
  onSend,
}: ChatInputProps) {
  const [value, setValue] = useState("");

  function submitMessage() {
    const trimmed = value.trim();
    if (!trimmed || isSending || isContextLoading) {
      return;
    }
    onSend(trimmed);
    setValue("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitMessage();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitMessage();
    }
  }

  const trimmedLength = value.trim().length;
  const isDisabled = isSending || isContextLoading || trimmedLength === 0;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 border-t border-slate-800/90 bg-slate-950/60 p-3 sm:p-4"
    >
      <div className="flex items-end gap-2">
        <label htmlFor="assistant-message-input" className="sr-only">
          Ask SmogShield AI Assistant
        </label>
        <textarea
          id="assistant-message-input"
          rows={2}
          maxLength={MAX_MESSAGE_LENGTH}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about today's AQI, outdoor exercise, masks, or indoor air..."
          disabled={isSending}
          className="min-h-[48px] max-h-36 flex-1 resize-y rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isDisabled}
          aria-label="Send message"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-medium text-white transition-colors hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Send</span>
        </button>
      </div>
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
        {isContextLoading ? (
          <span role="status" aria-live="polite" className="text-teal-400">
            Loading air-quality context before sending...
          </span>
        ) : (
          <span>Press Enter to send · Shift+Enter for new line</span>
        )}
        <span>
          {value.length}/{MAX_MESSAGE_LENGTH}
        </span>
      </div>
    </form>
  );
}

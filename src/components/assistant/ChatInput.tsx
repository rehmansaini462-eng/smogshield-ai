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
      className="flex flex-col gap-2.5 border-t border-white/[0.08] bg-slate-950/70 p-3.5 sm:p-4 backdrop-blur-md rounded-b-2xl"
    >
      <div className="flex items-end gap-2.5">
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
          className="min-h-[48px] max-h-36 flex-1 resize-y rounded-xl border border-white/[0.08] bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-all duration-200 focus:border-cyan-500/50 focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isDisabled}
          aria-label="Send message"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 px-4 text-sm font-medium text-white shadow-[0_0_15px_rgba(6,182,212,0.22)] transition-all duration-200 hover:from-cyan-500 hover:to-cyan-400 hover:shadow-[0_0_20px_rgba(6,182,212,0.32)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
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
          <span role="status" aria-live="polite" className="text-cyan-400 font-medium">
            Loading air-quality context before sending...
          </span>
        ) : (
          <span>Press Enter to send · Shift+Enter for new line</span>
        )}
        <span className="font-mono tabular-nums text-slate-400">
          {value.length}/{MAX_MESSAGE_LENGTH}
        </span>
      </div>
    </form>
  );
}

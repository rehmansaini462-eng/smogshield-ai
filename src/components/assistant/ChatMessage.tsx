import { Bot, User } from "lucide-react";
import { SafeMarkdown } from "./SafeMarkdown";
import type { ChatMessageItem } from "@/types/assistant";

interface ChatMessageProps {
  message: ChatMessageItem;
}

function formatMessageTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";
  const formattedTime = formatMessageTime(message.timestamp);

  return (
    <article
      aria-label={isUser ? "Your message" : "SmogShield AI response"}
      className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
          isUser
            ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.12)]"
            : "border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 via-slate-900 to-emerald-500/10 text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Bot className="h-4 w-4" aria-hidden="true" />
        )}
      </div>

      <div
        className={`max-w-[85%] space-y-1 sm:max-w-[80%] ${
          isUser ? "items-end text-right" : "items-start text-left"
        }`}
      >
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed backdrop-blur-md ${
            isUser
              ? "whitespace-pre-wrap rounded-tr-sm border border-cyan-500/35 bg-gradient-to-br from-cyan-950/40 via-slate-900/80 to-slate-900/95 text-white shadow-[0_4px_20px_rgba(6,182,212,0.08)]"
              : "rounded-tl-sm border border-white/[0.08] bg-[#0b1120]/90 text-slate-100 shadow-[0_4px_24px_rgba(0,0,0,0.3)]"
          }`}
        >
          {isUser ? message.content : <SafeMarkdown content={message.content} />}
        </div>
        {formattedTime ? (
          <p className="px-1 font-mono text-[11px] text-slate-500">{formattedTime}</p>
        ) : null}
      </div>
    </article>
  );
}

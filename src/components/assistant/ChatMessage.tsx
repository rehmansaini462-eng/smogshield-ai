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
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
          isUser
            ? "border-slate-700 bg-slate-800 text-slate-200"
            : "border-teal-500/30 bg-teal-500/10 text-teal-400"
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Bot className="h-4 w-4" aria-hidden="true" />
        )}
      </div>

      <div
        className={`max-w-[85%] space-y-1.5 sm:max-w-[78%] ${
          isUser ? "items-end text-right" : "items-start text-left"
        }`}
      >
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? "whitespace-pre-wrap rounded-tr-sm border border-teal-500/30 bg-teal-600/20 text-slate-50"
              : "rounded-tl-sm border border-slate-800 bg-slate-900/90 text-slate-200"
          }`}
        >
          {isUser ? message.content : <SafeMarkdown content={message.content} />}
        </div>
        {formattedTime ? (
          <p className="px-1 text-[11px] text-slate-500">{formattedTime}</p>
        ) : null}
      </div>
    </article>
  );
}

import { Bot } from "lucide-react";

export function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="SmogShield AI is generating a response"
      className="flex items-start gap-3"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-teal-500/30 bg-teal-500/10 text-teal-400">
        <Bot className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900/90 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400 [animation-delay:-0.3s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400 [animation-delay:-0.15s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400" />
          <span className="ml-2 text-xs text-slate-400">Thinking...</span>
        </div>
      </div>
    </div>
  );
}

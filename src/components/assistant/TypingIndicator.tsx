import { Bot } from "lucide-react";

export function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="SmogShield AI is generating a response"
      className="flex items-start gap-3"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 via-slate-900 to-emerald-500/10 text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.15)]">
        <Bot className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="rounded-2xl rounded-tl-sm border border-white/[0.08] bg-[#0b1120]/90 px-4 py-3 shadow-[0_4px_24px_rgba(0,0,0,0.3)] backdrop-blur-md">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.5)] [animation-delay:-0.3s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.5)] [animation-delay:-0.15s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.5)]" />
          <span className="ml-2 font-mono text-xs text-slate-400">Thinking...</span>
        </div>
      </div>
    </div>
  );
}

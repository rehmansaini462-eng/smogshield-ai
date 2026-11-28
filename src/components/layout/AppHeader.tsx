import { ShieldCheck, LayoutDashboard, Bot, Wrench } from "lucide-react";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight text-slate-50">
              SmogShield AI
            </p>
            <p className="text-xs text-slate-400">
              Urban Air Quality Intelligence
            </p>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1.5"
        >
          <span
            aria-current="page"
            className="inline-flex items-center gap-2 rounded-lg border border-teal-500/30 bg-teal-500/10 px-3 py-1.5 text-sm font-medium text-teal-300"
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            <span>Dashboard</span>
          </span>

          <span
            aria-disabled="true"
            title="AI Assistant coming in a future milestone"
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-sm font-medium text-slate-500"
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span>Assistant</span>
            <span className="hidden rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:inline">
              Soon
            </span>
          </span>

          <span
            aria-disabled="true"
            title="Tools coming in a future milestone"
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-sm font-medium text-slate-500"
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            <span>Tools</span>
            <span className="hidden rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:inline">
              Soon
            </span>
          </span>
        </nav>
      </div>
    </header>
  );
}

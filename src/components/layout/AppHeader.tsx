"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, LayoutDashboard, Bot, Wrench } from "lucide-react";

export function AppHeader() {
  const pathname = usePathname();
  const isDashboardActive = pathname === "/";
  const isAssistantActive = pathname === "/assistant";
  const isToolsActive = pathname === "/tools" || pathname.startsWith("/tools/");

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#060913]/85 backdrop-blur-xl shadow-lg shadow-black/25">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-3 rounded-xl transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060913]"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 via-slate-900 to-emerald-500/15 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.18)] transition-all duration-300 group-hover:border-cyan-400/50 group-hover:shadow-[0_0_20px_rgba(6,182,212,0.3)]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <span
              className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]"
              aria-hidden="true"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-semibold tracking-tight text-white transition-colors group-hover:text-cyan-200">
                SmogShield AI
              </span>
              <span className="hidden sm:inline-block rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-medium tracking-wider text-cyan-300">
                LIVE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Urban Air Quality Intelligence
            </p>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 sm:gap-1.5 rounded-xl border border-white/[0.06] bg-slate-950/50 p-1 backdrop-blur-md"
        >
          <Link
            href="/"
            aria-current={isDashboardActive ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060913] ${
              isDashboardActive
                ? "border border-cyan-500/40 bg-gradient-to-r from-cyan-500/20 to-cyan-500/5 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                : "border border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.04] hover:text-slate-200"
            }`}
          >
            <LayoutDashboard
              className={`h-4 w-4 ${isDashboardActive ? "text-cyan-400" : "text-slate-400"}`}
              aria-hidden="true"
            />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/assistant"
            aria-current={isAssistantActive ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060913] ${
              isAssistantActive
                ? "border border-cyan-500/40 bg-gradient-to-r from-cyan-500/20 to-cyan-500/5 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                : "border border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.04] hover:text-slate-200"
            }`}
          >
            <Bot
              className={`h-4 w-4 ${isAssistantActive ? "text-cyan-400" : "text-slate-400"}`}
              aria-hidden="true"
            />
            <span>Assistant</span>
          </Link>

          <Link
            href="/tools"
            aria-current={isToolsActive ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060913] ${
              isToolsActive
                ? "border border-cyan-500/40 bg-gradient-to-r from-cyan-500/20 to-cyan-500/5 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                : "border border-transparent text-slate-400 hover:border-white/[0.06] hover:bg-white/[0.04] hover:text-slate-200"
            }`}
          >
            <Wrench
              className={`h-4 w-4 ${isToolsActive ? "text-cyan-400" : "text-slate-400"}`}
              aria-hidden="true"
            />
            <span>Tools</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

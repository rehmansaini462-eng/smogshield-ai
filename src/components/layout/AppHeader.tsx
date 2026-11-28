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
    <header className="sticky top-0 z-20 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
        >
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
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1.5"
        >
          <Link
            href="/"
            aria-current={isDashboardActive ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 ${
              isDashboardActive
                ? "border-teal-500/30 bg-teal-500/10 text-teal-300"
                : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:text-slate-100"
            }`}
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/assistant"
            aria-current={isAssistantActive ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 ${
              isAssistantActive
                ? "border-teal-500/30 bg-teal-500/10 text-teal-300"
                : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:text-slate-100"
            }`}
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span>Assistant</span>
          </Link>

          <Link
            href="/tools"
            aria-current={isToolsActive ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 ${
              isToolsActive
                ? "border-teal-500/30 bg-teal-500/10 text-teal-300"
                : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:text-slate-100"
            }`}
          >
            <Wrench className="h-4 w-4" aria-hidden="true" />
            <span>Tools</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

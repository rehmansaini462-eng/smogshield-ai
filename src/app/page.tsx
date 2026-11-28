import { ShieldCheck, Wind, Sparkles } from "lucide-react";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-50">
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-white">
              SmogShield AI
            </span>
          </div>
          <span className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-400">
            Milestone 1 · Foundation
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-4 py-1.5 text-sm font-medium text-emerald-300">
          <Wind className="h-4 w-4" aria-hidden="true" />
          <span>Urban Air Quality &amp; Smog Guidance</span>
        </div>

        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
          SmogShield AI
        </h1>

        <p className="mt-3 text-xl font-medium text-emerald-400 sm:text-2xl">
          Your Intelligent Urban Air Quality Assistant
        </p>

        <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
          Understand your air. Protect your family. Make smarter everyday
          decisions.
        </p>

        <div className="mt-12 grid w-full max-w-3xl gap-4 text-left sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <Wind className="mb-3 h-5 w-5 text-emerald-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">
              Live Air Quality
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              City-level air quality monitoring powered by Open-Meteo data.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <Sparkles
              className="mb-3 h-5 w-5 text-emerald-400"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-white">
              AI Health Guidance
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Clear, family-friendly recommendations tailored to smog levels.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <ShieldCheck
              className="mb-3 h-5 w-5 text-emerald-400"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-white">
              Everyday Protection
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Practical steps for outdoor activity, commutes, and indoor air.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        SmogShield AI · Urban Air Quality Assistant
      </footer>
    </div>
  );
}
